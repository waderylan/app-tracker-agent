// Live end-to-end check of the grader-facing behaviors against the real test account.
//
//   node deploy/local/grader-checks-live.ts
//
// 1. Meeting alerts: adds a meeting to the PRIMARY calendar the way a grader would, runs the real
//    poll with the real Google calendar source and the real Telegram bot, and expects
//    "New meeting" and "Meeting in N minutes" messages exactly once. The meeting is deleted afterwards.
// 2. Draft, don't send: runs the real email_draft tool on a real job email from the inbox with the
//    real Gmail writer. Expects the reply in Gmail Drafts, a refused approval for an unlisted
//    recipient, and no new message in Sent. The draft is deleted afterwards.
// Writes evidence/checks/grader-checks-live.txt. No email is sent.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { ownerEnv } from './owner-env.ts';
import { pollFixture } from '../../tests/fixtures/phase2/poll.ts';
import { scriptedClient,classification,extraction } from '../../tests/fixtures/phase2/models.ts';
import { createFixtureSources,createGogSources,gogExecutor } from '../../pipeline/src/adapters/sources.ts';
import { createTelegramSink } from '../../pipeline/src/adapters/telegram.ts';
import { createService } from '../../plugin/service.ts';
import { approvedWrites } from '../../plugin/writes.ts';

const account=ownerEnv('TEST_GMAIL'),calendarId=ownerEnv('TEST_CALENDAR_ID');
const gog=(...args:string[])=>JSON.parse(execFileSync('gog',['--account',account,'--client','pipeline','--json','--no-input',...args],{encoding:'utf8',windowsHide:true}));
const lines:string[]=[`Grader-facing checks against the live test account, ${new Date().toISOString()}`];
let failed=false;
const check=(name:string,ok:boolean,detail='')=>{lines.push(`${ok?'PASS':'FAIL'}  ${name}${detail?`  (${detail})`:''}`);if(!ok)failed=true;};
const sentCount=()=>gog('gmail','search','in:sent','--max','100').threads.length;

const real=createGogSources({run:gogExecutor({account}),calendarId});
const telegram=createTelegramSink({token:ownerEnv('TELEGRAM_BOT_TOKEN_DEV'),chatId:ownerEnv('TELEGRAM_OWNER_ID')});
const sent:{key:string;text:string;id:string}[]=[];
const recording={async send(text:string,key:string){const id=await telegram.send(text,key);sent.push({key,text,id});return id;}};

lines.push('','1. Meeting placed on the primary calendar');
const meetings=await pollFixture([]);
let eventId='';
try {
  const clock={now:()=>new Date()},run=()=>meetings.run({calendar:real.calendar,telegram:recording,clock});
  await run();
  check('first poll records existing meetings without messaging',sent.length===0,`${(await meetings.store.readAll(['journal'])).filter(r=>r.kind==='meeting_added').length} baseline rows`);
  const start=new Date(Date.now()+28*60000),end=new Date(start.getTime()+30*60000);
  const created=gog('calendar','create','primary','--summary','Grader test meeting (live check)','--from',start.toISOString(),'--to',end.toISOString(),'--send-updates','none');
  eventId=created.event?.id ?? created.id;
  lines.push(`      created primary-calendar event ${eventId} starting ${start.toISOString()}`);
  await run();
  const added=sent.find(m=>m.key===`meeting_added:${eventId}`),soon=sent.find(m=>m.key.startsWith(`meeting:${eventId}:`));
  check('"New meeting" alert delivered to Telegram',!!added?.id,added?`message ${added.id}: ${JSON.stringify(added.text)}`:'missing');
  check('"Meeting in N minutes" alert delivered to Telegram',!!soon?.id,soon?`message ${soon.id}: ${JSON.stringify(soon.text)}`:'missing');
  const count=sent.length;await run();
  check('a further poll repeats neither alert',sent.length===count);
} finally {
  if(eventId){gog('calendar','delete','primary',eventId,'--force','--send-updates','none');lines.push(`      deleted event ${eventId}`);}
  await meetings.close();
}

lines.push('','2. Draft a reply, do not send');
const thread=gog('gmail','search','in:inbox from:recruiting','--max','1').threads[0];
const mail=await real.mail.get(thread.id);
lines.push(`      source: real inbox message ${mail.id} "${mail.subject}"`);
const job=scriptedClient(req=>req.task==='triage'?{triage:'job'}:req.task==='extract'?{...extraction,company:'Briarmere Systems'}:classification,'live-check-model');
const drafts=await pollFixture([mail]);
const writes=approvedWrites({account,calendarId});
let draftId='';
try {
  await drafts.run({clients:{gemma:job,nim:job},clock:{now:()=>new Date()}});
  const service=createService({...drafts.options,...createFixtureSources([mail]),clock:{now:()=>new Date()},writes,telegram:recording});
  const before=sentCount();
  const record=(await service.tool('jobs_list',{}))[0];
  const result=await service.tool('email_draft',{record_id:record.id,to:'[EMAIL_1]',subject:`Re: ${mail.subject}`,body:'Thanks for reaching out. I am available Thursday afternoon. Best, William'});
  draftId=(await drafts.store.readAll(['actions-gw'])).find(a=>a.action_id===result.action_id)?.gmail_draft_id ?? '';
  const listed=gog('gmail','drafts','list').drafts.find((d:any)=>d.id===draftId);
  check('draft tool reports the Gmail copy',result.gmail_draft_saved===true,`action ${result.action_id}, gmail draft ${draftId}`);
  check('draft is in Gmail Drafts in the source thread',!!listed&&listed.threadId===mail.threadId,listed?`thread ${listed.threadId}`:'not listed');
  let refused='';try{await service.command('approve',{channel:'telegram',senderId:drafts.config.approverIds[0],isAuthorizedSender:true,args:result.action_id});}catch(error:any){refused=error.message;}
  check('approval to an unlisted recipient is refused',refused==='Recipient not allowed',refused||'not refused');
  check('Sent is unchanged',sentCount()===before,`${before} sent threads before and after`);
} finally {
  if(draftId){await writes.deleteDraft(draftId);lines.push(`      deleted draft ${draftId}`);}
  await drafts.close();
}

lines.push('',failed?'FAIL':'PASS');
writeFileSync('evidence/checks/grader-checks-live.txt',lines.join('\n')+'\n');
console.log(lines.join('\n'));
process.exitCode=failed?1:0;
