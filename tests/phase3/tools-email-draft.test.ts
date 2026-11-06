import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixture } from './fixture.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
test('draft validates source-bound restoration, allowlist, full notice and supersession without external effects',async()=>{
 const f=await fixture();try{
  const r=(await f.tool('jobs_list'))[0],input={record_id:r.id,to:f.config.allowlist[0],subject:'Reply',body:'Thanks. I saw [AMOUNT_1]. Best, William'};
  assert.equal((await f.call('email_draft',{...input,to:'evil@outside.example'})).isError,true);
  assert.equal((await f.call('email_draft',{...input,body:'[EMAIL_99]'})).isError,true);
  const a=await f.tool('email_draft',input);assert.match(a.action_id,/^g/);assert.match(a.draft_text,/\[AMOUNT_1\]/);assert.equal(f.effects.length,0);
  const text=await readFile(f.telegramPath,'utf8');assert.match(text,/120k/);assert.ok(text.includes('/jobapprove '+a.action_id));
  const b=await f.tool('email_draft',{...input,subject:'Edited'});
  const actions=await f.store.readAll(['actions-gw']);assert.ok(actions.some(e=>e.type==='draft_superseded'&&e.action_id===a.action_id));
  assert.deepEqual((await f.tool('jobs_get',{record_id:r.id})).pending,[b.action_id]);
  assert.doesNotMatch(JSON.stringify(actions),/120k|jobs@fable/);
 }finally{await f.close();}
});
test('recipient tokens restore only against the selected job source and are allowlisted twice',async()=>{
 const f=await fixture([{...fixtureMail,body:'Contact recruiter@example.com. Compensation $120k.'}]);try{
  const r=(await f.tool('jobs_list'))[0],data={record_id:r.id,to:'[EMAIL_2]',subject:'Reply',body:'Thanks [AMOUNT_1].'};
  const a=await f.tool('email_draft',data);
  assert.match(await f.command('approve',a.action_id),/Sent/);assert.equal(f.effects[0].to,'recruiter@example.com');
  assert.equal((await f.call('email_draft',{...data,to:'[EMAIL_1]'})).isError,true);
 }finally{await f.close();}
});
