import { localDate } from './core/clock.ts';
import { statuses,stages } from './core/enums.ts';
import { learnedPreferences,validPreference } from './core/kb.ts';
import type { JobRecord } from './core/reducer.ts';
import { zonedMidnight,type CalendarEvent } from './adapters/sources.ts';
import { freeBlocks } from './adapters/schedule.ts';

export function dayRange(value:Date|string,offset=0) {
  const day=new Date(Date.parse(localDate(value)+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
  const next=new Date(Date.parse(day+'T12:00:00Z')+86400000).toISOString().slice(0,10);
  return {date:day,since:zonedMidnight(day),until:zonedMidnight(next)};
}
export { effectiveEmails } from './core/reducer.ts';
export function openDeadlines(record:JobRecord) {
  if(!['Applied','Interviewing','Offer'].includes(record.status!))return [];
  return Object.entries(record.deadlines).filter(([kind])=>kind==='oa_expiry'?record.stage==='oa':kind==='take_home_due'?record.stage==='take_home':kind==='offer_decision'?record.status==='Offer':true);
}
export function preferences(user:string,journal:any[]) {
  const values:any={tone:'concise',signoff:'Best, William',briefing_detail:'standard',role_focus:[]};
  const seed=user.split(/^## Learned[ \t]*$/m)[0];
  for(const line of seed.split(/\r?\n/)) {
    const match=line.match(/^- (role_focus|tone|signoff|briefing_detail):\s*(.*)$/);
    if(!match)continue;
    const value=match[1]==='role_focus'?match[2].split(',').map(v=>v.trim()):match[2].trim();
    if(validPreference(match[1],value))values[match[1]]=value;
  }
  for(const row of learnedPreferences(journal).values()) {
    if(!validPreference(row.key,row.value))continue;
    if(row.key==='role_focus')values.role_focus=[...new Set([...values.role_focus,...(Array.isArray(row.value)?row.value:[row.value])])];
    else values[row.key]=row.value;
  }
  return values as {tone:string;signoff:string;briefing_detail:string;role_focus:string[]};
}
export function roleFamily(role:string) {
  if(/forward.deploy|solutions|deployment.engineer/i.test(role))return 'forward_deployed';
  if(/research|scientist|machine.learning|\bml\b/i.test(role))return 'ml_research';
  if(/member.of.technical.staff|\bmts\b/i.test(role))return 'mts';
  if(/\bai\b|applied|agent/i.test(role))return 'applied_ai';
  return /software|\bswe\b/i.test(role)?'swe_new_grad':'other';
}
export function followupsDue(records:Iterable<JobRecord>,now:Date,days:number) {
  return [...records].filter(r=>r.origin==='applied'&&['Applied','Interviewing'].includes(r.status!)&&r.last_inbound_at&&now.getTime()-Date.parse(r.last_inbound_at)>=days*86400000)
    .sort((a,b)=>Date.parse(a.last_inbound_at!)-Date.parse(b.last_inbound_at!)||a.id.localeCompare(b.id));
}
export function jobStats(records:JobRecord[],now:Date,bounds?:{since:string;until:string}|null) {
  const chosen=records.filter(r=>!bounds||r.status_history.some(h=>Date.parse(h.ts)>=Date.parse(bounds.since)&&Date.parse(h.ts)<=Date.parse(bounds.until)));
  const responded=chosen.filter(r=>r.status_history.some(h=>['Interviewing','Offer','Rejected'].includes(h.to)));
  return {scope:{since:bounds?.since ?? null,until:bounds?.until ?? now.toISOString(),timezone:bounds?'America/Los_Angeles (date-only bounds); explicit timestamps retain their offset':'all time',cohort:bounds?'records with status changes in range':'all tracked records',funnel:'distinct records per stage; stages overlap',stage_duration:'records counts visits, not unique applications'},unclassified:chosen.filter(r=>!statuses.includes(r.status as any)).length,applications:chosen.length,active:chosen.filter(r=>['Applied','Interviewing','Offer'].includes(r.status!)).length,ghosted:chosen.filter(r=>r.status==='Ghosted').length,response_rate:chosen.length?responded.length/chosen.length:0,
    counts:Object.fromEntries(statuses.map(status=>[status,chosen.filter(r=>r.status===status).length])),funnel:Object.fromEntries(stages.map(stage=>[stage,chosen.filter(r=>r.stage_history.some(h=>h.stage===stage)).length])),
    time_in_stage:Object.fromEntries(stages.map(stage=>{const hours=chosen.flatMap(r=>r.stage_history.flatMap((h,i,a)=>h.stage===stage?[Math.max(0,(Date.parse(a[i+1]?.ts ?? now.toISOString())-Date.parse(h.ts))/3600000)]:[]));return [stage,{records:hours.length,avg_hours:hours.length?Math.round(hours.reduce((x,y)=>x+y,0)/hours.length*10)/10:0}];}))};
}
export function scheduleView(events:CalendarEvent[],since:string,until:string,targets:{at:string;description:string}[]=[]) {
  const snapshot=events.filter(e=>Date.parse(e.start)<Date.parse(until)&&Date.parse(e.end)>Date.parse(since)).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
  const conflicts=new Set<string>();
  for(let i=0;i<snapshot.length;i++)for(let j=i+1;j<snapshot.length&&Date.parse(snapshot[j].start)<Date.parse(snapshot[i].end);j++) {
    if(!snapshot[i].transparent&&!snapshot[j].transparent){conflicts.add(snapshot[i].id);conflicts.add(snapshot[j].id);}
  }
  const free=freeBlocks(snapshot,since,until),largest=[...free].sort((a,b)=>(Date.parse(b.end)-Date.parse(b.start))-(Date.parse(a.end)-Date.parse(a.start))||Date.parse(a.start)-Date.parse(b.start))[0] ?? null;
  const target=targets.filter(t=>Date.parse(t.at)>Date.parse(since)).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))[0] ?? null;
  const prep=target?free.map(block=>({...block,end:new Date(Math.min(Date.parse(block.end),Date.parse(target.at))).toISOString()})).filter(block=>Date.parse(block.end)-Date.parse(block.start)>=3600000).sort((a,b)=>(Date.parse(b.end)-Date.parse(b.start))-(Date.parse(a.end)-Date.parse(a.start)))[0] ?? null:null;
  return {events:snapshot,conflict_ids:[...conflicts],free_blocks:free,largest_free_block:largest,prep_window:prep,prep_target:target};
}
