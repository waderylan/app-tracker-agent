import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emailTrace } from '../../simulator/src/trace.ts';

test('trace excludes unrelated runs, event times and alerts even on the same record',()=>{
 const ts='2026-11-12T10:00:00.000Z',start='2026-11-13T15:00:00.000Z';
 const deliveries=[{type:'delivery',event_id:'event',email_id:'source',gmail_message_id:'gmail',delivered_at:ts}];
 const rows=[{type:'mail_seen',email_id:'source',gmail_id:'gmail'},
 {type:'record_created',record_id:'record',ts,company:'Example',role:'Engineer',origin:'applied'},
 {type:'email_processed',email_id:'source',record_id:'record',ts,triage:'job',label:'invite',run_id:'run',event_start:start},
 {type:'routing',email_id:'other',run_id:'run',model:'unrelated'},
 {type:'routing',email_id:'source',run_id:'other-run',model:'unrelated'},
 {type:'routing',email_id:'source',run_id:'run',model:'actual',route:'nim',outcome:'ok'},
 {type:'event_recorded',record_id:'record',ts,event_start:'2026-11-14T15:00:00.000Z',calendar_event_id:'other'},
 {type:'alert_sent',record_id:'record',kind:'offer',key:'offer:record:other-source:0',telegram_message_id:'old'},
 {type:'poll_summary',ts}];
 const trace=emailTrace('event',deliveries,rows,Date.parse(ts)+60000);
 assert.equal(trace.observation_age_ms,60000);
 assert.deepEqual(trace.stages.find(s=>s.name==='Model routing')!.receipts.map(r=>r.model),['actual']);
 assert.equal(trace.stages.find(s=>s.name==='Linked calendar')!.status,'missing');
 assert.equal(trace.stages.find(s=>s.name==='Telegram alert')!.status,'missing');
 assert.equal(emailTrace('absent',deliveries,rows).stages.every(s=>s.status==='missing'),true);
});
