import { transition } from './transitions.ts';

export type JobRecord = {
  id: string; origin: string; company: string; role: string; applied_date: string | null;
  status: string | null; stage: string | null; stage_history: any[]; status_history: any[];
  deadlines: Record<string, any>; events: any[]; message_ids: string[]; thread_ids: string[];
  last_inbound_at: string | null; provisional: boolean; needs_review: boolean; prep: any; pending: string[];
};

export function reduceRecords(journal: any[], actions: any[] = [], metadata: Map<string,{threadId:string;receivedAt:string}> = new Map()): Map<string, JobRecord> {
  const records = new Map<string, JobRecord>();
  const folded = new Set(journal.filter(e => e.type === 'action_folded').map(e => `${e.action_id}:${e.action_type}`));
  const seen = new Set<string>();
  const entries = [...journal, ...actions.filter(e => e.type!=='status_corrected' || !folded.has(`${e.action_id}:${e.type}`))].sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
  const provisional = new Map<string,Set<string>>();
  for (const e of entries) {
    if (e.type === 'record_created' && !records.has(e.record_id)) records.set(e.record_id, {
      id: e.record_id, origin: e.origin, company: e.company, role: e.role, applied_date: e.applied_date,
      status: null, stage: null, stage_history: [], status_history: [], deadlines: {}, events: [], message_ids: [], thread_ids: [],
      last_inbound_at: null, provisional: false, needs_review: e.needs_review, prep: null, pending: [],
    });
    const r = records.get(e.record_id);
    if (!r) continue;
    if (e.type === 'status_changed' || e.type === 'status_corrected') {
      r.status_history.push({ from: r.status, to: e.to, ts: e.ts }); r.status = e.to;
    } else if (e.type === 'stage_changed') {
      const key = `${r.id}:${e.stage}:${e.email_id}`;
      if (!seen.has(key)) { r.stage = e.stage; r.stage_history.push({ stage: e.stage, ts: e.ts, email_id: e.email_id }); seen.add(key); }
    } else if (e.type === 'deadline_set') r.deadlines[e.kind] = { at: e.at, email_id: e.email_id };
    else if (e.type === 'event_recorded' && !r.events.some(event => event.calendar_event_id === e.calendar_event_id && event.event_start === e.event_start)) r.events.push(e);
    else if (e.type === 'email_processed' && e.triage === 'job' && !e.duplicate_of) {
      if (!r.message_ids.includes(e.email_id)) r.message_ids.push(e.email_id);
      const source=metadata.get(e.email_id);
      if(source?.threadId && !r.thread_ids.includes(source.threadId))r.thread_ids.push(source.threadId);
      const inbound=source?.receivedAt ?? e.ts;
      if(!r.last_inbound_at || Date.parse(inbound)>Date.parse(r.last_inbound_at))r.last_inbound_at=inbound;
      if(e.provisional){const ids=provisional.get(r.id) ?? new Set();ids.add(e.email_id);provisional.set(r.id,ids);}
    } else if (e.type === 'provisional_recheck') provisional.get(r.id)?.delete(e.email_id);
    else if (e.type === 'prep_cached') r.prep = e;
  }
  const closed = new Set(actions.filter(e => e.type==='send_result'&&e.ok || /_(?:rejected|expired|superseded|created)$/.test(e.type) && !['draft_created', 'calendar_proposed'].includes(e.type)).map(e => e.action_id));
  const latestProposal=new Map<string,string>();
  for(const action of actions)if(action.type==='calendar_proposed')latestProposal.set(action.record_id,action.action_id);
  for(const action of actions) {
    const id=action.record_id ?? journal.find(row=>row.type==='email_processed'&&row.email_id===action.source_email_id)?.record_id;
    const replaced=action.type==='calendar_proposed'&&latestProposal.get(id)!==action.action_id;
    const cancelled=action.type==='calendar_proposed'&&journal.some(row=>row.type==='alert_sent'&&row.kind==='calendar_cancel'&&row.record_id===id&&Date.parse(row.ts)>=Date.parse(action.ts));
    if(['draft_created','calendar_proposed'].includes(action.type) && records.has(id) && !closed.has(action.action_id)&&!replaced&&!cancelled)records.get(id)!.pending.push(action.action_id);
  }
  for(const record of records.values())record.provisional=(provisional.get(record.id)?.size ?? 0)>0;
  return records;
}

export function ghostEntries(records: Iterable<JobRecord>, now: Date, days = 21): any[] {
  return [...records].filter(r => ['Applied', 'Interviewing'].includes(r.status!) && r.last_inbound_at && now.getTime() - Date.parse(r.last_inbound_at) >= days * 86400000).map(r => ({
    v: 1, ts: now.toISOString(), type: 'status_changed', record_id: r.id, from: r.status, to: 'Ghosted', reason: 'ghost_timer', email_id: null,
  }));
}

export function transitionEntries(record: JobRecord, label: string, stage: string | null, emailId: string, ts: string): any[] {
  const result = transition({ label, stage, status: record.status, currentStage: record.stage, hasTrackedThread: true, history: record.status_history });
  const rows: any[] = [];
  if (result.status !== record.status) rows.push({ type: 'status_changed', record_id: record.id, from: record.status, to: result.status, reason: 'label', email_id: emailId });
  if (result.effects.includes('stage') || record.stage === null) rows.push({ type: 'stage_changed', record_id: record.id, stage: result.stage ?? (record.origin === 'sourced' ? 'sourced' : 'applied'), email_id: emailId });
  return rows.map(e => ({ v: 1, ts, ...e }));
}
