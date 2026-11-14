import { COMMAND_NAMES } from './command-names.ts';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { acquirePollLock } from '../pipeline/src/core/lock.ts';
import { actionId } from '../pipeline/src/core/ids.ts';
import { localDate } from '../pipeline/src/core/clock.ts';
import { restore,redactMail,redact } from '../pipeline/src/core/redaction.ts';
import { readState,sourceMail,activeDrafts } from './state.ts';
import { validPreference } from '../pipeline/src/core/kb.ts';

export function draftHash(draft:any,source:any) {
  return createHash('sha256').update(JSON.stringify([draft.source_email_id,draft.to,draft.subject,draft.draft_text,source.text,[...source.tokens]])).digest('hex');
}
export async function locked(config:any,time:any,run:()=>Promise<any>) {
  const lock=await acquirePollLock(join(config.paths.stateDir,'gateway-actions'),time.now(),config.thresholds.lockMinutes);
  if(!lock)throw new Error('Gateway action busy; retry');
  let pollLock:Awaited<ReturnType<typeof acquirePollLock>>;
  try {
    pollLock=await acquirePollLock(config.paths.stateDir,time.now(),config.thresholds.lockMinutes);
    if(!pollLock)throw new Error('Poll active; retry after it finishes');
    return await run();
  } finally{try{await pollLock?.release();}finally{await lock.release();}}
}
export function entry(time:any,type:string,fields:any) {return {v:1,ts:time.now().toISOString(),type,...fields};}
export function allowRecipient(value:string,config:any) {
  if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(value)||!config.allowlist.some((v:string)=>v.toLowerCase()===value.toLowerCase()))throw new Error('Recipient not allowed');
}
export async function notice(telegram:any,text:string,key:string) {
  for(let i=0;i<text.length;i+=4000)await telegram.send(text.slice(i,i+4000),key+':'+i);
}
export async function discardGmailDraft(writes:any,action:any) {
  if(!action.gmail_draft_id)return;
  try{await writes.deleteDraft(action.gmail_draft_id);}catch{}
}
export async function draft(options:any,input:any) {
 const {config,time,store,mail,telegram,writes}=options;
 return locked(config,time,async()=>{
  const s=await readState(store,time.now()),record=s.records.get(input.record_id);
  if(!record)throw new Error('Unknown record');
  const row=s.journal.filter(e=>e.type==='email_processed'&&e.triage==='job'&&e.record_id===record.id&&!e.duplicate_of).at(-1);
  if(!row)throw new Error('No job source');
  const original=await sourceMail(mail,s.journal,row.email_id),source=redactMail(original);
  const to=restore(input.to,row.email_id,source);
  if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to))throw new Error('Invalid recipient');
  if(/[\r\n]/.test(input.subject)||redact(row.email_id,input.subject).text!==input.subject||redact(row.email_id,input.body).text!==input.body)throw new Error('Draft must use redacted source tokens');
  const a=entry(time,'draft_created',{action_id:actionId('g'),source_email_id:row.email_id,to:input.to,subject:input.subject,draft_text:input.body,expires_at:new Date(time.now().getTime()+Math.min(24,config.thresholds.expiryHours)*3600000).toISOString()});
  a.hash=draftHash(a,source);
  const subject=restore(a.subject,row.email_id,source),body=restore(a.draft_text,row.email_id,source);
  for(const previous of activeDrafts(s.actions,s.journal,time.now())) {
    if(!record.message_ids.includes(previous.source_email_id))continue;
    await store.append('actions-gw',entry(time,'draft_superseded',{action_id:previous.action_id}));
    await discardGmailDraft(writes,previous);
  }
  // The Gmail copy is for review only. /jobapprove sends the stored, hash-checked text, never the Gmail draft.
  try{a.gmail_draft_id=await writes.draft({to,subject,body,replyTo:original.id});}catch{a.gmail_draft_id=null;}
  await store.append('actions-gw',a);
  let sendable=true;try{allowRecipient(to,config);}catch{sendable=false;}
  await notice(telegram,`To: ${to}\nSubject: ${subject}\n\n${body}\n\n${a.gmail_draft_id?'Saved to Gmail Drafts.':'Gmail draft not saved.'}${sendable?'':' The recipient is not on the send allowlist, so approval will be refused.'}\nExpires: ${a.expires_at}\n/${COMMAND_NAMES.approve} ${a.action_id}\n/${COMMAND_NAMES.reject} ${a.action_id}`,a.action_id);
  return {action_id:a.action_id,subject:a.subject,draft_text:a.draft_text,expires_at:a.expires_at,gmail_draft_saved:!!a.gmail_draft_id,sendable};
 });
}
export async function preference(options:any,input:any) {
 const {config,time,store,telegram}=options;
 return locked(config,time,async()=>{
  if(!validPreference(input.key,input.value)||Array.isArray(input.value)&&input.value.length!==1)throw new Error('Invalid preference');
  const s=await readState(store,time.now());
  if(s.actions.filter(e=>e.type==='kb_proposed'&&localDate(e.ts)===localDate(time.now())).length>=Math.min(5,config.thresholds.dailyKb))throw new Error('KB daily cap');
  const id=actionId('k');
  await store.append('actions-gw',entry(time,'kb_proposed',{action_id:id,kb_id:id,key:input.key,value:input.value}));
  await notice(telegram,`Preference ${id}: ${input.key} = ${JSON.stringify(input.value)}\nApplied by the next poll.\n/forget ${id}`,id);
  return {proposal_id:id};
 });
}
