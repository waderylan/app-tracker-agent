import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.ts';
import { fixtureMail, fixtureBodies} from '../fixtures/phase2/models.ts';
test('registered job handlers use actual poll projection and filter/history statistics',async()=>{
 const f=await fixture();try{
  const rows=await f.tool('jobs_list');assert.equal(rows.length,1);const r=rows[0];
  assert.equal(r.company,'Fable');assert.equal(r.status,'Applied');assert.equal((await f.tool('jobs_list',{status:'Offer'})).length,0);
  assert.equal((await f.tool('jobs_list',{company:'fab',origin:'applied',stage:'applied',since:'2026-11-01T00:00:00Z'})).length,1);
  assert.equal((await f.call('jobs_list',{status:'invented'})).isError,true);
  assert.equal((await f.tool('jobs_get',{record_id:r.id})).message_ids.length,1);
  const stats=await f.tool('jobs_stats');assert.equal(stats.applications,1);assert.equal(stats.response_rate,0);assert.equal(stats.funnel.applied,1);
  assert.equal(stats.time_in_stage.applied.avg_hours,0);assert.equal(JSON.stringify(rows).includes('compensation'),false);
  assert.equal((await f.call('jobs_get',{record_id:'absent'})).isError,true);
  assert.equal((await f.call('jobs_stats',{since:'bad'})).isError,true);
 }finally{await f.close();}
});
test('funnel counts each reached stage once and measures response and elapsed stage time',async()=>{
 const invite={...fixtureMail,id:'invite',messageId:'<stats-invite@ats.example>',body:fixtureBodies.technical,receivedAt:'2026-11-02T13:00:00Z'};
 const f=await fixture([fixtureMail,invite]);try{
  f.time.value=new Date('2026-11-02T20:00:00Z');
  const stats=await f.tool('jobs_stats'),r=(await f.tool('jobs_list'))[0];
  assert.equal(stats.applications,1);assert.equal(stats.response_rate,1);assert.equal(stats.funnel.applied,1);assert.equal(stats.funnel.technical,1);
  assert.equal(stats.time_in_stage.technical.avg_hours,2);
  assert.equal((await f.tool('jobs_stats',{since:'2026-10-01T00:00:00Z',until:'2026-10-31T00:00:00Z'})).applications,0);
 }finally{await f.close();}
});
test('recent-mail job filters use source receipt time rather than November processing of October mail',async()=>{
 const old={...fixtureMail,receivedAt:'2026-10-01T12:00:00.000Z'};
 const f=await fixture([old]);try{
  const [r]=await f.tool('jobs_list'),[email]=await f.tool('email_list');
  assert.equal(r.last_inbound_at,old.receivedAt);assert.equal(r.last_inbound_at,email.received_at);
  assert.deepEqual(r.thread_ids,[old.threadId]);
  assert.equal((await f.tool('jobs_get',{record_id:r.id})).last_inbound_at,old.receivedAt);
  assert.deepEqual(await f.tool('jobs_list',{since:'2026-11-01T00:00:00Z'}),[]);
  assert.equal((await f.tool('jobs_list',{since:'2026-09-30T00:00:00Z'})).length,1);
  f.options.mail.list=async()=>{throw new Error('mail source down');};
  f.options.mail.get=f.options.mail.list;
  assert.deepEqual(await f.tool('jobs_list',{since:'2026-11-01T00:00:00Z'}),[]);
  assert.equal((await f.tool('jobs_get',{record_id:r.id})).last_inbound_at,old.receivedAt);
  assert.equal((await f.tool('email_list'))[0].received_at,old.receivedAt);
 }finally{await f.close();}
});

test('statistics default to all time; date-only bounds are inclusive Pacific days',async()=>{
 const f=await fixture();try{
  const all=await f.tool('jobs_stats');assert.equal(all.scope.cohort,'all tracked records');assert.equal(all.scope.since,null);
  const day=await f.tool('jobs_stats',{since:'2026-11-02',until:'2026-11-02'});
  assert.equal(day.scope.since,'2026-11-02T08:00:00.000Z');assert.equal(day.scope.until,'2026-11-03T07:59:59.999Z');assert.equal(day.applications,1);
  assert.equal((await f.call('jobs_stats',{since:'2026-11-02T12:00:00'})).isError,true);
 }finally{await f.close();}
});
