import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Type } from 'typebox';
import { modelServer } from '../fixtures/phase2/http.ts';
import { createOllamaClient, createNimClient, decoded, ModelError } from '../../router/clients.ts';
import { createRouter } from '../../router/router.ts';
import { canaryGuard } from '../../router/canary.ts';
import { redact } from '../../pipeline/src/core/redaction.ts';
const emailId='0123456789abcdef';
const request={task:'classify',emailId,privacy:'job' as const,input:redact(emailId,'Synthetic technical interview'),instruction:'Classify synthetic data.',schema:Type.Object({label:Type.Literal('invite')},{additionalProperties:false})};
const time={now:()=>new Date('2026-11-02T18:00:00.000Z')};
test('explicit timestamp offsets canonicalize to UTC while invalid dates and missing zones fail',()=>{
 const schema=Type.Object({event_start:Type.String({pattern:'^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}\\.\\d{3}Z$'})});
 assert.equal(decoded({event_start:'2026-11-06T10:00:00-08:00'},schema).event_start,'2026-11-06T18:00:00.000Z');
 assert.throws(()=>decoded({event_start:'2026-02-31T18:00:00+00:00'},schema),ModelError);
 assert.throws(()=>decoded({event_start:'2026-11-06T18:00:00'},schema),ModelError);
});
test('native Ollama controls, NIM thinking switch, response identity and 404 backup',async()=>{
 const server=await modelServer((path,payload)=> payload.model==='missing' ? {status:404} : {body:path==='/api/chat' ? {model:'gemma4:e4b-response',message:{content:'{"label":"invite"}'},prompt_eval_count:12,eval_count:3} : {model:'nim-response-version',choices:[{message:{content:'{"label":"invite"}'}}],usage:{prompt_tokens:15,completion_tokens:4}}});
 try {
  const scans:any[]=[];
  const nim=createNimClient({apiKey:'fixture-key',baseUrl:server.baseUrl,model:'missing',backupModel:'working',scan:canaryGuard([],e=>{scans.push(e);})});
  const gemma=createOllamaClient({baseUrl:server.baseUrl});
  const logs:any[]=[]; const router=createRouter({clients:{nim,gemma},clock:time,runId:'fixture',append:async e=>{logs.push(e);}});
  assert.deepEqual(router.health,{gemma_ok:false,nim_ok:false,jev_ok:false});
  assert.equal((await router.call('nim',request,{property:'accuracy_need'})).model,'nim-response-version');
  assert.equal(logs.length,2); assert.equal(logs[0].model,null); assert.deepEqual(logs[0].signals,['requested_model:missing','http_404']);assert.deepEqual(logs[1].signals,['requested_model:working','reported_model_differs']); assert.equal(logs[1].tokens_in,15);
  assert.equal(router.health.nim_ok,true);assert.equal(router.health.gemma_ok,false);
  await router.call('gemma',{...request,privacy:'unknown',input:'synthetic undecided'},{property:'privacy_class'});
  assert.equal(server.requests.at(-1)!.payload.think,false); assert.ok(server.requests.at(-1)!.payload.format.properties.label);
  assert.equal(server.requests[1].payload.chat_template_kwargs.enable_thinking,false); assert.equal(scans.length,2);
  const before=server.requests.length;
  await assert.rejects(()=>nim.complete({...request,privacy:'not_job',input:'private fixture'}),/redacted job/);
  assert.equal(server.requests.length,before);
  assert.ok(!JSON.stringify(logs).includes('Synthetic technical'));
 } finally {await server.close();}
});
test('schema failure and timeouts produce sanitized failures',async()=>{
 const server=await modelServer(()=>({body:{model:'actual',message:{content:'{"unexpected":true}'}}}));
 try {
  const client=createOllamaClient({baseUrl:server.baseUrl});
  await assert.rejects(()=>client.complete(request),(e:any)=>e instanceof ModelError && e.outcome==='invalid_json' && e.attempts[0].model==='actual');
 } finally {await server.close();}
 const slow=await modelServer(()=>({delay:150,body:{}}));
 try {await assert.rejects(()=>createOllamaClient({baseUrl:slow.baseUrl,timeoutMs:15}).complete(request),(e:any)=>e.outcome==='timeout');}
 finally {await slow.close();}
});
test('flag short-circuits both cloud providers, reverses on removal, and emits inspected routing evidence',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'p2-routing-'));
 const server=await modelServer((path)=>({body:path==='/api/chat' ? {model:'fixture-gemma',message:{content:'{"label":"invite"}'}} : {model:'fixture-nim',choices:[{message:{content:'{"label":"invite"}'}}]}}));
 try {
  const flag=join(dir,'simulate-429'),logs:any[]=[];
  await writeFile(flag,'jev\nnim\n');
  const router=createRouter({clients:{nim:createNimClient({apiKey:'fixture',baseUrl:server.baseUrl,scan:canaryGuard([])}),gemma:createOllamaClient({baseUrl:server.baseUrl})},flagFile:flag,clock:time,runId:'fixture-ratelimit',append:async e=>{logs.push(e);}});
  for (const route of ['jev','nim'] as const) await assert.rejects(()=>router.call(route,request,{property:'availability',fallback_from:route==='nim'?'jev':null}), (e:any)=>e.outcome==='429'&&e.simulated);
  const result=await router.call('gemma',request,{property:'availability',fallback_from:'nim',provisional:true});
  assert.equal(result.value.label,'invite'); assert.equal(server.requests.length,1);
  await rm(flag);
  await router.call('nim',request,{property:'accuracy_need'});
  assert.equal(logs.filter(e=>e.simulated&&e.outcome==='429').length,2);
  await mkdir('evidence/routing',{recursive:true}); await writeFile('evidence/routing/ratelimit-sim.jsonl',logs.map(e=>JSON.stringify(e)).join('\n')+'\n');
 } finally {await server.close();await rm(dir,{recursive:true,force:true});}
});
test('content-rule and schema rejections log a named reason without returned content',async()=>{
 const reply={value:{label:'invite'},model:'scripted',latency_ms:1,tokens_in:1,tokens_out:1};
 const logs:any[]=[];
 const router=createRouter({clients:{gemma:{async complete(){return structuredClone(reply);}},nim:{async complete(){return {...structuredClone(reply),value:{label:'other'}};}}},clock:time,runId:'fixture',append:async e=>{logs.push(e);}});
 const rule=()=>{throw new ModelError('invalid_json',{reason:'too_few_valid_queries'});};
 await assert.rejects(router.call('gemma',{...request,privacy:'unknown',input:'synthetic',validateValue:rule},{property:'privacy_class'}),ModelError);
 await assert.rejects(router.call('gemma',{...request,privacy:'unknown',input:'synthetic',validateValue:()=>{throw Error('unexpected');}},{property:'privacy_class'}),ModelError);
 await assert.rejects(router.call('nim',request,{property:'accuracy_need'}),ModelError);
 assert.deepEqual(logs.map(row=>[row.outcome,row.signals]),[['invalid_json',['reject:too_few_valid_queries']],['invalid_json',['reject:unspecified']],['invalid_json',['reject:output_schema_mismatch']]]);
});
