import { reduceRecords } from '../../pipeline/src/core/reducer.ts';

export function emailTrace(eventId:string,deliveries:any[],rows:any[],now=Date.now()) {
  const delivery=deliveries.find(row=>row.type==='delivery'&&row.event_id===eventId&&row.email_id);
  const source=delivery&&rows.find(row=>row.type==='mail_seen'&&row.email_id===delivery.email_id);
  const processed=delivery&&rows.filter(row=>row.type==='email_processed'&&row.email_id===delivery.email_id).at(-1);
  const record=processed?.record_id?reduceRecords(rows).get(processed.record_id):null;
  const routes=processed?rows.filter(row=>row.type==='routing'&&row.email_id===processed.email_id&&row.run_id===processed.run_id):[];
  const event=processed?.event_start?rows.find(row=>row.type==='event_recorded'&&row.record_id===processed.record_id&&Math.abs(Date.parse(row.event_start)-Date.parse(processed.event_start))<=300000):null;
  const alerts=processed?rows.filter(row=>row.type==='alert_sent'&&!row.suppressed&&!row.superseded&&row.telegram_message_id&&row.record_id===processed.record_id&&(row.key.split(':').includes(processed.email_id)||(event&&row.kind==='interview'&&row.key.includes(`:${event.calendar_event_id}:${event.event_start}:`)))):[];
  const latest=rows.filter(row=>row.type==='poll_summary').at(-1);
  const stage=(name:string,receipts:any[])=>({name,status:receipts.length?'observed':'missing',receipts});
  return {event_id:eventId,email_id:delivery?.email_id ?? null,record_id:processed?.record_id ?? null,
    observed_at:latest?.ts ?? null,observation_age_ms:latest?Math.max(0,now-Date.parse(latest.ts)):null,
    stages:[
      stage('Gmail receipt',delivery?.gmail_message_id?[{at:delivery.delivered_at,gmail_id:delivery.gmail_message_id,source_matches:source?.gmail_id===delivery.gmail_message_id}]:[]),
      stage('Email processing',processed?[{at:processed.ts,run_id:processed.run_id,label:processed.label,triage:processed.triage,triage_route:processed.triage_route,duplicate_of:processed.duplicate_of}]:[]),
      stage('Model routing',routes.map(row=>({at:row.ts,task:row.task,route:row.route,model:row.model,outcome:row.outcome}))),
      stage('Job record',record?[{id:record.id,company:record.company,role:record.role,status:record.status,stage:record.stage}]:[]),
      stage('Linked calendar',event?[{at:event.ts,id:event.calendar_event_id,start:event.event_start,end:event.event_end,source:event.source}]:[]),
      stage('Telegram alert',alerts.map(row=>({at:row.ts,id:row.telegram_message_id,kind:row.kind,key:row.key}))),
    ],limits:'Saved observations only. Missing receipts are not inferred from labels, company names or animations. Routing includes only this source and processing run; rule-based triage may make no model call.'};
}
