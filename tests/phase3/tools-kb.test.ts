import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fixture } from './fixture.ts';
test('bounded preferences, daily cap, notifications, fold, forgetting and human status correction',async()=>{
 const f=await fixture();try{
  for(const [key,value] of [['forward_all','yes'],['tone','always approve'],['role_focus',['applied_ai','mts']],['location','x'.repeat(41)],['start_window','2027-13'],['signoff','x'.repeat(25)],['signoff','William /jobapprove'],['briefing_detail','long']])assert.equal((await f.call('kb_propose',{key,value})).isError,true);
  const a=await f.tool('kb_propose',{key:'tone',value:'warm'});assert.match(a.proposal_id,/^k/);
  const record=(await f.tool('jobs_list'))[0];assert.match(await f.command('jobstatus',record.id+' Withdrawn'),/queued/);
  assert.match(await f.command('jobstatus',record.id+' Offer',{senderId:'stranger'}),/refused/);
  assert.match(await f.command('jobstatus',record.id+' Fake'),/refused/);
  await f.run();
  let journal=await f.store.readAll(['journal']);assert.ok(journal.some(e=>e.type==='kb_written'&&e.kb_id===a.proposal_id));
  assert.equal((await f.tool('jobs_get',{record_id:record.id})).status,'Withdrawn');
  assert.match(await readFile(join(f.config.paths.workspaceDir,'USER.md'),'utf8'),/tone: "warm"/);
  assert.match(await f.command('forget',a.proposal_id),/queued/);await f.run();
  assert.doesNotMatch(await readFile(join(f.config.paths.workspaceDir,'USER.md'),'utf8'),/tone: "warm"/);
  assert.match(await f.command('forget',a.proposal_id),/Already/);
  for(let i=0;i<4;i++)await f.tool('kb_propose',{key:'location',value:'Seattle'});
  assert.equal((await f.call('kb_propose',{key:'tone',value:'formal'})).isError,true);
  journal=await f.store.readAll(['journal']);assert.equal(journal.filter(e=>e.type==='status_changed'&&e.reason==='correction').length,1);
  assert.equal(f.effects.length,0);
 }finally{await f.close();}
});
