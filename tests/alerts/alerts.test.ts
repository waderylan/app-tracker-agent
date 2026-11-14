import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alertCandidates,deliverAlerts,backlogOld } from '../../pipeline/src/alerts.ts';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail, fixtureBodies} from '../fixtures/phase2/models.ts';
import { TelegramSendError } from '../../pipeline/src/adapters/telegram.ts';
const now=new Date('2026-11-02T18:00:00Z');
const thresholds={deadlineHours:[72,24,6],interviewMinutes:30,healthFailures:3,backlogHours:24};
const record:any={id:'r123456',company:'Fable',role:'Engineer',status:'Interviewing',stage:'oa',deadlines:{oa_expiry:{at:'2026-11-02T23:00:00Z'}},events:[{calendar_event_id:'linked',event_start:'2026-11-02T18:20:00Z'}],prep:{notes:'Web-derived: Python interview practice.'}};

test('tightest future threshold wins after downtime; expired deadlines and unlinked events never notify',async()=>{
 const journal:any[]=[],messages:string[]=[];
 const records=new Map([[record.id,structuredClone(record)]]);
 const options={journal,records,now,thresholds,telegram:{async send(text:string){messages.push(text);return 'recorded';}},seeding:false,runId:'alerts',append:async(row:any)=>{journal.push(row);}};
 await deliverAlerts(options);assert.equal(messages.length,2);assert.match(messages[1],/Web-derived/);
 const deadlines=journal.filter(r=>r.kind==='deadline');assert.equal(deadlines.filter(r=>!r.superseded).length,1);assert.equal(deadlines.find(r=>!r.superseded).threshold,6);
 await deliverAlerts(options);assert.equal(messages.length,2);
 assert.equal(alertCandidates({...options,now:new Date('2026-11-03T00:00:00Z')}).length,0);
 records.get(record.id)!.deadlines.oa_expiry.at='2026-11-03T00:00:00Z';
 await deliverAlerts(options);assert.equal(messages.length,3);
});

test('seed suppression, failed delivery retry and underqualified provisional notices keep durable keys',async()=>{
 const journal:any[]=[{type:'email_processed',triage:'job',email_id:'0123456789abcdef',record_id:record.id,label:'offer',provisional:true}];
 const records=new Map([[record.id,{...record,deadlines:{},events:[]}]]);
 let sends=0;const options={journal,records,now,thresholds,telegram:{async send(){sends++;throw new TelegramSendError();}},seeding:false,runId:'seed',append:async(row:any)=>{journal.push(row);}};
 assert.equal(alertCandidates({...options,fallbackAccuracy:0.7}).length,0);
 await assert.rejects(deliverAlerts(options));assert.equal(journal.filter(r=>r.type==='alert_sent').length,0);
 await deliverAlerts({...options,seeding:true});assert.equal(journal.at(-1).suppressed,true);assert.equal(sends,1);
 await deliverAlerts(options);assert.equal(sends,1);
});

test('closed applications and completed assessment stages do not produce stale deadline alerts',()=>{
 for(const changed of [{status:'Rejected'},{status:'Withdrawn'},{stage:'technical'}]) {
  const closed={...record,...changed,events:[]};
  assert.equal(alertCandidates({journal:[],records:new Map([[closed.id,closed]]),now,thresholds}).length,0);
 }
});

test('an explicit cancellation suppresses stale calendar reminders until a new invitation',()=>{
 const current={...record,deadlines:{}},cancel='0123456789abcdef';
 const journal:any[]=[{type:'email_processed',triage:'job',record_id:record.id,email_id:cancel,label:'scheduling_update'},{type:'alert_sent',kind:'calendar_cancel',record_id:record.id,key:`calendar_cancel:${record.id}:${cancel}`}];
 const options={journal,records:new Map([[record.id,current]]),now,thresholds};
 assert.equal(alertCandidates(options).length,0);
 journal.push({type:'email_processed',triage:'job',record_id:record.id,email_id:'fedcba9876543210',label:'invite'});
 assert.equal(alertCandidates(options).filter(row=>row.kind==='interview').length,1);
});

