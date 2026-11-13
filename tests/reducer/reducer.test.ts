import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reduceRecords, ghostEntries, transitionEntries } from '../../pipeline/src/core/reducer.ts';
import { validate } from '../../pipeline/src/core/contracts.ts';
const ts='2026-10-01T12:00:00.000Z', id='r000001', email='0123456789abcdef';
const journal:any[] = [
 {v:1,ts,type:'record_created',record_id:id,origin:'applied',company:'Fable',role:'AI Engineer',applied_date:'2026-10-01',email_id:email,needs_review:false},
 {v:1,ts,type:'status_changed',record_id:id,from:null,to:'Applied',reason:'label',email_id:email},
 {v:1,ts,type:'stage_changed',record_id:id,stage:'applied',email_id:email},
 {v:1,ts,type:'email_processed',email_id:email,record_id:id,triage:'job',triage_route:'rule',label:'application_received',stage:null,deadline:null,deadline_kind:null,event_start:null,event_end:null,provisional:false,duplicate_of:null}
];

test('new outreach receives an initial status; legacy outreach is projected without rewriting history', () => {
 const created={...journal[0],origin:'sourced',applied_date:null};
 const record=reduceRecords([created]).get(id)!;
 const effects=transitionEntries(record,'outreach',null,email,ts);
 assert.equal(effects.find(row=>row.type==='status_changed')?.to,'Applied');
 const processed={...journal[3],label:'outreach'};
 const legacy=[created,{...journal[2],stage:'sourced'},processed];
 const before=JSON.stringify(legacy);
 const restored=reduceRecords(legacy).get(id)!;
 assert.equal(restored.status,'Applied');
 assert.equal(restored.stage,'sourced');
 assert.equal(restored.status_history.length,1);
 assert.equal(JSON.stringify(legacy),before);
 assert.equal(transitionEntries(restored,'outreach',null,'1111111111111111',ts).some(row=>row.type==='status_changed'),false);
 const corrected=reduceRecords([...legacy,{...journal[1],to:'Withdrawn',ts:'2026-10-02T12:00:00Z'}]).get(id)!;
 assert.equal(corrected.status,'Withdrawn');
});
test('journal replay, persisted ghost threshold, inbound recovery and owner correction', () => {
 journal.forEach(e=>validate('journal',e));
 let records=reduceRecords(journal);
 assert.equal(ghostEntries(records.values(),new Date('2026-10-22T11:59:59Z')).length,0);
 const ghost=ghostEntries(records.values(),new Date('2026-10-22T12:00:00Z'));
 ghost.forEach(e=>validate('journal',e));
 records=reduceRecords([...journal,...ghost]);
 assert.equal(records.get(id)!.status,'Ghosted');
 assert.equal(ghostEntries(records.values(),new Date('2026-10-25T12:00:00Z')).length,0);
 const recovery=transitionEntries(records.get(id)!,'other_job',null,email,'2026-10-23T12:00:00.000Z');
 records=reduceRecords([...journal,...ghost,...recovery]);
 assert.equal(records.get(id)!.status,'Applied');
 const corrected=reduceRecords([...journal,...ghost,...recovery],[{v:1,ts:'2026-10-24T12:00:00.000Z',type:'status_corrected',action_id:'g00001',record_id:id,to:'Withdrawn'}]);
 assert.equal(corrected.get(id)!.status,'Withdrawn');
 assert.deepEqual(reduceRecords(journal),reduceRecords(journal));
});
