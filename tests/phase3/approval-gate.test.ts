import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './fixture.ts';
import { approvedWrites } from '../../plugin/writes.ts';
import { createService } from '../../plugin/service.ts';
import { readFile,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { localDate } from '../../pipeline/src/core/clock.ts';
const input=async(f:any)=>({record_id:(await f.tool('jobs_list'))[0].id,to:f.config.allowlist[0],subject:'Reply',body:'Thanks [AMOUNT_1].'});
test('only authenticated Telegram approver commands send; concurrent and repeated calls consume one intent',async()=>{
 const f=await fixture();try{
  f.config.allowFrom.push('1000000002');
  const a=await f.tool('email_draft',await input(f));
  for(const ctx of [{senderId:'1000000002'},{isAuthorizedSender:false},{channel:'webchat'},{senderId:undefined}])assert.match(await f.command('approve',a.action_id,ctx),/refused/);
  assert.equal(f.effects.length,0);assert.match(await f.command('pending'),new RegExp(a.action_id));
  const out=await Promise.all(Array.from({length:8},()=>f.command('approve',a.action_id)));
  assert.equal(out.filter(v=>v.startsWith('Sent')).length,1);assert.equal(f.effects.length,1);assert.match(f.effects[0].body,/120k/);
  assert.match(await f.command('approve',a.action_id),/Already handled/);
  assert.equal((await f.store.readAll(['actions-gw'])).filter(e=>e.type==='send_result'&&e.ok).length,1);
  assert.equal((await f.call('approve',{action_id:a.action_id}).catch(()=>({isError:true}))).isError,true);
 }finally{await f.close();}
});
test('reject, expiry, supersession, changed allowlist, source changes and draft tampering block sends',async()=>{
 const f=await fixture();try{
  const data=await input(f),a=await f.tool('email_draft',data);
  assert.match(await f.command('reject',a.action_id),/Rejected/);assert.match(await f.command('approve',a.action_id),/Already/);
  const b=await f.tool('email_draft',data);f.time.value=new Date('2026-11-03T18:00:00Z');
  assert.match(await f.command('approve',b.action_id),/expired/);f.time.value=new Date('2026-11-02T18:00:00Z');
  const c=await f.tool('email_draft',data),d=await f.tool('email_draft',data);assert.match(await f.command('approve',c.action_id),/superseded/);
  f.config.allowlist=['changed@example.com'];assert.match(await f.command('approve',d.action_id),/refused/);f.config.allowlist=[data.to];
  const originalGet=f.options.mail.get;f.options.mail.get=async(id:string)=>({...await originalGet(id),body:'changed source $900k'});
  assert.match(await f.command('approve',d.action_id),/refused/);f.options.mail.get=originalGet;
  const rows=await f.store.readAll(['actions-gw']);const action=rows.find(e=>e.action_id===d.action_id&&e.type==='draft_created');
  await f.store.append('actions-gw',{...action,hash:'0'.repeat(64)});
  // Duplicate creation IDs are an integrity error (not an alternative version).
  assert.match(await f.command('approve',d.action_id),/refused/);
  assert.equal(f.effects.length,0);
 }finally{await f.close();}
});
test('failed external operation and restart cannot repeat an uncertain effect; cap reserves uncertain intents',async()=>{
 const f=await fixture();try{
  const data=await input(f);let attempts=0;
  f.writes.send=async()=>{attempts++;throw new Error('SECRET_PROVIDER_DIAGNOSTIC');};
  const a=await f.tool('email_draft',data);assert.match(await f.command('approve',a.action_id),/uncertain/);
  const restarted=createService({...f.options,writes:f.writes});
  assert.match(await restarted.command('approve',{senderId:f.config.approverIds[0],channel:'telegram',isAuthorizedSender:true,args:a.action_id}),/Already/);
  assert.equal(attempts,1);
  f.config.thresholds.dailySends=1;
  const b=await f.tool('email_draft',data);assert.match(await f.command('approve',b.action_id),/refused/);assert.equal(attempts,1);
  f.time.value=new Date('2026-11-03T19:00:00Z');
  f.writes.send=async()=>{attempts++;return 'recovered';};
  const c=await f.tool('email_draft',data);assert.match(await f.command('approve',c.action_id),/Sent/);assert.equal(attempts,2);
  assert.doesNotMatch(JSON.stringify(await f.store.readAll(['actions-gw'])),/SECRET_PROVIDER/);
 }finally{await f.close();}
});
test('production writer uses constrained argv and stdin, no shell or extra recipients',async()=>{
 const calls:any[]=[];const writer=approvedWrites({account:'synthetic@example.com',calendarId:'primary',run:async(args,body)=>{calls.push({args,body});return {messageId:'gmail-synthetic'};}});
 assert.equal(await writer.send({to:'recruiter@example.com',subject:'$(hostile)',body:'test body'}),'gmail-synthetic');
 assert.deepEqual(calls[0],{args:['gmail','send','--to','recruiter@example.com','--subject','$(hostile)','--body-file','-'],body:'test body'});
 await assert.rejects(writer.send({to:'a@example.com,b@example.com',subject:'x',body:'x'}));
});
test('changing stored draft text without its source-bound hash blocks a real approval attempt',async()=>{
 const f=await fixture();try{
  const a=await f.tool('email_draft',await input(f)),file=join(f.config.paths.bucketDir,'actions-gw-'+localDate(f.time.now())+'.jsonl');
  const rows=(await readFile(file,'utf8')).trim().split('\n').map(line=>JSON.parse(line));
  rows.find(e=>e.type==='draft_created'&&e.action_id===a.action_id).draft_text='Tampered.';
  await writeFile(file,rows.map(row=>JSON.stringify(row)).join('\n')+'\n');
  assert.match(await f.command('approve',a.action_id),/refused/);assert.equal(f.effects.length,0);
 }finally{await f.close();}
});
test('an action expiring while its source is fetched cannot reach the writer',async()=>{
 const f=await fixture();try{
  const a=await f.tool('email_draft',await input(f));
  f.time.value=new Date('2026-11-03T17:59:59Z');
  const original=f.options.mail.get;f.options.mail.get=async(id:string)=>{const m=await original(id);f.time.value=new Date('2026-11-03T18:00:00Z');return m;};
  assert.match(await f.command('approve',a.action_id),/refused/);assert.equal(f.effects.length,0);
 }finally{await f.close();}
});
