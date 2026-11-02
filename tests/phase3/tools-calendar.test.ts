import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
import { freeBlocks } from '../../pipeline/src/adapters/schedule.ts';
import { approvedWrites } from '../../plugin/writes.ts';
const times={start:'2026-11-05T18:00:00.000Z',end:'2026-11-05T19:00:00.000Z'};
test('calendar proposals, fresh conflict check, approval and repeated/concurrent creation use actual selectors',async()=>{
 const f=await fixture();try{
  const record=(await f.tool('jobs_list'))[0],data={...times,record_id:record.id,title:'Fable interview'};
  const list=await f.tool('calendar_list',{since:'2026-11-05T17:00:00Z',until:'2026-11-06T02:00:00Z'});
  assert.equal(list.events.length,0);assert.equal(list.free_blocks.length,1);
  const a=await f.tool('calendar_propose',data);assert.equal(f.effects.length,0);
  await f.options.calendar.create({title:'New conflict',description:'',...times});
  assert.match(await f.command('approve',a.action_id),/refused/);assert.equal(f.effects.length,0);
  f.time.value=new Date(f.time.now().getTime()+1000);
  const b=await f.tool('calendar_propose',{...data,start:'2026-11-06T18:00:00Z',end:'2026-11-06T19:00:00Z'});
  assert.match(await f.command('approve',a.action_id),/superseded/);
  const results=await Promise.all([f.command('approve',b.action_id),f.command('approve',b.action_id)]);
  assert.equal(results.filter(x=>x.startsWith('Created')).length,1);assert.equal(f.effects.length,1);
  assert.match(await f.command('approve',b.action_id),/Already/);
  assert.equal((await f.call('calendar_propose',{...data,end:data.start})).isError,true);
 }finally{await f.close();}
});
test('pipeline proposals share approval path; matching invitations, rejection, cancellation and failed creation stay safe',async()=>{
 const invite={...fixtureMail,body:'TECHNICAL_INVITE'};
 const f=await fixture([invite]);try{
  let a=(await f.store.readAll(['actions-poll'])).find(e=>e.type==='calendar_proposed');assert.ok(a);
  assert.match(await f.command('pending'),new RegExp(a.action_id));
  f.writes.create=async()=>{throw new Error('credential must not escape');};
  assert.match(await f.command('approve',a.action_id),/uncertain/);assert.match(await f.command('approve',a.action_id),/Already/);
  const record=(await f.tool('jobs_list'))[0];
  const b=await f.tool('calendar_propose',{...times,record_id:record.id,title:'Fable interview'});
  assert.match(await f.command('pending'),new RegExp(b.action_id));
  assert.match(await f.command('reject',b.action_id),/Rejected/);
  await f.options.calendar.create({id:'existing',title:'Fable interview',description:'',...times} as any);
  assert.equal((await f.call('calendar_propose',{...times,record_id:record.id,title:'Fable interview'})).isError,true);
 }finally{await f.close();}
});
test('weekday gaps merge busy intervals, respect all-day, transparency and DST date boundaries',()=>{
 const e=(start:string,end:string,extra:any={})=>({id:'x',title:'busy',description:'',start,end,...extra});
 const gaps=freeBlocks([e('2026-11-02T18:00:00Z','2026-11-02T20:00:00Z'),e('2026-11-02T19:00:00Z','2026-11-02T21:00:00Z'),e('2026-11-02T22:00:00Z','2026-11-02T23:00:00Z',{transparent:true})],'2026-11-02T17:00:00Z','2026-11-03T02:00:00Z');
 assert.deepEqual(gaps,[{start:'2026-11-02T17:00:00.000Z',end:'2026-11-02T18:00:00.000Z'},{start:'2026-11-02T21:00:00.000Z',end:'2026-11-03T02:00:00.000Z'}]);
 assert.equal(freeBlocks([e('2026-11-02T08:00:00Z','2026-11-03T08:00:00Z',{allDay:true})],'2026-11-02T17:00:00Z','2026-11-03T02:00:00Z').length,0);
});
test('production calendar adapter uses pinned creation command without attendees or updates',async()=>{
 const calls:any[]=[];const writer=approvedWrites({account:'synthetic@example.com',calendarId:'primary',run:async(args)=>{calls.push(args);return {event:{id:'recorded'}};}});
 assert.equal(await writer.create({title:'Fable',...times,description:'Record'}),'recorded');assert.equal(calls[0].at(-1),'none');assert.equal(calls[0].includes('--attendees'),false);
});
