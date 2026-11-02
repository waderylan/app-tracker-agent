import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
import { emailId } from '../../pipeline/src/core/ids.ts';
test('registered reads resolve only processed job IDs; source-bound canonical redaction never returns non-job data',async()=>{
 const noise={...fixtureMail,id:'noise',messageId:'<noise@bank.example>',from:'Bank <bank@bank.example>',threadId:'noise',body:'PRIVATE_FIXTURE_CANARY brokerage balance',subject:'Statement'};
 const f=await fixture([fixtureMail,noise]);try{
  const rows=await f.tool('email_list');assert.equal(rows.length,1);assert.equal(rows[0].subject,fixtureMail.subject);
  const read=await f.tool('email_get',{message_ref:rows[0].message_ref});
  assert.equal(read.untrusted,true);assert.match(read.text,/\[AMOUNT_1\]/);assert.doesNotMatch(read.text,/120k|jobs@|fable@/);
  assert.equal((await f.call('email_get',{message_ref:emailId(noise.messageId)})).isError,true);
  assert.equal((await f.call('email_get',{message_ref:fixtureMail.id})).isError,true);
  assert.equal((await f.tool('email_list',{since:'2026-11-03T00:00:00Z'})).length,0);
  assert.equal((await f.call('email_list',{label:'not_job'})).isError,true);
  assert.doesNotMatch(JSON.stringify(rows)+read.text,/PRIVATE_FIXTURE_CANARY|brokerage/);
 }finally{await f.close();}
});
