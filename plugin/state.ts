import { jsonl } from '../pipeline/src/core/jsonl.ts';
import { reduceRecords } from '../pipeline/src/core/reducer.ts';
import { pendingCalendarProposals } from '../pipeline/src/calendar.ts';
import { emailId } from '../pipeline/src/core/ids.ts';
import { SourceError,type MailSource } from '../pipeline/src/adapters/sources.ts';

export function unexpired(action:any,now:Date) {
  const age=now.getTime()-Date.parse(action.ts);
  return age>=0&&age<86400000&&Date.parse(action.expires_at)>now.getTime();
}
export function activeDrafts(actions:any[],journal:any[],now:Date) {
  const records=new Map(journal.filter(e=>e.type==='email_processed'&&e.triage==='job').map(e=>[e.email_id,e.record_id]));
  const latest=new Map();
  for(const a of actions)if(a.type==='draft_created')latest.set(records.get(a.source_email_id) ?? a.source_email_id,a);
  return [...latest.values()].filter(a=>unexpired(a,now)&&!actions.some(e=>e.action_id===a.action_id&&['draft_approved','draft_rejected','draft_expired','draft_superseded'].includes(e.type)));
}
export function orderedActions(actions:any[]) {
  return actions.sort((a,b)=>Date.parse(a.ts)-Date.parse(b.ts)||Number(a.action_id.startsWith('g'))-Number(b.action_id.startsWith('g')));
}
export async function readState(store:ReturnType<typeof jsonl>,now:Date,mail?:MailSource) {
  const journal=await store.readAll(['journal']),actions=await store.readAll(['actions-gw','actions-poll']);
  // At an identical replay timestamp, the explicit gateway proposal wins the tie.
  orderedActions(actions);
  const created=new Set();
  for(const a of actions.filter(e=>['draft_created','calendar_proposed'].includes(e.type))) {
    if(created.has(a.action_id))throw new Error('Duplicate action identity');
    created.add(a.action_id);
  }
  const metadata=new Map<string,{threadId:string;receivedAt:string}>();
  if(mail) {
    const required=new Set<string>(journal.filter(e=>e.type==='email_processed'&&e.triage==='job'&&e.record_id&&!e.duplicate_of).map(e=>e.email_id));
    if(required.size)for(const ref of await mail.list('1970-01-01T00:00:00.000Z')) {
      const source=await mail.get(ref),id=emailId(source.messageId);
      if(required.has(id)) {
        if(!Number.isFinite(Date.parse(source.receivedAt)))throw new Error('Invalid source receipt time');
        metadata.set(id,{threadId:source.threadId,receivedAt:source.receivedAt});
        if(metadata.size===required.size)break;
      }
    }
    if(metadata.size!==required.size)throw new SourceError('unavailable');
  }
  const records=reduceRecords(journal,actions,metadata);
  const pending=[...activeDrafts(actions,journal,now),...pendingCalendarProposals(actions,journal,now).filter(a=>unexpired(a,now)&&!actions.some(e=>e.action_id===a.action_id&&e.type==='calendar_approved'))];
  for(const r of records.values())r.pending=pending.filter(a=>a.record_id===r.id||r.message_ids.includes(a.source_email_id)).map(a=>a.action_id);
  return {journal,actions,records,pending};
}
export async function sourceMail(mail:any,id:string) {
  for(const ref of await mail.list('1970-01-01T00:00:00.000Z')) {
    const message=await mail.get(ref);
    if(emailId(message.messageId)===id)return message;
  }
  throw new Error('Job source unavailable');
}
export function range(input:any,now:Date) {
  const since=input.since ?? new Date(now.getTime()-86400000).toISOString(),until=input.until ?? new Date(now.getTime()+7*86400000).toISOString();
  if(!Number.isFinite(Date.parse(since))||!Number.isFinite(Date.parse(until))||Date.parse(until)<Date.parse(since))throw new Error('Invalid date range');
  return {since,until};
}
