import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fixture } from './fixture.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
test('draft validates source-bound restoration, mirrors to Gmail Drafts, refuses unlisted sends and supersedes without sending',async()=>{
 const f=await fixture();try{
  const r=(await f.tool('jobs_list'))[0],input={record_id:r.id,to:f.config.allowlist[0],subject:'Reply',body:'Thanks. I saw [AMOUNT_1]. Best, William'};
  const outside=await f.tool('email_draft',{...input,to:'evil@outside.example'});
  assert.equal(outside.gmail_draft_saved,true);assert.equal(outside.sendable,false);assert.equal([...f.gmailDrafts.values()][0].to,'evil@outside.example');
  assert.match(await f.command('approve',outside.action_id),/refused/);assert.equal(f.effects.length,0);
  assert.match(await readFile(f.telegramPath,'utf8'),/not on the send allowlist/);
  assert.equal((await f.call('email_draft',{...input,body:'[EMAIL_99]'})).isError,true);
  const a=await f.tool('email_draft',input);assert.match(a.action_id,/^g/);assert.match(a.draft_text,/\[AMOUNT_1\]/);assert.equal(f.effects.length,0);
  const text=await readFile(f.telegramPath,'utf8');assert.match(text,/120k/);assert.ok(text.includes('/jobapprove '+a.action_id));
  assert.equal(f.gmailDrafts.size,1);assert.equal([...f.gmailDrafts.values()][0].subject,'Reply');
  const b=await f.tool('email_draft',{...input,subject:'Edited'});
  assert.deepEqual([...f.gmailDrafts.values()].map(d=>d.subject),['Edited']);
  const actions=await f.store.readAll(['actions-gw']);assert.ok(actions.some(e=>e.type==='draft_superseded'&&e.action_id===a.action_id));
  assert.deepEqual((await f.tool('jobs_get',{record_id:r.id})).pending,[b.action_id]);
  assert.doesNotMatch(JSON.stringify(actions),/120k|jobs@fable/);
  assert.match(await f.command('approve',b.action_id),/Sent/);assert.equal(f.effects.length,1);assert.equal(f.gmailDrafts.size,0);
 }finally{await f.close();}
});
test('recipient tokens restore only against the selected job source and are allowlisted twice',async()=>{
 const f=await fixture([{...fixtureMail,body:'Contact recruiter@example.com. Compensation $120k.'}]);try{
  const r=(await f.tool('jobs_list'))[0],data={record_id:r.id,to:'[EMAIL_2]',subject:'Reply',body:'Thanks [AMOUNT_1].'};
  const a=await f.tool('email_draft',data);
  assert.match(await f.command('approve',a.action_id),/Sent/);assert.equal(f.effects[0].to,'recruiter@example.com');
  const unlisted=await f.tool('email_draft',{...data,to:'[EMAIL_1]'});assert.equal(unlisted.sendable,false);
  assert.match(await f.command('approve',unlisted.action_id),/refused/);assert.equal(f.effects.length,1);
 }finally{await f.close();}
});
