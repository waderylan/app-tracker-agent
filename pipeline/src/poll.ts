import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { validateRuntime } from '../../deploy/config.ts';
import { clock } from './core/clock.ts';
import { jsonl } from './core/jsonl.ts';
import { emailId,recordId } from './core/ids.ts';
import { labels } from './core/enums.ts';
import { reduceRecords,ghostEntries,transitionEntries } from './core/reducer.ts';
import { senderCompany,linkMail,duplicateMail,type Mail,type LinkMessage } from './core/linking.ts';
import { acquirePollLock,recordSkippedRun,skippedRuns } from './core/lock.ts';
import { kbActionEntries,writeLearned } from './core/kb.ts';
import { createTasks,deadlineKind,PendingWork } from './tasks.ts';
import { createRouter } from '../../router/router.ts';
import type { ModelClient } from '../../router/clients.ts';
import { SourceError,type MailSource,type CalendarSource } from './adapters/sources.ts';
import { TelegramSendError,type TelegramSink } from './adapters/telegram.ts';
import { reconcileCalendar,currentRecordEvents,pendingCalendarProposals } from './calendar.ts';
import { deliverAlerts,backlogOld,pendingWork } from './alerts.ts';
import { prepareInterviews,type SearchClient } from './prep.ts';
import { followupDrafts } from './followups.ts';
import { activeDrafts,orderedActions } from '../../plugin/state.ts';
import { recheckProvisional } from './recheck.ts';
import { sourceTimes } from './temporal.ts';
import { seenMail,seenFields,unseenMail } from './mailmeta.ts';

