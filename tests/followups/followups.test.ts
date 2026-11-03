import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail,scriptedClient } from '../fixtures/phase2/models.ts';
import { createService } from '../../plugin/service.ts';
import { cloudText } from '../../router/clients.ts';
import { TelegramSendError } from '../../pipeline/src/adapters/telegram.ts';

test('actual scheduled draft respects source time, tokenless output, signoff, approval compatibility and one follow-up per inbound',async()=>{
 const f=await pollFixture([{...fixtureMail,from:'Recruiter <recruiter@example.com>'}]);try{
  f.config.domains={...f.config.domains,ats:[...f.config.domains.ats,'example.com']};await f.run({seeding:true});
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'kb_written',kb_id:'k12345',key:'signoff',value:'Regards, William'});
  const nim=scriptedClient(req=>{assert.equal(req.task,'followup_draft');assert.doesNotMatch(cloudText(req),/120k|recruiter@/);return {subject:'Application update',body:'Could you share an update on my application?'};});
  f.time.value=new Date('2026-11-10T18:00:00Z');
  await f.run({clients:{...f.options.clients,nim}});
  let actions=await f.store.readAll(['actions-poll','actions-gw']);const draft=actions.find(a=>a.type==='draft_created');assert.ok(draft);assert.match(draft.draft_text,/Regards, William$/);assert.equal(draft.to,'[EMAIL_1]');
  const effects:any[]=[],service=createService({...f.options,writes:{async send(value:any){effects.push(value);return 'recorded-approved';}}});
  assert.equal(effects.length,0);assert.match(await service.command('approve',{channel:'telegram',isAuthorizedSender:true,senderId:f.config.approverIds[0],args:draft.action_id}),/^Sent/);assert.equal(effects.length,1);
  await f.run({clients:{...f.options.clients,nim}});assert.equal(nim.requests.length,1);assert.equal((await f.store.readAll(['actions-poll'])).filter(a=>a.type==='draft_created').length,1);
  assert.match(await readFile(f.telegramPath,'utf8'),/Follow-up draft/);
 }finally{await f.close();}
});
test('daily cap and failed notice recovery preserve existing intents; seed mode creates no follow-ups',async()=>{
 const messages=Array.from({length:5},(_,i)=>({...fixtureMail,id:'mail'+i,messageId:`<followup${i}@example.com>`,threadId:'thread'+i,subject:'Application '+i,from:'Recruiter <recruiter@example.com>'}));
 const f=await pollFixture(messages);try{
  f.config.domains={...f.config.domains,ats:[...f.config.domains.ats,'example.com']};
  const base=f.nim.complete.bind(f.nim),nim=scriptedClient(req=>req.task==='followup_draft'?{subject:'Update',body:'Please share an application update.'}:req.task==='extract'?{company:'Fable',role:'Role '+req.emailId,applied_date:'2026-11-02'}:base(req).then(r=>r.value));
  const gemma=scriptedClient(req=>({company:'Fable'+req.emailId,role:'Engineer',applied_date:'2026-11-02'}));
  const clients={gemma,nim};await f.run({clients,seeding:true});f.time.value=new Date('2026-11-10T18:00:00Z');await f.run({clients,seeding:true});assert.equal((await f.store.readAll(['actions-poll'])).length,0);
  let failing=true;const original=f.options.telegram.send;f.options.telegram.send=async(...args)=>{if(failing)throw new TelegramSendError();return original(...args);};
  await f.run({clients});assert.equal((await f.store.readAll(['actions-poll'])).filter(a=>a.type==='draft_created').length,3);
  failing=false;await f.run({clients});assert.equal((await f.store.readAll(['actions-poll'])).filter(a=>a.type==='draft_created').length,3);
  const notices=(await f.store.readAll(['journal'])).filter(a=>a.kind==='followup_draft');assert.equal(notices.length,3);
  assert.equal(nim.requests.filter(r=>r.task==='followup_draft').length,3);
 }finally{await f.close();}
});
