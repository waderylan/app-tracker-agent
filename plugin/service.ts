import { jsonl } from '../pipeline/src/core/jsonl.ts';
import { clock } from '../pipeline/src/core/clock.ts';
import { readState,range,sourceMail } from './state.ts';
import { statuses,stages,origins } from '../pipeline/src/core/enums.ts';
import { redact,redactMail } from '../pipeline/src/core/redaction.ts';
import { labels } from '../pipeline/src/core/enums.ts';
import { draft,preference } from './actions.ts';
import { command } from './commands.ts';
import { propose } from './calendar.ts';
import { freeBlocks } from '../pipeline/src/adapters/schedule.ts';
import { currentRecordEvents } from '../pipeline/src/calendar.ts';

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
      const now=time.now(),s=await readState(store,now,name.startsWith('jobs_')?options.mail:undefined),records=[...s.records.values()];
      if(name==='jobs_list'||name==='jobs_get') {
        const linked=[...new Set(records.flatMap(r=>r.events.map(e=>e.calendar_event_id)))];
        if(linked.length) {
          const snapshot=[];
          if(options.calendar.get)for(const id of linked) {
            const event=await options.calendar.get(id);
            if(event)snapshot.push(event);
          }
          else snapshot.push(...await options.calendar.list('0001-01-01T00:00:00.000Z','9999-12-31T23:59:59.999Z'));
          currentRecordEvents(s.records,snapshot);
        }
      }
      if(name==='calendar_list') {
        const bounds=range(input,now),events=await options.calendar.list(bounds.since,bounds.until);
        return safe({events,free_blocks:freeBlocks(events,bounds.since,bounds.until)});
      }
      if(name==='jobs_list') {
        for(const [key,values] of [['status',statuses],['stage',stages],['origin',origins]] as const)if(input[key]&&!values.includes(input[key] as never))throw new Error('Invalid job filter');
        if(input.since&&!Number.isFinite(Date.parse(input.since)))throw new Error('Invalid since');
        return safe(records.filter(r=>(!input.status||r.status===input.status)&&(!input.stage||r.stage===input.stage)&&(!input.origin||r.origin===input.origin)&&(!input.company||r.company.toLowerCase().includes(input.company.toLowerCase()))&&(!input.since||r.last_inbound_at&&Date.parse(r.last_inbound_at)>=Date.parse(input.since))));
      }
      if(name==='jobs_get') {const r=s.records.get(input.record_id);if(!r)throw new Error('Unknown job record');return safe(r);}
      if(name==='jobs_stats') {
        const bounds=input.since||input.until?range(input,now):null;
        const chosen=records.filter(r=>!bounds||r.status_history.some(h=>Date.parse(h.ts)>=Date.parse(bounds.since)&&Date.parse(h.ts)<=Date.parse(bounds.until)));
        const responded=chosen.filter(r=>r.status_history.some(h=>['Interviewing','Offer','Rejected'].includes(h.to)));
        const timeInStage=Object.fromEntries(chosen.map(r=>[r.id,r.stage_history.map((h,i,a)=>({stage:h.stage,hours:Math.max(0,(Date.parse(a[i+1]?.ts ?? now.toISOString())-Date.parse(h.ts))/3600000)}))]));
        return {applications:chosen.length,active:chosen.filter(r=>['Applied','Interviewing','Offer'].includes(r.status!)).length,ghosted:chosen.filter(r=>r.status==='Ghosted').length,response_rate:chosen.length?responded.length/chosen.length:0,counts:Object.fromEntries(statuses.map(status=>[status,chosen.filter(r=>r.status===status).length])),funnel:Object.fromEntries(stages.map(stage=>[stage,chosen.filter(r=>r.stage_history.some(h=>h.stage===stage)).length])),time_in_stage:timeInStage};
      }
      if(name==='email_get') {
        if(!s.journal.some(e=>e.type==='email_processed'&&e.email_id===input.message_ref&&e.triage==='job'))throw new Error('Unknown job reference');
        const message=await sourceMail(options.mail,input.message_ref);
        return {message_ref:input.message_ref,untrusted:true,text:redactMail(message).text};
      }
      if(name==='email_list') {
        if(input.label&&!labels.includes(input.label))throw new Error('Invalid label');
        if(input.since&&!Number.isFinite(Date.parse(input.since)))throw new Error('Invalid since');
        const rows=s.journal.filter(e=>e.type==='email_processed'&&e.triage==='job'&&(!input.label||e.label===input.label)&&(!input.record_id||e.record_id===input.record_id));
        const result=[];
        for(const row of rows) {
          const m=await sourceMail(options.mail,row.email_id);
          if(input.since&&Date.parse(m.receivedAt)<Date.parse(input.since))continue;
          const redacted=redactMail(m).text;
          const sender=redacted.slice(6,redacted.indexOf('\n')).replace(/\s*<\[EMAIL_\d+\]>$/,'');
          const subject=redacted.slice(redacted.indexOf('\nSubject: ')+10).split('\n')[0];
          result.push({message_ref:row.email_id,subject,sender,label:row.label,stage:row.stage,deadline:row.deadline,received_at:m.receivedAt});
        }
        return result;
      }
      throw new Error('Tool unavailable');
    },
    async command(name:string,context:any) {return command({...options,time,store},name,context);}
  };
}
