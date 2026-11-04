import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {benchmark,classificationTruth,score,timeSourceCopy} from '../../simulator/src/benchmark.ts';
import {auditCorpusFamilies} from '../../simulator/src/corpus-families.ts';
import {classificationInstruction} from '../../pipeline/src/tasks.ts';
import {decisionInstruction} from '../../pipeline/src/core/classification.ts';
import type {Artifact,Event} from '../../simulator/src/model.ts';

test('scoring asks for active output fields rather than historical source timestamps',()=>{
 const historical={true_label:'rejection',true_stage:'onsite',true_deadline:null,true_event_start:'2026-10-31T21:00:00Z',true_event_end:'2026-10-31T22:00:00Z'};
 assert.deepEqual(classificationTruth(historical,'We are cancelling the final interview because the role was filled.'),{label:'rejection',stage:null,deadline:null,event_start:null,event_end:null});
 assert.equal(historical.true_event_start,'2026-10-31T21:00:00Z');
 assert.equal(classificationTruth({...historical,true_label:'invite',true_stage:'onsite'},'Your onsite is confirmed.').event_start,historical.true_event_start);
 assert.equal(classificationTruth({...historical,true_label:'scheduling_update'},'Your interview is cancelled; there is no replacement meeting to arrange.').event_start,null);
});

test('copy compliance distinguishes correct UTC arithmetic from copied source text',()=>{
 const source='Please reply by Nov 4, 2026, 5:00 PM (America/Los_Angeles).';
 assert.deepEqual(timeSourceCopy({deadline:'2026-11-05T01:00:00.000Z'},source),{deadline:false});
 assert.deepEqual(timeSourceCopy({deadline:'Nov 4, 2026, 5:00 PM (America/Los_Angeles)'},source),{deadline:true});
 assert.deepEqual(timeSourceCopy({event_start:'2026-11-05T01:00:00.000Z'},'Starts 2026-11-05T01:00:00Z.'),{event_start:true});
});

test('confidence calibration uses the raw label/stage decision and does not blame source guards',()=>{
 const miss=score([{adapter:'jev',task:'T2',truth:{label:'invite',stage:'work_trial'},value:{label:'invite',stage:'unknown'},raw_value:{label:'invite',stage:'unknown'},confidence:.99,latency_ms:1}])[0];
 assert.equal(miss.correct,1);assert.equal(miss.calibration_overconfident,true);
 const guarded=score([{adapter:'jev',task:'T2',truth:{label:'offer',stage:null},value:{label:'other_job',stage:null},raw_value:{label:'offer',stage:null},confidence:.99,latency_ms:1}])[0];
 assert.equal(guarded.correct,0);assert.equal(guarded.raw_label.correct,1);assert.equal(guarded.calibration_overconfident,false);
 assert.ok(classificationInstruction.includes(decisionInstruction));
 assert.match(classificationInstruction,/work_trial:/);assert.doesNotMatch(classificationInstruction,/interview = (?:behavioral|final)/);
});

function corpus() {
 const events=['dev','test'].map(id=>({id,company:`Company ${id}`,role:'Engineer',stack:'TypeScript',applied_date:null,deadline:null,event_start:null,event_end:null,round:null,canaries:[]} as Event));
 const rows=events.map(event=>({id:event.id,split:event.id,true_label:'other_job',true_triage:'job',rule_decided:false,true_stage:null,true_deadline:null,true_event_start:null,true_event_end:null}));
 const common='We have received the additional materials and attached them to the application.';
 const artifacts=new Map(events.map(event=>[event.id,{v:1,event_id:event.id,fingerprint:'fixture',sender_name:'Recruiter',subject:`Company ${event.id}: Engineer`,body:`${event.id==='dev'?'Hi William':'Hello'},\n\n${common}\n${event.id==='test'?'The department also has a separate role open.\n':''}\nReference ${event.id}. Details: https://${event.id}.example/reference\nTeam`} as Artifact]));
 return {rows,events,artifacts};
}

test('greeting/footer changes and an extra paragraph cannot hide a shared wording family',()=>{
 const data=corpus(),audit=auditCorpusFamilies(data.rows,data.events,data.artifacts);
 assert.equal(audit.overlapping_families.length,1);assert.equal(audit.qualification_ready,false);
 assert.deepEqual(audit.overlapping_families[0],{dev:['dev'],test:['test']});
});

test('a contaminated real test split is refused before any adapter inference',async()=>{
 const data=corpus();let called=false;
 const directory=await mkdtemp(join(tmpdir(),'answer-audit-overlap-'));
 await assert.rejects(benchmark({...data,adapters:[{name:'not-called',tasks:['T2'],async infer(){called=true;return {value:{label:'other_job',stage:null},model:'not-called'};}}],split:'test',output:join(directory,'result.json'),execute:true}),/wording families/);
 assert.equal(called,false);
});
