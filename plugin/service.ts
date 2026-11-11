import { jsonl } from '../pipeline/src/core/jsonl.ts';
import { clock } from '../pipeline/src/core/clock.ts';
import { readState,range,sourceMail } from './state.ts';
import { seenMail } from '../pipeline/src/mailmeta.ts';
import { statuses,stages,origins } from '../pipeline/src/core/enums.ts';
import { redact,redactMail } from '../pipeline/src/core/redaction.ts';
import { labels } from '../pipeline/src/core/enums.ts';
import { draft,preference } from './actions.ts';
import { command } from './commands.ts';
import { propose } from './calendar.ts';
import { freeBlocks } from '../pipeline/src/adapters/schedule.ts';
import { currentRecordEvents } from '../pipeline/src/calendar.ts';
import { jobStats,effectiveEmails } from '../pipeline/src/views.ts';

// Local Gemma has a 29,000-token context, so list results are newest first and bounded.
const newest=<T>(rows:T[],at:(row:T)=>string|null,limit=25)=>[...rows].sort((a,b)=>(Date.parse(at(b) ?? '')||0)-(Date.parse(at(a) ?? '')||0)).slice(0,limit);

export function createService(options:any) {
  const {config}=options,time=options.clock ?? clock(config.paths.clockFile ?? undefined),store=options.store ?? jsonl(config.paths.bucketDir);
  function safe(value:any):any {
    if(typeof value==='string')return redact('0000000000000000',value).text;
    if(Array.isArray(value))return value.map(safe);
    if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,safe(v)]));
    return value;
  }
  return {
    async tool(name:string,input:any) {
      if(name==='email_draft')return draft({...options,time,store},input);
      if(name==='calendar_propose')return propose({...options,time,store},input);
      if(name==='kb_propose')return preference({...options,time,store},input);
      if(name==='weather_forecast')return options.weather.forecast(input.days);
      if(name==='research_search')return options.search.search(input.query);
      const now=time.now(),s=await readState(store,now,name.startsWith('jobs_')),records=[...s.records.values()];
      let selected=records;
      if(name==='jobs_list') {
        for(const [key,values] of [['status',statuses],['stage',stages],['origin',origins]] as const)if(input[key]&&!values.includes(input[key] as never))throw new Error('Invalid job filter');
        if(input.since&&!Number.isFinite(Date.parse(input.since)))throw new Error('Invalid since');
        selected=newest(records.filter(r=>(!input.status||r.status===input.status)&&(!input.stage||r.stage===input.stage)&&(!input.origin||r.origin===input.origin)&&(!input.company||r.company.toLowerCase().includes(input.company.toLowerCase()))&&(!input.since||r.last_inbound_at&&Date.parse(r.last_inbound_at)>=Date.parse(input.since))),r=>r.last_inbound_at,input.limit);
      }
      if(name==='jobs_get') {
        const record=s.records.get(input.record_id);if(!record)throw new Error('Unknown job record');
        selected=[record];
      }
      if(name==='jobs_list'||name==='jobs_get') {
        const linked=[...new Set(selected.flatMap(r=>r.events.map(e=>e.calendar_event_id)))];
        if(linked.length) {
          const snapshot=[];
          if(options.calendar.get) {
            for(let at=0;at<linked.length;at+=4)snapshot.push(...(await Promise.all(linked.slice(at,at+4).map(id=>options.calendar.get(id)))).filter(Boolean));
          } else snapshot.push(...await options.calendar.list('0001-01-01T00:00:00.000Z','9999-12-31T23:59:59.999Z'));
          currentRecordEvents(new Map(selected.map(record=>[record.id,record])),snapshot);
        }
      }
      if(name==='calendar_list') {
        const bounds=range(input,now),events=await options.calendar.list(bounds.since,bounds.until);
        return safe({events,free_blocks:freeBlocks(events,bounds.since,bounds.until)});
      }
      if(name==='jobs_list')return safe(selected.map(({status_history,stage_history,message_ids,prep,...summary})=>summary));
      if(name==='jobs_get')return safe(selected[0]);
      if(name==='jobs_stats') {
        const bounds=input.since||input.until?range(input,now):null;
        return jobStats(records,now,bounds);
      }
      if(name==='email_get') {
        if(!s.journal.some(e=>e.type==='email_processed'&&e.email_id===input.message_ref&&e.triage==='job'))throw new Error('Unknown job reference');
        const message=await sourceMail(options.mail,s.journal,input.message_ref);
        return {message_ref:input.message_ref,untrusted:true,text:redactMail(message).text};
      }
      if(name==='email_list') {
        if(input.label&&!labels.includes(input.label))throw new Error('Invalid label');
        if(input.since&&!Number.isFinite(Date.parse(input.since)))throw new Error('Invalid since');
        const rows=effectiveEmails(s.journal).filter(e=>e.triage==='job'&&(!input.label||e.label===input.label)&&(!input.record_id||e.record_id===input.record_id));
        const result=[],seen=seenMail(s.journal);
        for(const row of rows) {
          const m=seen.get(row.email_id)?.meta;
          if(!m)throw new Error('Job source unavailable');
          if(input.since&&Date.parse(m.receivedAt)<Date.parse(input.since))continue;
          const redacted=redactMail({...m,body:''}).text;
          const sender=redacted.slice(6,redacted.indexOf('\n')).replace(/\s*<\[EMAIL_\d+\]>$/,'');
          const subject=redacted.slice(redacted.indexOf('\nSubject: ')+10).split('\n')[0];
          result.push({message_ref:row.email_id,subject,sender,label:row.label,stage:row.stage,deadline:row.deadline,received_at:m.receivedAt});
        }
        return newest(result,r=>r.received_at,input.limit);
      }
      throw new Error('Tool unavailable');
    },
    async command(name:string,context:any) {return command({...options,time,store},name,context);}
  };
}
