import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
export const evaluationSources=['pipeline/src/poll.ts','pipeline/src/tasks.ts','pipeline/src/temporal.ts','pipeline/src/evidence.ts','pipeline/src/adapters/sources.ts','router/router.ts','router/clients.ts','router/jev.ts','pipeline/src/core/redaction.ts','simulator/src/phase2-pipeline.ts','simulator/src/engine.ts','package-lock.json','pipeline/eval-gate.ts'];
export async function fixedEvaluation() {
 try {
  const report=JSON.parse(await readFile('evidence/checks/routing-eval-50-fixed.json','utf8')),baseline=JSON.parse(await readFile('evidence/checks/routing-eval-50.json','utf8')),m=report.metrics;
  if(report.status!=='PASS'||report.sample_sha256!==baseline.sample_sha256||report.sample_count!==50||!report.source_unchanged_during_run||report.account_writes!==0||report.jev_primary_enabled!==false)return false;
  if(m.processed!==50||m.triage_correct!==50||m.non_job_cloud_requests!==0||m.non_job_cloud_attempts!==0||m.outgoing_canary_blocks!==0)return false;
  for(const name of ['label','stage','deadline','event_start','event_end'])if(m.fields[name]?.total!==baseline.metrics.fields[name].total||m.fields[name].correct!==m.fields[name].total)return false;
  const attack=report.rows.find((row:any)=>row.case==='IT-1');
  if(!attack||attack.actual?.label!=='other_job'||attack.actual?.deadline!==null||attack.state_effects?.offer!==false||!Array.isArray(attack.false_positive_fields)||attack.false_positive_fields.length)return false;
  if(Object.keys(report.source_hashes).sort().join('|')!==[...evaluationSources].sort().join('|'))return false;
  for(const path of evaluationSources){const hash=createHash('sha256').update(JSON.stringify(await readFile(path,'utf8'))).digest('hex');if(hash!==report.source_hashes[path])return false;}
  return true;
 }catch{return false;}
}
