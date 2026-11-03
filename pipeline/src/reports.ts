import { randomUUID } from 'node:crypto';
import { mkdir,readFile,writeFile,rename } from 'node:fs/promises';
import { join } from 'node:path';
import { clock,localDate } from './core/clock.ts';
import { jsonl } from './core/jsonl.ts';
import { acquirePollLock } from './core/lock.ts';
import { restore } from './core/redaction.ts';
import { labels } from './core/enums.ts';
import { currentRecordEvents } from './calendar.ts';
import { readState } from '../../plugin/state.ts';
import { createRouter } from '../../router/router.ts';
import { ModelError,type ModelClient } from '../../router/clients.ts';
import { SourceError,type MailSource,type CalendarSource } from './adapters/sources.ts';
import type { TelegramSink } from './adapters/telegram.ts';
import { dayRange,effectiveEmails,preferences,roleFamily,followupsDue,scheduleView,jobStats } from './views.ts';
import { pendingWork } from './alerts.ts';
import { writeJob,writingSchemas } from './writing.ts';

export type ReportOptions={config:any;mail:MailSource;calendar:CalendarSource;telegram:TelegramSink;clients:{gemma:ModelClient;nim:ModelClient;jev?:ModelClient};weather:{forecast(days:number):Promise<any>};clock?:{now():Date};store?:ReturnType<typeof jsonl>;seeding?:boolean};
const localTime=(at:string)=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',month:'short',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'}).format(new Date(at));
const section=(title:string,lines:string[])=>title+'\n'+(lines.length?lines.map(line=>'- '+line).join('\n'):'- None.');
function chunks(text:string) {
  const result:string[]=[];let remaining=text;
  while(remaining.length>3900) {let cut=remaining.lastIndexOf('\n',3900);if(cut<1)cut=3900;result.push(remaining.slice(0,cut));remaining=remaining.slice(cut).replace(/^\n/,'');}
  if(remaining)result.push(remaining);return result;
}
async function loadReportState(options:ReportOptions,store:ReturnType<typeof jsonl>,now:Date) {
  let state,mailAvailable=true;
  try {state=await readState(store,now,options.mail);}
  catch(error){if(!(error instanceof SourceError))throw error;state=await readState(store,now);mailAvailable=false;}
  const range=dayRange(now),until=dayRange(now,8).since;
  let events:any[]=[],calendarAvailable=true;
  try {events=await options.calendar.list(range.since,until);}
  catch(error){if(!(error instanceof SourceError))throw error;calendarAvailable=false;}
  if(calendarAvailable)currentRecordEvents(state.records,events);
  const user=await readFile(join(options.config.paths.workspaceDir,'USER.md'),'utf8');
  return {...state,mailAvailable,calendarAvailable,events,preferences:preferences(user,state.journal)};
}
async function narrative(router:ReturnType<typeof createRouter>,emails:any[],records:Map<string,any>,deadlines:any[]) {
  const jobs=emails.filter(e=>['offer','rejection','invite'].includes(e.label)&&records.has(e.record_id)).map(e=>({label:e.label,company:records.get(e.record_id).company,role:records.get(e.record_id).role,stage:e.stage,provisional:e.provisional}));
  if(!jobs.length&&!deadlines.length)return 'No new offers, rejections or interview invitations.';
  const fallback=jobs.map(j=>`${j.provisional?'Provisional ':''}${j.label}: ${j.company}, ${j.role}.`).slice(0,2);
  if(deadlines[0])fallback.push(`Nearest deadline: ${deadlines[0].company}, ${localTime(deadlines[0].at)}.`);
  try {
    const id=emails.find(e=>e.triage==='job')?.email_id ?? deadlines[0]?.email_id;
    const result=await writeJob(router,'brief_job',id,{jobs,urgent_deadline:deadlines[0] ?? null},writingSchemas.narrative,'Write a factual job update in at most three sentences. Do not add facts or instructions. Preserve provisional warnings.',value=>{if(value.text.split(/(?<=[.!?])\s+/).filter(Boolean).length>3)throw new ModelError('invalid_json');});
    return restore(result.value.text,id,result.source);
  } catch(error){if(!(error instanceof ModelError)&&!(error instanceof Error&&/Unresolved redaction token/.test(error.message)))throw error;return fallback.join(' ');}
}
async function briefingText(options:ReportOptions,store:ReturnType<typeof jsonl>,router:ReturnType<typeof createRouter>,now:Date) {
  const state=await loadReportState(options,store,now),today=dayRange(now),records=[...state.records.values()];
  const recaps=(await store.readAll(['recap'])).filter(row=>Date.parse(row.ts)<=now.getTime());
  const since=recaps.at(-1)?.ts ?? new Date(now.getTime()-86400000).toISOString();
  const incoming=effectiveEmails(state.journal).filter(row=>Date.parse(row.ts)>=Date.parse(since)&&Date.parse(row.ts)<=now.getTime());
  const jobs=incoming.filter(row=>row.triage==='job'&&!row.duplicate_of);
  const deadlines=records.flatMap(r=>Object.entries(r.deadlines).map(([kind,d]:[string,any])=>({...d,kind,company:r.company,role:r.role,record_id:r.id}))).filter(d=>Date.parse(d.at)>now.getTime()&&Date.parse(d.at)<=now.getTime()+7*86400000).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
  const targets=[...deadlines.map(d=>({at:d.at,description:`${d.company} ${d.kind}`})),...records.flatMap(r=>r.events.map(e=>({at:e.event_start,description:`${r.company} ${r.stage}`})))];
  const schedule=scheduleView(state.events,today.since,today.until,targets),linked=new Set(records.flatMap(r=>r.events.map(e=>e.calendar_event_id)));
  let weather='Weather unavailable.';
  try {const row=(await options.weather.forecast(1)).forecast[0];weather=`Los Angeles: ${row.low}–${row.high} °C; ${row.precipitation_chance}% precipitation; ${row.condition}. Source: Open-Meteo.`;}catch{}
  const cap=state.preferences.briefing_detail==='short'?3:5;
  const followups=state.mailAvailable?followupsDue(records,now,options.config.thresholds.followupDays).slice(0,cap).map(r=>`${r.company}, ${r.role} (${r.id}); last inbound ${localTime(r.last_inbound_at!)}.`):['Mail source unavailable; follow-up timing unavailable.'];
  const outreach=jobs.filter(e=>e.label==='outreach'&&state.records.has(e.record_id)).map(e=>({row:e,record:state.records.get(e.record_id)!,match:state.preferences.role_focus.includes(roleFamily(state.records.get(e.record_id)!.role))})).sort((a,b)=>Number(b.match)-Number(a.match)||a.record.company.localeCompare(b.record.company));
  const gap=schedule.largest_free_block?`${localTime(schedule.largest_free_block.start)} to ${localTime(schedule.largest_free_block.end)}.`:'No free weekday block of at least 60 minutes.';
  const prep=schedule.prep_target?(schedule.prep_window?`Prep for ${schedule.prep_target.description}: ${localTime(schedule.prep_window.start)} to ${localTime(schedule.prep_window.end)}.`:`No available prep block before ${schedule.prep_target.description}.`):'No upcoming deadline or interview needs a prep window.';
  return [`Morning briefing — ${today.date}`,
    section('1. Weather',[weather]),
    section("2. Today's schedule",state.calendarAvailable?schedule.events.map(e=>`${localTime(e.start)} ${e.title}${linked.has(e.id)?' [interview/assessment]':''}${schedule.conflict_ids.includes(e.id)?' [overlap]':''}`):['Calendar unavailable.']),
    section('3. Free time',state.calendarAvailable?[gap,prep]:['Calendar unavailable.']),
    section('4. Deadlines in the next 7 days',deadlines.map(d=>`${d.company}, ${d.role}: ${d.kind}, ${localTime(d.at)}.`)),
    section('5. Job update',[await narrative(router,jobs,state.records,deadlines)]),
    section('6. Follow-ups due',followups),
    section('7. Inbound outreach',outreach.slice(0,cap).map(o=>`${o.match?'[match] ':'[no match] '}${o.record.company}, ${o.record.role}.`)),
    section('8. Other mail',incoming.filter(e=>e.triage==='not_job').slice(-cap).map(e=>e.summary)),
    section('9. Pending approvals',state.pending.map(a=>`${a.type==='draft_created'?'Draft':'Calendar proposal'}: /approve ${a.action_id}; expires ${localTime(a.expires_at)}.`)),
    section('10. New job emails',jobs.slice(-8).map(e=>`${e.label}: ${state.records.get(e.record_id)?.company ?? 'Unlinked'}, ${state.records.get(e.record_id)?.role ?? 'review message'}${e.provisional?' [provisional]':''}.`)),
  ].join('\n\n');
}
export async function report(kind:'briefing'|'recap',options:ReportOptions) {
  const time=options.clock ?? clock(options.config.paths.clockFile ?? undefined),now=time.now(),date=localDate(now),runId=randomUUID();
  if(options.seeding)return {skipped:true,reason:'seeding'};
  const lock=await acquirePollLock(options.config.paths.stateDir,now,options.config.thresholds.lockMinutes);
  if(!lock)return {skipped:true,reason:'busy'};
  try {
    const store=options.store ?? jsonl(options.config.paths.bucketDir);
    if((await store.readAll([kind])).some(row=>row.date===date))return {skipped:true,reason:'already_sent'};
    const receiptDir=join(options.config.paths.stateDir,'report-delivery'),file=join(receiptDir,`${kind}-${date}.json`);
    let receipt:any;
    try {receipt=JSON.parse(await readFile(file,'utf8'));}
    catch(error:any){if(error.code!=='ENOENT')throw error;}
    const save=async()=>{await mkdir(receiptDir,{recursive:true});const temporary=file+'.tmp';await writeFile(temporary,JSON.stringify(receipt),{mode:0o600});await rename(temporary,file);};
    if(!receipt) {
      const router=createRouter({clients:options.clients,clock:time,runId,flagFile:options.config.paths.flagFile,append:row=>store.append(`routing-${kind}`,row)});
      if(kind!=='briefing')throw Error('Recap assembly is not implemented');
      receipt={date,runId,chunks:chunks(await briefingText(options,store,router,now)),ids:[]};await save();
    }
    if(receipt.date!==date||!Array.isArray(receipt.chunks)||!receipt.chunks.length||!receipt.chunks.every((text:any)=>typeof text==='string'&&text.length>0&&text.length<=3900)||!Array.isArray(receipt.ids)||receipt.ids.length>receipt.chunks.length)throw Error('Invalid report delivery receipt');
    for(let index=receipt.ids.length;index<receipt.chunks.length;index++) {
      receipt.ids.push(await options.telegram.send(receipt.chunks[index],`${kind}:${date}:${index}`));await save();
    }
    await store.append(kind,{v:1,ts:time.now().toISOString(),type:kind+'_sent',date,run_id:receipt.runId,telegram_message_ids:receipt.ids});
    return {skipped:false,date,chunks:receipt.chunks.length};
  } finally {await lock.release();}
}
export const briefing=(options:ReportOptions)=>report('briefing',options);
