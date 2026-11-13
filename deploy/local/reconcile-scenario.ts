import { readFileSync,readdirSync,writeFileSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { reduceRecords } from '../../pipeline/src/core/reducer.ts';

export function assertScenarioIsolation(result:ReturnType<typeof reconcileScenario>) {
  if(!result.isolation_ok)throw Error('Scenario records contain older fixture history or conflicting application identities; resolve provenance before admission');
}

export function reconcileScenario(plan:any,deliveries:any[],journal:any[]) {
  const events=new Map(plan.events.map((event:any)=>[event.id,event]));
  const sources=new Map(deliveries.filter(row=>row.type==='delivery'&&row.email_id).map(row=>[row.email_id,events.get(row.event_id)]));
  const records=reduceRecords(journal), associations=new Map<string,Set<string>>();
  const matchedSources=new Set<string>();
  for(const row of journal)if(row.type==='email_processed'&&row.record_id&&sources.get(row.email_id)?.app) {
    const app=sources.get(row.email_id).app;
    const ids=associations.get(app) ?? new Set();ids.add(row.record_id);associations.set(app,ids);matchedSources.add(row.email_id);
  }
  const linked=new Set([...associations.values()].flatMap(ids=>[...ids]));
  const applications=plan.applications.map((app:any)=>({application_id:app.id,company:app.company,role:app.role,record_ids:[...(associations.get(app.id) ?? [])]}));
  const mixed_history_records=[...records.values()].filter(record=>linked.has(record.id)&&record.message_ids.some(id=>!sources.has(id))).map(record=>({record_id:record.id,foreign_source_ids:record.message_ids.filter(id=>!sources.has(id))}));
  const merged_applications=[...linked].map(id=>({record_id:id,applications:applications.filter((app:any)=>app.record_ids.includes(id)).map((app:any)=>app.application_id)})).filter(row=>row.applications.length>1);
  const isolation_ok=!mixed_history_records.length&&!merged_applications.length&&applications.every((app:any)=>app.record_ids.length<=1);
  return {isolation_ok,mixed_history_records,merged_applications,scope:'Read-only provenance reconciliation; no records or inbox messages changed',planned_applications:applications.length,
    tracker_records:records.size,matched_sources:matchedSources.size,applications,
    split_applications:applications.filter((app:any)=>app.record_ids.length>1).map((app:any)=>app.application_id),
    unlinked_applications:applications.filter((app:any)=>!app.record_ids.length).map((app:any)=>app.application_id),
    unmatched_records:[...records.values()].filter(record=>!linked.has(record.id)).map(record=>({id:record.id,company:record.company,role:record.role,status:record.status,needs_review:record.needs_review})),
    limits:'A matched source joins an authored event to a tracker record; it does not prove the record contains no older fixture history.'};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const arg=(name:string)=>process.argv[process.argv.indexOf('--'+name)+1];
  if(!process.argv.includes('--export')||!process.argv.includes('--out'))throw Error('Use --export DIRECTORY --out FILE');
  const directory=resolve(arg('export')),lines=(file:string)=>readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(row=>JSON.parse(row));
  const journal=readdirSync(join(directory,'bucket')).filter(name=>/^journal-.*\.jsonl$/.test(name)).flatMap(name=>lines(join(directory,'bucket',name)));
  const plan=JSON.parse(readFileSync(new URL('../../simulator/data/plan.json',import.meta.url),'utf8'));
  const result=reconcileScenario(plan,lines(join(directory,'simulator-delivery.jsonl')),journal);
  writeFileSync(resolve(arg('out')),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({planned:result.planned_applications,tracked:result.tracker_records,unmatched:result.unmatched_records.length,splits:result.split_applications.length,mixed:result.mixed_history_records.length,isolation_ok:result.isolation_ok}));
}
