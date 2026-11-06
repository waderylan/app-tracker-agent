import { COMMAND_NAMES } from '../../plugin/command-names.ts';
import { actionId } from './core/ids.ts';
import { normalizeCompany,type Mail } from './core/linking.ts';
import { effectiveEmails,type JobRecord } from './core/reducer.ts';
import type { CalendarEvent,CalendarSource } from './adapters/sources.ts';
import type { TelegramSink } from './adapters/telegram.ts';

function companyIn(text:string,company:string):boolean {
  const key=normalizeCompany(company);if(!key||key==='unknown')return false;
  const words=text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  for(let start=0;start<words.length;start++) {
    let joined='';for(let end=start;end<words.length&&joined.length<=key.length;end++){joined+=words[end];if(joined===key)return true;}
  }
  return false;
}
export function matchInvitation(start:string,company:string,events:CalendarEvent[]):CalendarEvent|null {
  return events.filter(event=>!event.allDay && Math.abs(Date.parse(event.start)-Date.parse(start))<=300000 && companyIn(`${event.title} ${event.description}`,company)).sort((a,b)=>Math.abs(Date.parse(a.start)-Date.parse(start))-Math.abs(Date.parse(b.start)-Date.parse(start))||a.id.localeCompare(b.id))[0] ?? null;
}
export function calendarConflicts(start:string,end:string,events:CalendarEvent[]):CalendarEvent[] {
  return events.filter(event=>!event.transparent && Date.parse(event.start)<Date.parse(end)&&Date.parse(event.end)>Date.parse(start));
}
export function pendingCalendarProposals(actions:any[],journal:any[],now:Date):any[] {
  const current=new Map(effectiveEmails(journal).map(row=>[row.email_id,row]));
  const obsolete=journal.filter(row=>{
    if(row.type!=='email_processed'||!row.provisional||!row.event_start)return false;
    const latest=current.get(row.email_id);
    return !latest||!['invite','scheduling_update'].includes(latest.label)||!latest.event_start||Math.abs(Date.parse(latest.event_start)-Date.parse(row.event_start))>300000;
  });
  const invalidated=(action:any)=>action.action_id.startsWith('p')&&obsolete.some(row=>row.record_id===action.record_id&&Math.abs(Date.parse(row.event_start)-Date.parse(action.start))<=300000);
  const latest=new Map<string,any>();
  for(const action of actions.filter(row=>row.type==='calendar_proposed').sort((a,b)=>Date.parse(a.ts)-Date.parse(b.ts)))latest.set(action.record_id,action);
  return [...latest.values()].filter(action=>!invalidated(action)&&Date.parse(action.expires_at)>now.getTime() && !actions.some(row=>row.action_id===action.action_id&&['calendar_rejected','calendar_created'].includes(row.type)) && !journal.some(row=>row.type==='alert_sent'&&row.kind==='calendar_cancel'&&row.record_id===action.record_id&&Date.parse(row.ts)>=Date.parse(action.ts)));
}
export function currentRecordEvents(records:Map<string,JobRecord>,snapshot:CalendarEvent[]):Map<string,JobRecord> {
  const current=new Map(snapshot.map(event=>[event.id,event]));
  for(const record of records.values()) {
    const ids=new Set(record.events.map(event=>event.calendar_event_id));
    record.events=[...ids].filter(id=>current.has(id)).map(id=>{
      const source=record.events.find(event=>event.calendar_event_id===id)!,event=current.get(id)!;
      return {...source,event_start:event.start,event_end:event.end};
    });
  }
  return records;
}
export async function reconcileCalendar(options:{source:CalendarSource;telegram:TelegramSink;records:Map<string,JobRecord>;journal:any[];actions:any[];clock:{now():Date};runId:string;expiryHours:number;seeding:boolean;getMail:(id:string)=>Promise<Mail|null>;append:(stream:'journal'|'actions-poll',row:any)=>Promise<void>}):Promise<{snapshot:CalendarEvent[];flags:string[]}> {
  const {journal,actions,records}=options,now=options.clock.now(),flags:string[]=[];
  const emails=effectiveEmails(journal).filter(row=>row.triage==='job'&&!row.duplicate_of&&row.record_id&&['invite','scheduling_update'].includes(row.label));
  const starts=emails.map(row=>Date.parse(row.event_start)).filter(Number.isFinite),ends=emails.map(row=>Date.parse(row.event_end)).filter(Number.isFinite);
  const from=new Date(Math.min(now.getTime()-86400000,...starts)-300000).toISOString(),until=new Date(Math.max(now.getTime()+30*86400000,...ends,...starts)+300000).toISOString();
  const snapshot=await options.source.list(from,until);
  const entry=(type:string,fields:any)=>({v:1,ts:options.clock.now().toISOString(),run_id:options.runId,type,...fields});
  const appendOnce=async(row:any)=>{
    const same=journal.some(existing=>existing.type===row.type && (row.type==='event_recorded'?existing.record_id===row.record_id&&existing.calendar_event_id===row.calendar_event_id&&existing.event_start===row.event_start:existing.key===row.key));
    if(!same)await options.append('journal',row);
  };
  async function notice(key:string,kind:string,recordId:string,text:string) {
    if(options.seeding||journal.some(row=>row.type==='alert_sent'&&row.key===key))return;
    const id=await options.telegram.send(text.slice(0,4096),key);
    await appendOnce(entry('alert_sent',{key,kind,record_id:recordId,threshold:null,suppressed:false,superseded:false,telegram_message_id:id}));
  }
  for(const result of actions.filter(row=>row.type==='calendar_created')) {
    const proposal=actions.find(row=>row.type==='calendar_proposed'&&row.action_id===result.action_id);
    const event=snapshot.find(event=>event.id===result.calendar_event_id);
    if(proposal&&event)await appendOnce(entry('event_recorded',{record_id:proposal.record_id,event_start:event.start,event_end:event.end,source:'proposal',calendar_event_id:event.id}));
  }
  const latest=new Map<string,any>();for(const row of emails)latest.set(row.record_id,row);
  for(const row of latest.values()) {
    const record=records.get(row.record_id);if(!record)continue;
    if(row.label==='scheduling_update'&&!row.event_start) {
      const mail=await options.getMail(row.email_id);
      if(mail&&/\b(?:cancelled|canceled|cancellation|cancel)\b/i.test(`${mail.subject}\n${mail.body}`))await notice(`calendar_cancel:${record.id}:${row.email_id}`,'calendar_cancel',record.id,`Interview cancellation: ${record.company}, ${record.role} (${record.id}).`);
      continue;
    }
    if(!row.event_start)continue;
    const historical=record.events.find(event=>Math.abs(Date.parse(event.event_start)-Date.parse(row.event_start))<=300000);
    const retained=historical?snapshot.find(event=>event.id===historical.calendar_event_id):null;
    const match=matchInvitation(row.event_start,record.company,snapshot) ?? retained;
    if(match) {await appendOnce(entry('event_recorded',{record_id:record.id,event_start:match.start,event_end:match.end,source:'calendar',calendar_event_id:match.id}));continue;}
    if(historical)continue;
    if(options.seeding||Date.parse(row.event_start)<=now.getTime()||record.status!=='Interviewing')continue;
    if(!row.event_end){flags.push('calendar_missing_end');continue;}
    const conflicts=calendarConflicts(row.event_start,row.event_end,snapshot).map(event=>event.title);
    let proposal=actions.find(action=>action.type==='calendar_proposed'&&action.record_id===record.id&&action.start===row.event_start&&action.end===row.event_end);
    if(!proposal) {
      proposal=entry('calendar_proposed',{action_id:actionId('p'),record_id:record.id,title:`Interview: ${record.company} (${record.role})`,start:row.event_start,end:row.event_end,conflicts,expires_at:new Date(now.getTime()+options.expiryHours*3600000).toISOString()});
      await options.append('actions-poll',proposal);
    }
    if(pendingCalendarProposals(actions,journal,now).some(active=>active.action_id===proposal.action_id))await notice(`calendar_proposal:${proposal.action_id}`,'calendar_proposal',record.id,`${proposal.title}\n${proposal.start} to ${proposal.end}\nRecord: ${record.id}\nConflicts: ${conflicts.length?conflicts.join(', '):'none'}\n/${COMMAND_NAMES.approve} ${proposal.action_id}\n/${COMMAND_NAMES.reject} ${proposal.action_id}`);
  }
  return {snapshot,flags};
}
