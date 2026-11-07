import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createNimClient,ModelError} from '../../router/clients.ts';
import {createRouter} from '../../router/router.ts';
import {canaryGuard} from '../../router/canary.ts';
import {createTasks,PendingWork,taskSchemas} from '../../pipeline/src/tasks.ts';
import {redact} from '../../pipeline/src/core/redaction.ts';
import {fixtureMail,classification,scriptedClient} from '../fixtures/phase2/models.ts';
import {pollFixture} from '../fixtures/phase2/poll.ts';

const privateMarker='PRIVATE_RETURNED_TEXT';
const loop='{"label":"'+privateMarker+'","stage":'+'\n '.repeat(600);
const response=(content:string,finish='stop')=>new Response(JSON.stringify({model:'fixture-nim',choices:[{message:{content},finish_reason:finish}],usage:{prompt_tokens:100,completion_tokens:finish==='length'?1200:35}}));
const request={task:'classify',emailId:'0123456789abcdef',privacy:'job' as const,input:redact('0123456789abcdef','Synthetic job facts'),schema:taskSchemas.classify,instruction:'Classify the current message.'};

test('a whitespace loop triggers one changed-format retry through the shared task path',async()=>{
 const payloads:any[]=[],logs:any[]=[];
 const nim=createNimClient({apiKey:'fixture-secret',scan:canaryGuard([]),fetcher:async(_url,options)=>{payloads.push(JSON.parse(options!.body as string));return payloads.length===1?response(loop,'length'):response(JSON.stringify(classification));}});
 const router=createRouter({clients:{nim,gemma:scriptedClient(()=>{throw Error('Unexpected fallback');})},clock:{now:()=>new Date()},runId:'recovery',append:async row=>{logs.push(row);}});
 const result=await createTasks({router,domains:{ats:[],oa:[],scheduling:[],agency:[]}}).classify(fixtureMail);
 assert.equal(result.provisional,false);assert.equal(result.label,'application_received');assert.equal(payloads.length,2);
 assert.match(payloads[0].messages[0].content,/compact JSON on one line/);assert.match(payloads[1].messages[0].content,/previous response stalled/);
 assert.deepEqual(payloads.map(p=>p.max_tokens),[1200,1200]);assert.ok(payloads.every(p=>p.response_format.type==='json_schema'));
 assert.deepEqual(payloads[0].response_format,payloads[1].response_format);assert.deepEqual(payloads[0].messages[1],payloads[1].messages[1]);
 assert.ok(logs[0].signals.includes('json_whitespace_loop'));assert.equal(logs[0].tokens_out,1200);assert.equal(logs[1].outcome,'ok');
 assert.ok(!JSON.stringify(logs).includes(privateMarker));assert.ok(!JSON.stringify(payloads).includes(privateMarker));assert.ok(!JSON.stringify(logs).includes('fixture-secret'));
});

test('complete pretty JSON and legitimate string whitespace remain valid; other truncation is separate',async()=>{
 const good=createNimClient({apiKey:'fixture',scan:canaryGuard([]),fetcher:async()=>response(JSON.stringify(classification,null,2)+'\n'.repeat(80),'length')});
 assert.deepEqual((await good.complete(request)).value,classification);
 const text={...classification,deadline:'Nov 9, 2026,  5 PM UTC'};
 const stringWhitespace=createNimClient({apiKey:'fixture',scan:canaryGuard([]),fetcher:async()=>response(JSON.stringify(text))});
 assert.equal((await stringWhitespace.complete(request)).value.deadline,text.deadline);
 const other=createNimClient({apiKey:'fixture',scan:canaryGuard([]),fetcher:async()=>response('{"label":"'+'x'.repeat(1200),'length')});
 await assert.rejects(()=>other.complete(request),(e:any)=>e.reason==='invalid_json_text');
});

test('persistent loops and provider refusals fall to provisional Gemma or the privacy-preserving queue',async()=>{
 for(const refusal of [false,true])for(const localAvailable of [false,true]){
  let nimCalls=0;const logs:any[]=[];
  const nim=createNimClient({apiKey:'fixture',scan:canaryGuard([]),fetcher:async()=>{nimCalls++;return refusal?new Response('{}',{status:429}):response(loop,'length');}});
  const gemma=scriptedClient(req=>{if(!localAvailable)throw new ModelError('timeout');return req.task==='triage'?{triage:'not_job'}:classification;},'fixture-gemma');
  const router=createRouter({clients:{nim,gemma},clock:{now:()=>new Date()},runId:'bounded-fallback',append:async row=>{logs.push(row);}}),tasks=createTasks({router,domains:{ats:[],oa:[],scheduling:[],agency:[]}});
  if(localAvailable){const result=await tasks.classify(fixtureMail);assert.equal(result.provisional,true);assert.equal(logs.at(-1).fallback_from,'nim');}
  else{await assert.rejects(()=>tasks.classify(fixtureMail),PendingWork);assert.equal(logs.at(-1).route,'queued');}
  assert.equal(nimCalls,refusal?1:2);assert.equal(gemma.requests.length,1);
  const before=nimCalls,privateMail={...fixtureMail,from:'private@unknown.example'};
  if(localAvailable)assert.equal((await tasks.triage(privateMail)).triage,'not_job');else await assert.rejects(()=>tasks.triage(privateMail),PendingWork);
  assert.equal(nimCalls,before);
 }
});

test('the real poll and later recheck retain source-supported offers after a NIM failure',async()=>{
 const mail={...fixtureMail,body:'Fable is offering you the AI Engineer position. Please return your decision by Nov 9, 2026, 5:00 PM UTC.'};
 const f=await pollFixture([mail]);try{
  const raw={...classification,label:'offer',deadline:'Nov 9, 2026, 5:00 PM UTC'};
  const down=createNimClient({apiKey:'fixture',scan:canaryGuard([]),fetcher:async()=>new Response('{}',{status:429})});
  const gemma=scriptedClient(req=>req.task==='extract'?{company:'Fable',role:'AI Engineer',applied_date:'2026-11-02'}:raw,'fixture-gemma');
  const first=await f.run({clients:{...f.options.clients,nim:down,gemma},seeding:true});
  assert.equal([...first.records.values()][0].status,'Offer');assert.equal([...first.records.values()][0].provisional,true);
  const prior=await f.store.readAll(['journal']);
  const recovered=createNimClient({apiKey:'fixture',scan:canaryGuard([]),fetcher:async()=>response(JSON.stringify(raw))});
  const second=await f.run({clients:{...f.options.clients,nim:recovered,gemma},seeding:true});
  assert.equal([...second.records.values()][0].status,'Offer');assert.equal([...second.records.values()][0].provisional,false);
  const after=await f.store.readAll(['journal']);assert.deepEqual(after.slice(0,prior.length),prior);assert.equal(after.filter(r=>r.type==='provisional_recheck').length,1);
 }finally{await f.close();}
});
