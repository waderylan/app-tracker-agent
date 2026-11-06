import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail as mail,classification,extraction,scriptedClient, fixtureBodies} from '../fixtures/phase2/models.ts';
import { createFixtureSources } from '../../pipeline/src/adapters/sources.ts';
import { matchInvitation,pendingCalendarProposals } from '../../pipeline/src/calendar.ts';
import { TelegramSendError } from '../../pipeline/src/adapters/telegram.ts';
const start='2026-11-05T18:00:00.000Z',end='2026-11-05T19:00:00.000Z';
const invite={...mail,id:'invite',messageId:'<invite@ats.example>',subject:'Interview',body:fixtureBodies.technical,receivedAt:'2026-11-02T13:00:00.000Z',inReplyTo:mail.messageId};
const event={id:'invitation',title:'Technical interview: Fable (AI Engineer)',description:'Synthetic technical interview',start,end};
test('five-minute/company matching refuses unrelated background events and substring collisions',()=>{
 const boundary={...event,start:'2026-11-05T18:05:00.000Z'};
 assert.equal(matchInvitation(start,'Fable',[boundary])!.id,'invitation');
 assert.equal(matchInvitation(start,'Fable',[{...boundary,start:'2026-11-05T18:05:01.000Z'}]),null);
 assert.equal(matchInvitation(start,'Fable',[{...event,title:'Gym',description:'Background'}]),null);
 assert.equal(matchInvitation(start,'Core',[{...event,title:'Golf score',description:''}]),null);
});
test('existing invitation links once and replay creates no proposal or extra event',async()=>{
 const f=await pollFixture([mail,invite],[event,{id:'gym',title:'Gym',description:'',start,end}]);
 try{
  const result=await f.run();const record=[...result.records.values()][0];assert.equal(record.events.length,1);assert.equal(record.events[0].calendar_event_id,event.id);
  assert.equal((await f.store.readAll(['actions-poll'])).length,0);
  await f.run();assert.equal((await f.store.readAll(['journal'])).filter(e=>e.type==='event_recorded').length,1);
  assert.equal(result.calendarSnapshot.length,2);
 }finally{await f.close();}
});
test('email-only invite proposes once with conflicts and failed notices retry; confirmation links an event',async()=>{
 const gym={id:'gym',title:'Study block',description:'Background',start,end};
 const f=await pollFixture([mail,invite],[gym]);
 try{
  const failed=await f.run({telegram:{async send(){throw new TelegramSendError(503);}}});assert.ok(failed.summary.active_flags.includes('calendar_notice_pending'));
  let actions=await f.store.readAll(['actions-poll']);assert.equal(actions.length,1);assert.deepEqual(actions[0].conflicts,['Study block']);assert.match(actions[0].action_id,/^p/);
  let result=await f.run();assert.equal([...result.records.values()][0].events.length,0);assert.equal([...result.records.values()][0].pending.length,1);
  const notice=JSON.parse((await readFile(f.telegramPath,'utf8')).trim());assert.match(notice.text,/\/jobapprove p/);assert.match(notice.text,/\/jobreject p/);
  await f.run();assert.equal((await f.store.readAll(['actions-poll'])).length,1);assert.equal((await readFile(f.telegramPath,'utf8')).trim().split('\n').length,1);
  await f.store.append('actions-gw',{v:1,ts:f.time.now().toISOString(),type:'calendar_created',action_id:actions[0].action_id,calendar_event_id:'approved-event'});
  f.options.calendar=createFixtureSources([],[{...event,id:'approved-event'},gym]).calendar;
  result=await f.run();const record=[...result.records.values()][0];assert.equal(record.events.length,1);assert.equal(record.events[0].source,'proposal');assert.equal(record.pending.length,0);
 }finally{await f.close();}
});
test('seeding suppresses proposals/notices, then live reconciliation handles future email-only invitations',async()=>{
 const f=await pollFixture([mail,invite]);
 try{
  await f.run({seeding:true});assert.equal((await f.store.readAll(['actions-poll'])).length,0);
  await f.run();assert.equal((await f.store.readAll(['actions-poll'])).length,1);
 }finally{await f.close();}
});
test('rescheduled invitation snapshots replace current times and cancellation removes the linked view',async()=>{
 const f=await pollFixture([mail,invite],[event]);
 try{
  await f.run();
  const newStart='2026-11-06T18:00:00.000Z',newEnd='2026-11-06T19:00:00.000Z';
  const reschedule={...invite,id:'reschedule',messageId:'<reschedule@ats.example>',subject:'Rescheduled interview',body:'NEW_TIME',receivedAt:'2026-11-02T14:00:00.000Z'};
  const cancel={...invite,id:'cancel',messageId:'<cancel@ats.example>',subject:'Interview cancelled',body:'The interview is cancelled.',receivedAt:'2026-11-02T15:00:00.000Z'};
  const nim=scriptedClient(req=>req.task==='extract'?extraction:{...classification,label:'scheduling_update',event_start:typeof req.input==='object'&&req.input.text.includes('NEW_TIME')?newStart:null,event_end:typeof req.input==='object'&&req.input.text.includes('NEW_TIME')?newEnd:null});
  f.options.mail=createFixtureSources([mail,invite,reschedule]).mail;f.options.calendar=createFixtureSources([],[{...event,start:newStart,end:newEnd}]).calendar;
  let result=await f.run({clients:{gemma:f.gemma,nim}});assert.equal([...result.records.values()][0].events[0].event_start,newStart);assert.equal((await f.store.readAll(['actions-poll'])).length,0);
  f.options.mail=createFixtureSources([mail,invite,reschedule,cancel]).mail;f.options.calendar=createFixtureSources([]).calendar;
  result=await f.run({clients:{gemma:f.gemma,nim}});assert.equal([...result.records.values()][0].events.length,0);
  assert.equal((await f.store.readAll(['journal'])).filter(e=>e.type==='alert_sent'&&e.kind==='calendar_cancel').length,1);
 }finally{await f.close();}
});
test('email-only reschedule replaces the active proposal without external creation',async()=>{
 const f=await pollFixture([mail,invite]);
 try{
  await f.run();
  const update={...invite,id:'updated',messageId:'<updated@ats.example>',subject:'Rescheduled',body:'New interview time: starts 2026-11-06T18:00:00Z and ends 2026-11-06T19:00:00Z UTC.',receivedAt:'2026-11-02T15:00:00.000Z'};
  f.options.mail=createFixtureSources([mail,invite,update]).mail;
  const nim=scriptedClient(()=>({...classification,label:'scheduling_update',event_start:'2026-11-06T18:00:00.000Z',event_end:'2026-11-06T19:00:00.000Z'}));
  const result=await f.run({clients:{gemma:f.gemma,nim}}),actions=await f.store.readAll(['actions-poll']),journal=await f.store.readAll(['journal']);
  assert.equal(actions.length,2);assert.equal(pendingCalendarProposals(actions,journal,f.time.now()).length,1);assert.equal([...result.records.values()][0].pending.length,1);
 }finally{await f.close();}
});
test('snapshot-only changes retain event identity and never recreate deleted invitations',async()=>{
 const f=await pollFixture([mail,invite],[event]);
 try{
  await f.run();
  f.options.calendar=createFixtureSources([],[{...event,start:'2026-11-06T18:00:00.000Z',end:'2026-11-06T19:00:00.000Z'}]).calendar;
  let result=await f.run();assert.equal([...result.records.values()][0].events[0].event_start,'2026-11-06T18:00:00.000Z');
  f.options.calendar=createFixtureSources([]).calendar;result=await f.run();assert.equal([...result.records.values()][0].events.length,0);
  assert.equal((await f.store.readAll(['actions-poll'])).length,0);
 }finally{await f.close();}
});
