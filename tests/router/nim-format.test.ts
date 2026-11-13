import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,readFile,writeFile,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createNimClient, createOllamaClient, ModelError } from '../../router/clients.ts';
import { createRouter } from '../../router/router.ts';
import { canaryGuard } from '../../router/canary.ts';
import { createTasks, taskSchemas } from '../../pipeline/src/tasks.ts';
import { writingSchemas, writeJob } from '../../pipeline/src/writing.ts';
import { createModelAdapters } from '../../simulator/src/phase2-models.ts';
import { createJobOptions } from '../../pipeline/src/runtime.ts';
import { redact } from '../../pipeline/src/core/redaction.ts';
import { fixtureMail, classification } from '../fixtures/phase2/models.ts';

const emailId='0123456789abcdef';
const request={task:'classify',emailId,privacy:'job' as const,input:redact(emailId,'Synthetic job input'),instruction:'Return the hiring decision.',schema:taskSchemas.classify};
const body=(value:any)=>({model:'fixture-nim',choices:[{message:{content:JSON.stringify(value)},finish_reason:'stop'}],usage:{prompt_tokens:120,completion_tokens:35}});

test('benchmark and production classification send the same enforced answer schema',async()=>{
 const originalFetch=globalThis.fetch,previousKey=process.env.NVIDIA_API_KEY,previousModel=process.env.NVIDIA_MODEL_ID;
 const payloads:any[]=[];
 globalThis.fetch=async(_url,options)=>{const payload=JSON.parse(options!.body as string);payloads.push(payload);return new Response(JSON.stringify(body(classification)));};
 process.env.NVIDIA_API_KEY='fixture-secret';process.env.NVIDIA_MODEL_ID='fixture-nim';
 try {
  const [adapter]=await createModelAdapters({models:['nim']});
  const benchmark=await adapter.infer('T2',{subject:fixtureMail.subject,body:fixtureMail.body,from:fixtureMail.from,at:fixtureMail.receivedAt});
  assert.equal(benchmark.value.label,'application_received');
  const nim=createNimClient({apiKey:'fixture-secret',model:'fixture-nim',scan:canaryGuard([])});
  const router=createRouter({clients:{nim,gemma:createOllamaClient()},clock:{now:()=>new Date()},runId:'format-production',append:async()=>{}});
  const production=await createTasks({router,domains:{ats:[],oa:[],scheduling:[],agency:[]}}).classify(fixtureMail);
  assert.equal(production.provisional,false);
  assert.equal(payloads.length,2);
  for(const payload of payloads){
   assert.deepEqual(payload.response_format,{type:'json_schema',json_schema:{name:'task_answer',strict:true,schema:JSON.parse(JSON.stringify(taskSchemas.classify))}});
   assert.match(payload.messages[0].content,/Return only the answer JSON object/);
   assert.ok(!payload.messages[0].content.includes('Return JSON matching this schema:'));
   assert.ok(!payload.messages[1].content.includes('jobs@fable.example'));
  }
 } finally {
  globalThis.fetch=originalFetch;
  if(previousKey===undefined)delete process.env.NVIDIA_API_KEY;else process.env.NVIDIA_API_KEY=previousKey;
  if(previousModel===undefined)delete process.env.NVIDIA_MODEL_ID;else process.env.NVIDIA_MODEL_ID=previousModel;
 }
});

test('NIM rejects template-shaped answers and retains safe reasons and usage through retries',async()=>{
 const logs:any[]=[],privateReply='PRIVATE_RESPONSE_MARKER',secret='fixture-secret';let calls=0;
 const nim=createNimClient({apiKey:secret,scan:canaryGuard([]),fetcher:async()=>{
  calls++;
  const value=calls===1?{type:'object',required:['label'],properties:{...classification,[privateReply]:'private'}}:classification;
  return new Response(JSON.stringify(body(value)));
 }});
 const router=createRouter({clients:{nim,gemma:createOllamaClient()},clock:{now:()=>new Date()},runId:'format-retry',append:async row=>{logs.push(row);}});
 const tasks=createTasks({router,domains:{ats:[],oa:[],scheduling:[],agency:[]}});
 assert.equal((await tasks.classify(fixtureMail)).label,'application_received');
 assert.equal(calls,2);assert.equal(logs.length,2);
 assert.equal(logs[0].outcome,'invalid_json');assert.ok(logs[0].signals.includes('output_schema_mismatch'));assert.ok(logs[0].signals.includes('finish_reason:stop'));
 assert.equal(logs[0].tokens_in,120);assert.equal(logs[0].tokens_out,35);
 assert.ok(!JSON.stringify(logs).includes(privateReply));assert.ok(!JSON.stringify(logs).includes(secret));assert.ok(!JSON.stringify(logs).includes(fixtureMail.body));
});

