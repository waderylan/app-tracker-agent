import { emailId } from './core/ids.ts';
import { reduceRecords } from './core/reducer.ts';
import { deadlineKind,type Tasks } from './tasks.ts';
import { ModelError } from '../../router/clients.ts';
import { SourceError } from './adapters/sources.ts';
import type { Mail } from './core/linking.ts';

export async function recheckProvisional(options:{journal:any[];actions:any[];now:Date;tasks:Tasks;getMail:(id:string)=>Promise<Mail|null>;append:(row:any)=>Promise<void>;runId:string;batchSize:number}) {
  if(!Number.isInteger(options.batchSize)||options.batchSize<1)throw Error('Invalid recheck batch size');
  const {journal}=options,first=new Map<string,any>(),latest=new Map<string,any>();
  for(const row of journal)if(row.type==='email_processed'&&row.triage==='job'&&!row.duplicate_of){if(!first.has(row.email_id))first.set(row.email_id,row);latest.set(row.email_id,row);}
  const entry=(type:string,fields:any)=>({v:1,ts:options.now.toISOString(),run_id:options.runId,type,...fields});
  let attempted=0;const flags=new Set<string>();
  for(const [id,original] of first) {
    if(!original.provisional||!original.record_id||journal.some(row=>row.type==='provisional_recheck'&&row.email_id===id))continue;
    let current=latest.get(id);
    if(current.provisional) {
      if(attempted>=options.batchSize)break;
      attempted++;
      try {
        const mail=await options.getMail(id);if(!mail)throw new SourceError('unavailable');
        if(emailId(mail.messageId)!==id)throw new SourceError('invalid');
        const {review,...result}=await options.tasks.classifyNim(mail);
        if(review?.length)flags.add('temporal_review');
        const prior=reduceRecords(journal.slice(0,journal.indexOf(original)),options.actions).get(original.record_id);
        current={...original,...result,ts:options.now.toISOString(),run_id:options.runId,deadline_kind:deadlineKind(result.label,result.stage,prior?.stage),provisional:false};
        await options.append(current);
      }catch(error){if(!(error instanceof ModelError||error instanceof SourceError))throw error;flags.add('recheck_pending');if(error instanceof ModelError)break;continue;}
    }
    await options.append(entry('provisional_recheck',{record_id:original.record_id,email_id:id,provisional_label:original.label,rechecked_label:current.label,agreed:original.label===current.label}));
  }
  return [...flags];
}
