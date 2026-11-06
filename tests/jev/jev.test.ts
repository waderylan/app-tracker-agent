import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labels,classifierStages } from '../../pipeline/src/core/enums.ts';
import { redact } from '../../pipeline/src/core/redaction.ts';
import { createJevClient } from '../../router/jev.ts';
import { assessJevQualification,calibrate,jevPolicy } from '../../router/gate.ts';
import { createRouter } from '../../router/router.ts';
import { createTasks,taskSchemas,PendingWork } from '../../pipeline/src/tasks.ts';
import { ModelError } from '../../router/clients.ts';
import { decisionInstruction,labelCriteria,stageCriteria } from '../../pipeline/src/core/classification.ts';
import { canaryGuard } from '../../router/canary.ts';
import { modelServer } from '../fixtures/phase2/http.ts';
import { scriptedClient,fixtureMail as mail,fixtureDomains as domains,classification,fixtureBodies } from '../fixtures/phase2/models.ts';

import { qualification } from '../fixtures/phase2/qualification.ts';
const offerMail={...mail,body:fixtureBodies.offer},inviteMail={...mail,body:fixtureBodies.technical};
const distribution=(choices:readonly string[],selected:string)=>Object.fromEntries(choices.map(choice=>[choice,choice===selected?1:0]));
test('typed evaluate API parses complete probabilities, exact response model and usage',async()=>{
 const server=await modelServer((path,payload)=>({body:{model:'typesafe-ai/jev-response',answers:{label:{choice:'invite',probabilities:distribution(labels,'invite')},stage:{choice:'technical',probabilities:distribution([...classifierStages,'none'],'technical')}},usage:{inputTokens:123,outputTokens:22}}}));
 try{
  const req={task:'classify',instruction:'Choose',input:redact('0123456789abcdef','Synthetic interview jobs@fable.example'),privacy:'job' as const,emailId:'0123456789abcdef',schema:taskSchemas.decision};
  const reply=await createJevClient({apiKey:'fixture',baseUrl:server.baseUrl,scan:canaryGuard([])}).complete(req);
  assert.equal(reply.model,'typesafe-ai/jev-response');assert.equal(reply.value.stage,'technical');assert.equal(reply.confidence,1);assert.equal(reply.tokens_in,123);
  assert.equal(server.requests[0].path,'/evaluate');assert.equal(server.requests[0].payload.messages,undefined);assert.equal(Object.keys(server.requests[0].payload.questions.label.criteria).length,labels.length);
  assert.ok(server.requests[0].payload.questions.label.instructions.includes(decisionInstruction));
  assert.ok(server.requests[0].payload.questions.label.instructions.includes(req.instruction));
  assert.deepEqual(server.requests[0].payload.questions.label.criteria,labelCriteria);
  assert.deepEqual(server.requests[0].payload.questions.stage.criteria,{...stageCriteria,none:'Not an invite.'});
  assert.match(server.requests[0].payload.questions.label.criteria.application_received,/extra documents/);
  assert.match(server.requests[0].payload.questions.label.criteria.other_job,/out-of-office/);
  assert.equal(server.requests[0].payload.questions.stage.criteria.behavioral,undefined);
  assert.equal(server.requests[0].payload.questions.stage.criteria.final,undefined);
  assert.ok(!server.requests[0].payload.state.includes('jobs@fable.example'));
 }finally{await server.close();}
});
test('malformed probability distributions fail closed and credit/rate/server failures retain status',async()=>{
 for(const status of [200,402,429,500]){
  const server=await modelServer(()=>({status,body:{model:'jev-response',answers:{label:{choice:'invite',probabilities:{invite:0.5}},stage:{choice:'technical',probabilities:{technical:1}}}}}));
  try{
   await assert.rejects(()=>createJevClient({apiKey:'fixture',baseUrl:server.baseUrl,scan:canaryGuard([])}).complete({task:'classify',instruction:'',input:redact('0123456789abcdef','synthetic'),privacy:'job',emailId:'0123456789abcdef',schema:taskSchemas.decision}),(e:any)=>e instanceof ModelError&&(status===200?e.outcome==='invalid_json':e.status===status));
  }finally{await server.close();}
 }
});
test('qualification needs held-out class minimums, classification bars, frozen threshold and dev calibration',()=>{
 assert.equal(assessJevQualification(qualification).qualified,true);
 assert.equal(jevPolicy({gatePassed:false,threshold:0.8},qualification).primary,'nim');
 assert.equal(jevPolicy({gatePassed:true,threshold:0.8}).primary,'nim');
 assert.equal(jevPolicy({gatePassed:true,threshold:0.7},qualification).primary,'nim');
 for(const invalid of [{...qualification,split:'dev'},{...qualification,threshold_frozen:false},{...qualification,label_accuracy:0.89},{...qualification,recall:{...qualification.recall,offer:0.94}},{...qualification,counts:{...qualification.counts,invite:49}}])assert.equal(assessJevQualification(invalid).qualified,false);
 const bins=calibrate([{confidence:0.95,correct:false},{confidence:0.95,correct:true}]);
 assert.equal(assessJevQualification({...qualification,calibration:{split:'dev',target:'raw_label_and_stage',bins}}).mode,'structural');
 for(const invalid of [
  {...qualification,corpus_integrity:undefined},
  {...qualification,corpus_integrity:{...qualification.corpus_integrity,overlapping_family_count:1}},
  {...qualification,corpus_integrity:{...qualification.corpus_integrity,corpus_sha256:'b'.repeat(64)}},
  {...qualification,calibration:{...qualification.calibration,target:'label_only'}},
 ])assert.equal(assessJevQualification(invalid).qualified,false);
});
function setup(options:{confidence?:number;report?:any;jevFailure?:boolean;nimFailure?:boolean;gemmaFailure?:boolean;label?:string;stage?:string|null;gate?:boolean}={}){
 const logs:any[]=[];
 const base=scriptedClient(()=>{if(options.jevFailure)throw new ModelError('timeout',{status:402});return {label:options.label ?? 'application_received',stage:options.stage ?? null};},'fixture-jev');
 const jev={...base,async complete(req:any){return {...await base.complete(req),confidence:options.confidence ?? 0.99};}};
 const nim=scriptedClient(req=>{if(options.nimFailure)throw new ModelError('429');return req.schema.properties.label?{...classification,label:'offer',deadline:'2026-11-10T18:00:00Z'}:{deadline:null,event_start:'2026-11-05T18:00:00Z',event_end:'2026-11-05T19:00:00Z'};},'fixture-nim');
 const gemma=scriptedClient(()=>{if(options.gemmaFailure)throw new ModelError('timeout');return classification;},'fixture-gemma');
 const router=createRouter({clients:{jev,nim,gemma},clock:{now:()=>new Date('2026-11-02T18:00:00Z')},runId:'jev-fixture',append:async row=>{logs.push(row);}});
 const tasks=createTasks({router,domains,jev:{gatePassed:options.gate ?? true,threshold:0.8,qualification:options.report ?? qualification}});
 return {tasks,logs,jev:base,nim,gemma};
}
test('high confidence avoids redundant NIM classification; temporal fields still use NIM',async()=>{
 const direct=setup();assert.equal((await direct.tasks.classify(mail)).label,'application_received');assert.equal(direct.nim.requests.length,0);
 const temporal=setup({label:'invite',stage:'technical'});const result=await temporal.tasks.classify(inviteMail);
 assert.equal(result.label,'invite');assert.equal(result.event_start,'2026-11-05T18:00:00.000Z');assert.equal(temporal.nim.requests.length,1);assert.equal(temporal.nim.requests[0].schema.properties.label,undefined);
 const closed=setup({gate:false});assert.equal((await closed.tasks.classify(offerMail)).label,'offer');assert.equal(closed.jev.requests.length,0);
});
test('low confidence uses NIM answer and miscalibrated confidence uses structural signals',async()=>{
 const low=setup({confidence:0.79});assert.equal((await low.tasks.classify(offerMail)).label,'offer');assert.equal(low.logs[0].escalated,true);assert.equal(low.logs[1].fallback_from,'jev');
 const badCalibration={...qualification,calibration:{split:'dev',target:'raw_label_and_stage',bins:[{count:30,meanConfidence:0.99,accuracy:0.7}]}};
 const structural=setup({report:badCalibration});assert.equal((await structural.tasks.classify({...mail,body:'Software Engineer or Data Scientist. '+fixtureBodies.offer})).label,'offer');assert.ok(structural.logs[0].signals.includes('multi_role'));assert.equal(structural.logs[0].escalated,true);
 const noSignal=setup({report:badCalibration,confidence:0.2});assert.equal((await noSignal.tasks.classify(mail)).label,'application_received');assert.equal(noSignal.nim.requests.length,0);
});
test('Jev failure falls to NIM, then provisional Gemma, then a logged queue',async()=>{
 const nim=setup({jevFailure:true});assert.equal((await nim.tasks.classify(offerMail)).label,'offer');assert.equal(nim.logs[1].fallback_from,'jev');
 const local=setup({jevFailure:true,nimFailure:true});assert.equal((await local.tasks.classify(mail)).provisional,true);assert.deepEqual(local.logs.map(row=>row.route),['jev','nim','gemma']);
 const queued=setup({jevFailure:true,nimFailure:true,gemmaFailure:true});await assert.rejects(()=>queued.tasks.classify(mail),PendingWork);assert.deepEqual(queued.logs.map(row=>row.route),['jev','nim','gemma','queued']);
});