test('health alerts fire once per consecutive failure episode and pending age survives repeated claims',()=>{
 const journal:any[]=[];
 const candidates=()=>alertCandidates({journal,records:new Map(),now,thresholds});
 for(let i=0;i<3;i++)journal.push({type:'poll_summary',run_id:'bad-'+i,active_flags:['gemma_unreachable','poll_failed']});
 assert.equal(candidates().length,2);
 const keys=candidates().map(a=>a.key);for(const key of keys)journal.push({type:'alert_sent',key});
 journal.push({type:'poll_summary',run_id:'bad-3',active_flags:['gemma_unreachable','poll_failed']});assert.equal(candidates().length,0);
 journal.push({type:'poll_summary',run_id:'ok',active_flags:[]});
 for(let i=0;i<3;i++)journal.push({type:'poll_summary',run_id:'again-'+i,active_flags:['gemma_unreachable']});
 assert.equal(candidates().length,1);
 assert.equal(backlogOld([{email_id:'x',state:'claimed',ts:'2026-10-31T00:00:00Z'},{email_id:'x',state:'pending',ts:'2026-11-02T18:00:00Z'}],now,24),true);
});

test('actual poll persists important alerts, suppresses seed history and records fatal-run health failures',async()=>{
 const f=await pollFixture([{...fixtureMail,body:fixtureBodies.offer}]);
 try {
  await f.run({seeding:true});assert.ok((await f.store.readAll(['journal'])).some(r=>r.type==='alert_sent'&&r.kind==='offer'&&r.suppressed));
  let probes=0;f.options.clients.gemma.probe=async()=>{probes++;return false;};
  for(let i=0;i<4;i++)await f.run();
  assert.equal(probes,4);assert.equal((await f.store.readAll(['journal'])).filter(r=>r.type==='alert_sent'&&r.key.startsWith('health:gemma_unreachable')).length,1);
  const broken={list:async()=>{throw Error('synthetic fatal');},get:f.options.mail.get};
  for(let i=0;i<3;i++)await assert.rejects(f.run({mail:broken}));
  assert.equal((await f.store.readAll(['journal'])).filter(r=>r.type==='alert_sent'&&r.key.startsWith('health:poll_failed')).length,1);
 } finally {await f.close();}
});

test('any timed meeting notifies once when added and again within 30 minutes; meetings present at first read are baselined silently',async()=>{
 const journal:any[]=[],messages:string[]=[];
 const event=(id:string,minutes:number,title:string)=>({id,title,description:'',start:new Date(now.getTime()+minutes*60000).toISOString(),end:new Date(now.getTime()+(minutes+30)*60000).toISOString()});
 const existing=event('existing',180,'Standing sync'),allDay={...event('holiday',600,'Holiday'),allDay:true};
 const deliver=(events:any[]|undefined,at=now,records=new Map())=>deliverAlerts({journal,records,now:at,thresholds,events,telegram:{async send(text:string){messages.push(text);return 'recorded';}},seeding:false,runId:'meetings',append:async(row:any)=>{journal.push(row);}});
 await deliver(undefined);assert.equal(journal.length,0);
 await deliver([existing,allDay]);assert.equal(messages.length,0);
 assert.deepEqual(journal.map(r=>[r.key,r.suppressed]),[['meeting_added:baseline',true],['meeting_added:existing',true]]);
 const added=event('grader',45,'Grader test meeting');
 await deliver([existing,allDay,added]);
 assert.equal(messages.length,1);assert.match(messages[0],/^New meeting on your calendar:\nGrader test meeting\n.*10:45 AM PST to .*11:15 AM PST$/);
 await deliver([existing,allDay,added]);assert.equal(messages.length,1);
 await deliver([existing,allDay,added],new Date(now.getTime()+20*60000));
 assert.equal(messages.length,2);assert.match(messages[1],/^Meeting in 25 minutes:\nGrader test meeting/);
 await deliver([existing,allDay,added],new Date(now.getTime()+30*60000));assert.equal(messages.length,2);
 const overlap=event('overlap',50,'Overlapping call');
 await deliver([existing,allDay,added,overlap]);assert.match(messages[2],/Conflicts with: Grader test meeting/);
 const linked=event('linked',20,'Fable interview'),interview=new Map([[record.id,{...structuredClone(record),deadlines:{}}]]);
 const before=messages.length;await deliver([linked],now,interview);
 assert.deepEqual(messages.slice(before).map(m=>m.split('\n')[0]),['Fable, Engineer: oa at 2026-11-02T18:20:00Z.','New meeting on your calendar:']);
});