export type PollOptions={config:any;mail:MailSource;calendar:CalendarSource;telegram:TelegramSink;clients:{gemma:ModelClient;nim:ModelClient;jev?:ModelClient};clock?:{now():Date};store?:ReturnType<typeof jsonl>;batchSize?:number;seeding?:boolean;jevQualification?:unknown;fallbackAccuracy?:number;search?:SearchClient;recheckBatchSize?:number};
export async function poll(options:PollOptions):Promise<any> {
  const {config}=options;validateRuntime(config);
  const time=options.clock ?? clock(config.paths.clockFile ?? undefined),now=time.now(),runId=randomUUID();
  const lock=await acquirePollLock(config.paths.stateDir,now,config.thresholds.lockMinutes);
  if(!lock){await recordSkippedRun(config.paths.stateDir,runId);return {skipped:true,run_id:runId};}
  let reportFailure:(()=>Promise<void>)|undefined;
  try {
  const store=options.store ?? jsonl(config.paths.bucketDir);
  const journal=await store.readAll(['journal']);const ledger=await store.readAll(['ledger']);const actions=orderedActions(await store.readAll(['actions-gw','actions-poll']));
  const flags=new Set<string>();
  const write=async(stream:any,row:any)=>{await lock.assertOwned();await store.append(stream,row);if(stream==='journal')journal.push(row);if(stream==='ledger')ledger.push(row);if(stream==='actions-poll')actions.push(row);};
  const entry=(type:string,fields:any,ts=time.now().toISOString())=>({v:1,ts,run_id:runId,type,...(options.seeding?{seeded:true}:{}),...fields});
  const priorHealth=journal.filter(row=>row.type==='poll_summary').at(-1);
  let gemmaChecked=false;
  const router=createRouter({clients:options.clients,clock:time,runId,flagFile:config.paths.flagFile,initialHealth:priorHealth?{gemma_ok:priorHealth.gemma_ok,nim_ok:priorHealth.nim_ok,jev_ok:priorHealth.jev_ok}:undefined,append:row=>{if(row.route==='gemma')gemmaChecked=true;return write('routing-poll',row);}});
  const tasks=createTasks({router,domains:config.domains,jev:{...config.jev,qualification:options.jevQualification}});
  const batch=options.batchSize ?? 25;if(!Number.isInteger(batch)||batch<1)throw new Error('Invalid poll batch size');
  let undiscovered=0;
  const counts=Object.fromEntries(labels.map(label=>[label,0]));
  const skips=await skippedRuns(config.paths.stateDir);
  function healthFlags() {
    if(gemmaChecked&&!router.health.gemma_ok)flags.add('gemma_unreachable');else flags.delete('gemma_unreachable');
    if(backlogOld(ledger,now,config.thresholds.backlogHours))flags.add('backlog_old');
  }
  reportFailure=async()=>{
    flags.add('poll_failed');healthFlags();
    await write('journal',entry('poll_summary',{counts,pending_backlog:pendingWork(ledger).size+undiscovered,...router.health,active_flags:[...flags].sort(),skipped_runs:skips.length}));
    await deliverAlerts({journal,records:new Map(),now,thresholds:config.thresholds,telegram:options.telegram,seeding:options.seeding ?? false,append:row=>write('journal',row),runId});
  };
  if(options.clients.gemma.probe) {gemmaChecked=true;router.health.gemma_ok=await options.clients.gemma.probe().catch(()=>false);}
  const latest=()=>new Map(ledger.map(row=>[row.email_id,row]));
  const semantic=(row:any)=>JSON.stringify(Object.fromEntries(Object.entries(row).filter(([key])=>!['ts','run_id','v'].includes(key))));
  async function once(row:any) {if(!journal.some(existing=>semantic(existing)===semantic(row)))await write('journal',row);}
  async function notice(key:string,text:string,record:string|null) {
    if(options.seeding || journal.some(row=>row.type==='alert_sent'&&row.key===key))return;
    const id=await options.telegram.send(text,key);
    await write('journal',entry('alert_sent',{key,kind:'needs_review',record_id:record,threshold:null,suppressed:false,superseded:false,telegram_message_id:id}));
  }
  async function foldActions() {
    for(const action of actions) {
      if(journal.some(row=>row.type==='action_folded'&&row.action_id===action.action_id&&row.action_type===action.type))continue;
      const fields=kbActionEntries(action,journal,config.thresholds.dailyKb);
      if(action.type==='status_corrected') {
        const record=reduceRecords(journal,[]).get(action.record_id);
        if(record && !journal.some(row=>row.type==='status_changed'&&row.reason==='correction'&&row.run_id===`action:${action.action_id}`)) {
          fields.push({type:'status_changed',record_id:record.id,from:record.status,to:action.to,reason:'correction',email_id:null,run_id:`action:${action.action_id}`});
        }
      }
      for(const row of fields)await once(entry(row.type,row,action.ts));
      await write('journal',entry('action_folded',{action_id:action.action_id,action_type:action.type}));
    }
    await writeLearned(join(config.paths.workspaceDir,'USER.md'),journal);
  }
  async function finish(row:any) {
    if(row.triage==='job' && row.record_id && !row.duplicate_of) {
      const index=journal.indexOf(row), before=journal.slice(0,index);
      const record=reduceRecords(before).get(row.record_id);
      if(!record)throw new Error('Processed email has no record metadata');
      for(const effect of transitionEntries(record,row.label,row.stage,row.email_id,row.ts))await once({...effect,run_id:row.run_id});
      if(row.deadline&&row.deadline_kind)await once(entry('deadline_set',{record_id:row.record_id,kind:row.deadline_kind,at:row.deadline,email_id:row.email_id},row.ts));
      const created=before.find(item=>item.type==='record_created'&&item.email_id===row.email_id);
      if(created?.needs_review)await notice(`needs_review:${row.record_id}:${row.email_id}`,`Review ${row.record_id}: ${record.company}, ${record.role}. No prior application link was found.`,row.record_id);
    }
    await write('ledger',entry('ledger',{email_id:row.email_id,state:'done',reason:null,run_id:runId}));
    if(row.triage==='job')counts[row.label]++;
  }
    await foldActions();
    const metadata=new Map<string,Omit<Mail,'body'>>();
    const timeReviews=new Map<string,string[]>(),priorEmails=new Map(journal.filter(row=>row.type==='email_processed').map(row=>[row.email_id,row]));
    let sourceFailed=false;
    try {
      const unseen=await unseenMail(options.mail,seenMail(journal));
      undiscovered=unseen.length;
      for(const id of unseen.slice(0,batch)) {
        const source=await options.mail.get(id),prior=priorEmails.get(emailId(source.messageId));
        await write('journal',entry('mail_seen',{...seenFields(source,prior?.triage==='job'?sourceTimes(source,prior).review ?? []:[]),...(options.seeding?{seeded:true}:{})}));
        undiscovered--;
      }
    } catch(error) {if(!(error instanceof SourceError))throw error;sourceFailed=true;flags.add(error.kind==='auth'?'mail_auth_failure':'mail_source_failure');}
    for(const [key,item] of seenMail(journal))if(Date.parse(item.meta.receivedAt)<=now.getTime()){metadata.set(key,item.meta);if(item.review.length)timeReviews.set(key,item.review);}
    const processed=()=>new Map(journal.filter(row=>row.type==='email_processed').map(row=>[row.email_id,row]));
    const messages=():LinkMessage[]=>{const records=reduceRecords(journal,actions,metadata);return [...processed().values()].filter(row=>row.triage==='job'&&metadata.has(row.email_id)&&records.has(row.record_id)).map(row=>{const mail=metadata.get(row.email_id)!;return {emailId:row.email_id,recordId:row.record_id,messageId:mail.messageId,threadId:mail.threadId,subject:mail.subject,label:row.label,receivedAt:mail.receivedAt,duplicateOf:row.duplicate_of,bodyHash:mail.bodyHash};});};
    const catalog=[...metadata.entries()].sort((a,b)=>Date.parse(a[1].receivedAt)-Date.parse(b[1].receivedAt));
    const recheckFlags=await recheckProvisional({journal,actions,now,tasks,runId,batchSize:options.recheckBatchSize ?? 5,getMail:async id=>{const meta=metadata.get(id);return meta?options.mail.get(meta.id):null;},append:row=>write('journal',row)});
    recheckFlags.forEach(flag=>flags.add(flag));
    const states=latest();
    const candidates=(sourceFailed?[]:catalog).filter(([id])=>{
      const state=states.get(id);return !state || state.state!=='done' && (state.state!=='claimed'||now.getTime()-Date.parse(state.ts)>=config.thresholds.lockMinutes*60000);
    }).sort((a,b)=>Number(!states.has(a[0]))-Number(!states.has(b[0])));
    for(const [id,meta] of candidates.slice(0,batch)) {
      await write('ledger',entry('ledger',{email_id:id,state:'claimed',reason:null,run_id:runId}));
      try {
        const intent=processed().get(id);
        if(intent){await finish(intent);continue;}
        const mail=await options.mail.get(meta.id);
        const existingMessages=messages();
        const headerLink=linkMail(mail,'','',existingMessages,[]);
        const triage=await tasks.triage(mail,!!headerLink);
        if(triage.triage==='not_job') {
          const row=entry('email_processed',{email_id:id,triage:'not_job',triage_route:'gemma',summary:await tasks.summarize(mail)});
          await write('journal',row);await finish(row);continue;
        }
        const classified=await tasks.classify(mail);
        if(classified.review?.length){timeReviews.set(id,classified.review);await write('journal',entry('mail_seen',seenFields(meta,classified.review)));}
        const duplicate=duplicateMail(mail,classified.label,existingMessages);
        let link=headerLink, fields:any;
        let records=reduceRecords(journal);
        if(!link&&!duplicate&&!['other_job','recruiting_event'].includes(classified.label)) {
          const prior=journal.find(row=>row.type==='record_created'&&row.email_id===id);
          fields=prior ?? await tasks.extract(mail);
          if(!fields.company||fields.company==='Unknown')fields.company=senderCompany(mail.from,config.domains.ats)||'Unknown';
          link=linkMail(mail,fields.company,fields.role,existingMessages,[...records.values()].map(record=>({id:record.id,company:record.company,role:record.role,since:metadata.get(record.message_ids[0])?.receivedAt})));
          if(!link) {
            const record=prior?.record_id ?? recordId();
            await once(entry('record_created',{record_id:record,origin:classified.label==='outreach'?'sourced':'applied',company:fields.company,role:fields.role,applied_date:fields.applied_date,email_id:id,needs_review:!['application_received','outreach'].includes(classified.label)}));
            link={recordId:record,by:'company_role'};records=reduceRecords(journal);
          }
        }
        const record=duplicate?existingMessages.find(row=>row.emailId===duplicate)?.recordId ?? null:link?.recordId ?? null;
        const kind=deadlineKind(classified.label,classified.stage,record?records.get(record)?.stage:null);
        const row=entry('email_processed',{email_id:id,triage:'job',triage_route:triage.route,label:classified.label,stage:classified.label==='invite'?classified.stage ?? 'unknown':null,deadline:classified.deadline,deadline_kind:kind,event_start:classified.event_start,event_end:classified.event_end,record_id:record,provisional:classified.provisional,duplicate_of:duplicate});
        await write('journal',row);await finish(row);
      } catch(error) {
        if(error instanceof PendingWork || error instanceof SourceError || error instanceof TelegramSendError) {
          await write('ledger',entry('ledger',{email_id:id,state:error instanceof SourceError&&error.kind==='invalid'?'failed':'pending',reason:error instanceof PendingWork?error.reason:error instanceof TelegramSendError?'telegram_unavailable':error instanceof SourceError&&error.kind==='invalid'?'invalid_source_message':'source_unavailable',run_id:runId}));
        } else throw error;
      }
    }
    const records=reduceRecords(journal,actions,metadata);
    for(const row of processed().values()) {
      if(row.triage!=='job'||row.duplicate_of||!records.has(row.record_id)||!metadata.has(row.email_id)||!['invite','scheduling_update','deadline_reminder','offer','info_request'].includes(row.label))continue;
      const review=timeReviews.get(row.email_id);
      if(review?.length){flags.add('temporal_review');const record=records.get(row.record_id)!;await notice(`temporal_review:${row.email_id}`,`Review time details for ${record.company}, ${record.role}: the source is missing or ambiguous. Uncertain times were withheld.`,record.id);}
    }
    for(const row of ghostEntries(records.values(),now,config.thresholds.ghostDays))await write('journal',{...row,run_id:runId});
    let snapshot:any[]=[],calendarRead=false;
    try {
      const calendar=await reconcileCalendar({source:options.calendar,telegram:options.telegram,records:reduceRecords(journal,actions,metadata),journal,actions,clock:time,runId,expiryHours:config.thresholds.expiryHours,seeding:options.seeding ?? false,getMail:async id=>{const meta=metadata.get(id);return meta?options.mail.get(meta.id):null;},append:write});
      snapshot=calendar.snapshot;calendarRead=true;calendar.flags.forEach(flag=>flags.add(flag));
    } catch(error) {if(!(error instanceof SourceError||error instanceof TelegramSendError))throw error;flags.add(error instanceof TelegramSendError?'calendar_notice_pending':'calendar_source_failure');}
    if(options.search) {
      const prepFlags=await prepareInterviews({journal,records:currentRecordEvents(reduceRecords(journal,actions,metadata),snapshot),now:time.now(),seeding:options.seeding ?? false,router,search:options.search,runId,getMail:async id=>{const meta=metadata.get(id);return meta?options.mail.get(meta.id):null;},append:row=>write('journal',row)});
      prepFlags.forEach(flag=>flags.add(flag));
    }
    const followupFlags=await followupDrafts({config,journal,actions,records:reduceRecords(journal,actions,metadata),metadata,now,seeding:options.seeding ?? false,router,telegram:options.telegram,runId,getMail:async id=>{const meta=metadata.get(id);return meta?options.mail.get(meta.id):null;},append:write});
    followupFlags.forEach(flag=>flags.add(flag));
    const currentStates=latest();
    const backlog=undiscovered+[...new Set([...metadata.keys(),...currentStates.keys()])].filter(id=>currentStates.get(id)?.state!=='done').length;
    if([...currentStates.values()].some(row=>row.state==='pending'&&row.reason==='gemma_unreachable'))flags.add('pending_for_laptop');
    if(flags.has('mail_auth_failure')||flags.has('mail_source_failure')||flags.has('calendar_source_failure'))flags.add('poll_failed');
    healthFlags();
    for(const flag of await router.flags())flags.add(`simulate_429:${flag}`);
    const summary=entry('poll_summary',{counts,pending_backlog:backlog,...router.health,active_flags:[...flags].sort(),skipped_runs:skips.length});
    await write('journal',summary);for(const path of skips)await unlink(path);
    const projected=currentRecordEvents(reduceRecords(journal,actions,metadata),snapshot);
    const pending=[...activeDrafts(orderedActions(actions),journal,now),...pendingCalendarProposals(actions,journal,now).filter(a=>!actions.some(row=>row.action_id===a.action_id&&row.type==='calendar_approved'))];
    for(const record of projected.values())record.pending=pending.filter(a=>a.record_id===record.id||record.message_ids.includes(a.source_email_id)).map(a=>a.action_id);
    try {
      await deliverAlerts({journal,records:projected,now,thresholds:config.thresholds,fallbackAccuracy:options.fallbackAccuracy,events:calendarRead?snapshot:undefined,telegram:options.telegram,seeding:options.seeding ?? false,append:row=>write('journal',row),runId,getMail:async id=>{const meta=metadata.get(id);return meta?options.mail.get(meta.id):null;}});
    }catch(error){if(!(error instanceof TelegramSendError))throw error;flags.add('alert_notice_pending');summary.active_flags=[...flags].sort();await write('journal',summary);}
    return {skipped:false,run_id:runId,summary,records:projected,calendarSnapshot:snapshot,router};
  } catch(error) {if(reportFailure)await reportFailure().catch(()=>{});throw error;}
  finally {await lock.release();}
}