test('the production job factory configures the same strict NIM transport',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'nim-production-format-'));
 const runtime=JSON.parse(await readFile(new URL('../../deploy/runtime.example.json',import.meta.url),'utf8'));
 runtime.paths={stateDir:join(dir,'state'),bucketDir:join(dir,'bucket'),workspaceDir:join(dir,'bucket','workspace'),canaryFile:join(dir,'canaries.json'),clockFile:null,flagFile:join(dir,'state','flags')};
 const file=join(dir,'runtime.json');await writeFile(file,JSON.stringify(runtime));await writeFile(runtime.paths.canaryFile,'[]');
 const values={RUNTIME_CONFIG:file,A3_LOCAL_TEST:undefined,TEST_GMAIL:'synthetic@test.example',TEST_CALENDAR_ID:'synthetic-calendar',NVIDIA_API_KEY:'fixture-secret',TELEGRAM_BOT_TOKEN:'123456:synthetic-fixture-token'};
 const previous=Object.fromEntries(Object.keys(values).map(k=>[k,process.env[k]])),originalFetch=globalThis.fetch;const payloads:any[]=[];
 for(const [key,value]of Object.entries(values))if(value===undefined)delete process.env[key];else process.env[key]=value;
 globalThis.fetch=async(url,options)=>{assert.equal(String(url),'https://integrate.api.nvidia.com/v1/chat/completions');payloads.push(JSON.parse(options!.body as string));return new Response(JSON.stringify(body(classification)));};
 try {
  const jobs=await createJobOptions();
  assert.equal((await jobs.clients.nim.complete(request)).value.label,'application_received');
  assert.deepEqual(payloads[0].response_format.json_schema.schema,JSON.parse(JSON.stringify(taskSchemas.classify)));
  assert.match(payloads[0].messages[0].content,/compact JSON on one line/);
  assert.equal(payloads[0].response_format.type,'json_schema');assert.equal(payloads[0].response_format.json_schema.strict,true);
 }finally{
  globalThis.fetch=originalFetch;for(const[key,value]of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value;
  assert.ok(dir.startsWith(join(tmpdir(),'nim-production-format-')));await rm(dir,{recursive:true,force:true});
 }
});

test('NIM distinguishes bad JSON, schema mismatch and invalid dates without logging returned content',async()=>{
 for(const [content,reason]of [['{broken','invalid_json_text'],[JSON.stringify({properties:classification}),'output_schema_mismatch'],[JSON.stringify({...classification,deadline:'2026-02-31T18:00:00Z'}),'invalid_date']]){
  const nim=createNimClient({apiKey:'fixture-secret',scan:canaryGuard([]),fetcher:async()=>new Response(JSON.stringify({model:'fixture-nim',choices:[{message:{content},finish_reason:'untrusted private reason'}],usage:{prompt_tokens:120,completion_tokens:35}}))});
  await assert.rejects(()=>nim.complete(request),(error:any)=>{
   assert.equal(error.reason,reason);assert.equal(error.attempts[0].tokens_out,35);assert.deepEqual(error.attempts[0].signals,['requested_model:nvidia/nemotron-3.5-lightning-30b-a3b','reported_model_differs',reason]);assert.ok(!JSON.stringify(error.attempts).includes(content));return true;
  });
 }
});

test('format enforcement applies to temporal and production writing schemas',async()=>{
 const payloads:any[]=[];
 const values=[{deadline:null,event_start:null,event_end:null},{text:'Synthetic job update.'},{queries:['Python interview','SQL interview']},{notes:'Practice SQL joins.'},{subject:'Application update',body:'Please share an application status update.'}];
 const nim=createNimClient({apiKey:'fixture-secret',scan:canaryGuard([]),fetcher:async(_url,options)=>{payloads.push(JSON.parse(options!.body as string));return new Response(JSON.stringify(body(values.shift())));}});
 const router=createRouter({clients:{nim,gemma:createOllamaClient()},clock:{now:()=>new Date()},runId:'format-writing',append:async()=>{}});
 await nim.complete({...request,schema:taskSchemas.times});
 for(const [task,schema]of [['brief_job',writingSchemas.narrative],['prep_queries',writingSchemas.queries],['prep_notes',writingSchemas.notes],['followup_draft',writingSchemas.followup]] as const)await writeJob(router,task,emailId,{role:'Software Engineer'},schema,'Use synthetic facts only.');
 assert.equal(payloads.length,5);
 for(const [i,schema]of [taskSchemas.times,writingSchemas.narrative,writingSchemas.queries,writingSchemas.notes,writingSchemas.followup].entries()){
  const expected=JSON.parse(JSON.stringify(schema));if(schema===writingSchemas.queries)delete expected.properties.queries.uniqueItems;
  assert.deepEqual(payloads[i].response_format.json_schema.schema,expected);
 }
 assert.equal(writingSchemas.queries.properties.queries.uniqueItems,true);
});

test('provider-unsupported query uniqueness remains mandatory in local validation',async()=>{
 const nim=createNimClient({apiKey:'fixture-secret',scan:canaryGuard([]),fetcher:async(_url,options)=>{
  const payload=JSON.parse(options!.body as string);assert.equal(payload.response_format.type,'json_schema');assert.equal(payload.response_format.json_schema.schema.properties.queries.uniqueItems,undefined);
  return new Response(JSON.stringify(body({queries:['Python interview','Python interview']})));
 }});
 await assert.rejects(()=>nim.complete({...request,schema:writingSchemas.queries}),(error:any)=>error.reason==='output_schema_mismatch');
 assert.equal(writingSchemas.queries.properties.queries.uniqueItems,true);
});

test('NIM keeps strict format on 404 backup and never downgrades on unsupported-format errors',async()=>{
 for(const status of [404,400,429]){
  const payloads:any[]=[];
  const nim=createNimClient({apiKey:'fixture-secret',model:'primary',backupModel:'backup',scan:canaryGuard([]),fetcher:async(_url,options)=>{payloads.push(JSON.parse(options!.body as string));return payloads.length===1?new Response('{}',{status}):new Response(JSON.stringify(body(classification)));}});
  if(status===404){assert.equal((await nim.complete(request)).value.label,'application_received');assert.deepEqual(payloads.map(p=>p.model),['primary','backup']);}
  else {await assert.rejects(()=>nim.complete(request),(error:any)=>error instanceof ModelError&&error.status===status);assert.equal(payloads.length,1);}
  assert.ok(payloads.every(p=>p.response_format.type==='json_schema'));
  const before=payloads.length;await assert.rejects(()=>nim.complete({...request,privacy:'not_job',input:'private mail'} as any),/redacted job/);assert.equal(payloads.length,before);
 }
});
