import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.ts';
test('registered job handlers use actual poll projection and filter/history statistics',async()=>{
 const f=await fixture();try{
  const rows=await f.tool('jobs_list');assert.equal(rows.length,1);const r=rows[0];
  assert.equal(r.company,'Fable');assert.equal(r.status,'Applied');assert.equal((await f.tool('jobs_list',{status:'Offer'})).length,0);
  assert.equal((await f.tool('jobs_list',{company:'fab',origin:'applied',stage:'applied',since:'2026-11-01T00:00:00Z'})).length,1);
  assert.equal((await f.call('jobs_list',{status:'invented'})).isError,true);
  assert.equal((await f.tool('jobs_get',{record_id:r.id})).message_ids.length,1);
  const stats=await f.tool('jobs_stats');assert.equal(stats.applications,1);assert.equal(stats.response_rate,0);assert.equal(stats.funnel.applied,1);
  assert.equal(stats.time_in_stage[r.id][0].hours,0);assert.equal(JSON.stringify(rows).includes('compensation'),false);
  assert.equal((await f.call('jobs_get',{record_id:'absent'})).isError,true);
  assert.equal((await f.call('jobs_stats',{since:'bad'})).isError,true);
 }finally{await f.close();}
});

