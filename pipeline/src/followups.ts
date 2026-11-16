import { COMMAND_NAMES } from '../../plugin/command-names.ts';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { localDate } from './core/clock.ts';
import { actionId } from './core/ids.ts';
import { senderAddress,type Mail } from './core/linking.ts';
import { redactMail,redact,restore,assertNoTokens } from './core/redaction.ts';
import type { JobRecord } from './core/reducer.ts';
import { effectiveEmails,followupsDue,preferences } from './views.ts';
import { activeDrafts } from '../../plugin/state.ts';
import { draftHash,allowRecipient } from '../../plugin/actions.ts';
import { writeJob,writingSchemas } from './writing.ts';
import { ModelError } from '../../router/clients.ts';
import type { Router } from '../../router/router.ts';
import { SourceError } from './adapters/sources.ts';
import { TelegramSendError,type TelegramSink } from './adapters/telegram.ts';

export async function followupDrafts(options:{config:any;journal:any[];actions:any[];records:Map<string,JobRecord>;metadata:Map<string,Omit<Mail,'body'>>;now:Date;seeding:boolean;router:Router;telegram:TelegramSink;getMail:(id:string)=>Promise<Mail|null>;append:(stream:'journal'|'actions-poll',row:any)=>Promise<void>;runId:string}) {
  if(options.seeding)return [];
  const flags=new Set<string>(),{config,journal,actions,now}=options;
  const marker=(type:string,fields:any)=>({v:1,ts:now.toISOString(),run_id:options.runId,type,...fields});
  async function notify(a:any) {
    const key=`followup:${a.action_id}:notice:0`;
    if(journal.some(row=>row.type==='alert_sent'&&row.key===key))return;
    const mail=await options.getMail(a.source_email_id);
    if(!mail)throw new SourceError('unavailable');
    const source=redactMail(mail);
    if(draftHash(a,source)!==a.hash){flags.add('followup_source_changed');return;}
    const to=restore(a.to,a.source_email_id,source);
    try{allowRecipient(to,config);}catch{flags.add('followup_recipient_blocked');return;}
    const text=`Follow-up draft\nTo: ${to}\nSubject: ${a.subject}\n\n${a.draft_text}\n\nExpires: ${a.expires_at}\n/${COMMAND_NAMES.approve} ${a.action_id}\n/${COMMAND_NAMES.reject} ${a.action_id}`;
    let id='';for(let i=0;i<text.length;i+=4000)id=await options.telegram.send(text.slice(i,i+4000),key+':'+i);
    const record=[...options.records.values()].find(r=>r.message_ids.includes(a.source_email_id));
    await options.append('journal',marker('alert_sent',{key,kind:'followup_draft',record_id:record?.id ?? null,threshold:null,suppressed:false,superseded:false,telegram_message_id:id}));
  }
  for(const action of activeDrafts(actions,journal,now).filter(a=>a.action_id.startsWith('p'))) {
    try{await notify(action);}catch(error){if(!(error instanceof SourceError||error instanceof TelegramSendError))throw error;flags.add('followup_notice_pending');}
  }
  const used=actions.filter(a=>a.type==='draft_created'&&a.action_id.startsWith('p')&&localDate(a.ts)===localDate(now)).length;
  const remaining=Math.max(0,Math.min(3,config.thresholds.dailyFollowups)-used);
  if(!remaining)return [...flags];
  const prefs=preferences(await readFile(join(config.paths.workspaceDir,'USER.md'),'utf8'),journal);
  const emails=effectiveEmails(journal),pending=activeDrafts(actions,journal,now);let attempts=0;
  for(const record of followupsDue(options.records.values(),now,config.thresholds.followupDays)) {
    if(record.needs_review||record.provisional||pending.some(a=>record.message_ids.includes(a.source_email_id)))continue;
    const sourceRow=emails.filter(e=>e.record_id===record.id&&e.triage==='job'&&!e.duplicate_of&&options.metadata.has(e.email_id)).sort((a,b)=>Date.parse(options.metadata.get(a.email_id)!.receivedAt)-Date.parse(options.metadata.get(b.email_id)!.receivedAt)).at(-1);
    if(!sourceRow||actions.some(a=>a.type==='draft_created'&&a.action_id.startsWith('p')&&a.source_email_id===sourceRow.email_id))continue;
    const to=senderAddress(options.metadata.get(sourceRow.email_id)!.from);
    try{allowRecipient(to,config);}catch{flags.add('followup_recipient_blocked');continue;}
    if(attempts>=remaining)break;
    attempts++;
    try {
      const mail=await options.getMail(sourceRow.email_id);if(!mail)throw new SourceError('unavailable');
      const source=redactMail(mail);
      const result=(await writeJob(options.router,'followup_draft',sourceRow.email_id,{company:record.company,role:record.role,applied_date:record.applied_date,last_inbound_at:record.last_inbound_at,tone:prefs.tone},writingSchemas.followup,'Write a short factual application follow-up subject and body in the requested tone. Ask for a status update. Do not invent interactions or outcomes. Do not include signatures, contact details, URLs, amounts or redaction tokens; code adds the owner sign-off.')).value;
      const body=result.body.trimEnd()+(result.body.trimEnd().endsWith(prefs.signoff)?'':'\n\n'+prefs.signoff);
      try{assertNoTokens(result.subject);assertNoTokens(body);}catch{throw new ModelError('invalid_json',{reason:'unsafe_tokens'});}
      if(redact(sourceRow.email_id,result.subject).text!==result.subject||redact(sourceRow.email_id,body).text!==body)throw new ModelError('invalid_json',{reason:'redaction_changed'});
      const address=[...source.tokens].find(([,value])=>value.toLowerCase()===to.toLowerCase())?.[0] ?? to;
      const a=marker('draft_created',{action_id:actionId('p'),source_email_id:sourceRow.email_id,to:address,subject:result.subject,draft_text:body,expires_at:new Date(now.getTime()+Math.min(24,config.thresholds.expiryHours)*3600000).toISOString()});
      a.hash=draftHash(a,source);await options.append('actions-poll',a);await notify(a);
    }catch(error){
      if(!(error instanceof ModelError||error instanceof SourceError||error instanceof TelegramSendError))throw error;
      flags.add(error instanceof TelegramSendError?'followup_notice_pending':'followup_pending');
      if(error instanceof ModelError&&error.outcome==='429')break;
    }
  }
  return [...flags];
}
