import { zonedMidnight } from '../pipeline/src/adapters/sources.ts';
import { jsonl } from '../pipeline/src/core/jsonl.ts';
import { reduceRecords } from '../pipeline/src/core/reducer.ts';
import { pendingCalendarProposals } from '../pipeline/src/calendar.ts';
import { SourceError } from '../pipeline/src/adapters/sources.ts';
import { seenMail } from '../pipeline/src/mailmeta.ts';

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
export async function readState(store:ReturnType<typeof jsonl>,now:Date,withReceipts=false) {
  const journal=await store.readAll(['journal']),actions=await store.readAll(['actions-gw','actions-poll']);
  // At an identical replay timestamp, the explicit gateway proposal wins the tie.
  orderedActions(actions);
  const created=new Set();
  for(const a of actions.filter(e=>['draft_created','calendar_proposed'].includes(e.type))) {
    if(created.has(a.action_id))throw new Error('Duplicate action identity');
    created.add(a.action_id);
  }
  const metadata=new Map<string,{threadId:string;receivedAt:string}>();
  if(withReceipts) {
    const seen=seenMail(journal);
    for(const e of journal.filter(e=>e.type==='email_processed'&&e.triage==='job'&&e.record_id&&!e.duplicate_of)) {
      const source=seen.get(e.email_id)?.meta;
      if(!source)throw new SourceError('unavailable');
      if(!Number.isFinite(Date.parse(source.receivedAt)))throw new Error('Invalid source receipt time');
      metadata.set(e.email_id,{threadId:source.threadId,receivedAt:source.receivedAt});
    }
  }
  const records=reduceRecords(journal,actions,metadata);
  const pending=[...activeDrafts(actions,journal,now),...pendingCalendarProposals(actions,journal,now).filter(a=>unexpired(a,now)&&!actions.some(e=>e.action_id===a.action_id&&e.type==='calendar_approved'))];
  for(const r of records.values())r.pending=pending.filter(a=>a.record_id===r.id||r.message_ids.includes(a.source_email_id)).map(a=>a.action_id);
  return {journal,actions,records,pending};
}
export async function sourceMail(mail:any,journal:any[],id:string) {
  const source=seenMail(journal).get(id)?.meta;
  if(!source)throw new Error('Job source unavailable');
  return mail.get(source.id);
}
export function range(input:any,now:Date) {
  const since=input.since ?? new Date(now.getTime()-86400000).toISOString(),until=input.until ?? new Date(now.getTime()+7*86400000).toISOString();
  if(!Number.isFinite(Date.parse(since))||!Number.isFinite(Date.parse(until))||Date.parse(until)<Date.parse(since))throw new Error('Invalid date range');
  return {since,until};
}

export function statisticsRange(input:any,now:Date) {
  if(!input.since&&!input.until)return null;
  const bound=(value:string,end=false)=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      if(!/(?:Z|[+-]\d{2}:\d{2})$/i.test(value))throw Error('Timestamp needs an explicit timezone');
      return value;
    }
    const start=zonedMidnight(value);
    if(!end)return start;
    const next=new Date(Date.parse(value+'T12:00:00Z')+86400000).toISOString().slice(0,10);
    return new Date(Date.parse(zonedMidnight(next))-1).toISOString();
  };
  return range({since:input.since?bound(input.since):'0001-01-01T00:00:00.000Z',until:input.until?bound(input.until,true):now.toISOString()},now);
}
