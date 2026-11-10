import { COMMAND_NAMES } from './command-names.ts';
import { matchInvitation,calendarConflicts } from '../pipeline/src/calendar.ts';
import { actionId } from '../pipeline/src/core/ids.ts';
import { redactMail,restore,redact } from '../pipeline/src/core/redaction.ts';
import { entry,locked,notice } from './actions.ts';
import { readState,sourceMail,unexpired } from './state.ts';
export async function titleFor(action:any,state:any,mail:any) {
 const row=state.journal.filter((e:any)=>e.type==='email_processed'&&e.triage==='job'&&e.record_id===action.record_id&&!e.duplicate_of&&Date.parse(e.ts)<=Date.parse(action.ts)).at(-1);
 if(!row)throw new Error('Missing calendar source');
 return restore(action.title,row.email_id,redactMail(await sourceMail(mail,state.journal,row.email_id)));
}
export async function propose(options:any,input:any) {
 const {config,time,store,calendar,telegram}=options;
 return locked(config,time,async()=>{
  if(!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(input.start)||!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(input.end)||!Number.isFinite(Date.parse(input.start))||!Number.isFinite(Date.parse(input.end))||Date.parse(input.end)<=Date.parse(input.start)||Date.parse(input.start)<=time.now().getTime())throw new Error('Invalid future event range');
  const s=await readState(store,time.now()),record=s.records.get(input.record_id);
  if(!record)throw new Error('Unknown record');
  if(redact('0000000000000000',input.title).text!==input.title)throw new Error('Use redacted source tokens');
  const start=new Date(input.start).toISOString(),end=new Date(input.end).toISOString();
  const snapshot=await calendar.list(new Date(Date.parse(start)-300000).toISOString(),new Date(Date.parse(end)+300000).toISOString());
  if(matchInvitation(start,record.company,snapshot))throw new Error('Matching invitation exists');
  const a=entry(time,'calendar_proposed',{action_id:actionId('g'),record_id:record.id,title:input.title,start,end,conflicts:calendarConflicts(start,end,snapshot).map(e=>redact('0000000000000000',e.title).text),expires_at:new Date(time.now().getTime()+Math.min(24,config.thresholds.expiryHours)*3600000).toISOString()});
  const title=await titleFor(a,s,options.mail);
  for(const previous of s.pending.filter(e=>e.type==='calendar_proposed'&&e.record_id===record.id))await store.append('actions-gw',entry(time,'calendar_rejected',{action_id:previous.action_id}));
  await store.append('actions-gw',a);
  await notice(telegram,`${title}\n${a.start} to ${a.end}\nRecord: ${record.id}\nConflicts: ${a.conflicts.join(', ')||'none'}\n/${COMMAND_NAMES.approve} ${a.action_id}\n/${COMMAND_NAMES.reject} ${a.action_id}`,a.action_id);
  return {action_id:a.action_id,conflicts:a.conflicts,expires_at:a.expires_at};
 });
}
export async function approveCalendar(options:any,a:any,s:any) {
 const {calendar,time,store}=options,record=s.records.get(a.record_id);
 if(!record||Date.parse(a.start)<=time.now().getTime())throw new Error('Calendar proposal stale');
 const snapshot=await calendar.list(new Date(Date.parse(a.start)-300000).toISOString(),new Date(Date.parse(a.end)+300000).toISOString());
 if(matchInvitation(a.start,record.company,snapshot)||calendarConflicts(a.start,a.end,snapshot).length)throw new Error('Calendar changed or conflicts');
 const title=await titleFor(a,s,options.mail);
 if(!unexpired(a,time.now()))throw new Error('Approval expired during calendar read');
 await store.append('actions-gw',entry(time,'calendar_approved',{action_id:a.action_id}));
 let id:string;
 try{id=await options.writes.create({title,start:a.start,end:a.end,description:`Application ${record.id}`});}
 catch{return `Outcome uncertain for ${a.action_id}; action consumed. Check the calendar before creating a replacement.`;}
 await store.append('actions-gw',entry(time,'calendar_created',{action_id:a.action_id,calendar_event_id:id}));
 return `Created ${a.action_id}.`;
}
