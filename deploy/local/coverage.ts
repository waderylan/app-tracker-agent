import { mkdirSync,readFileSync,existsSync,writeFileSync } from 'node:fs';
import { dirname,join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Temporal } from '@js-temporal/polyfill';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';
import { windowDates } from './window-dates.ts';

const POLL_MS=600000;
type Inputs={journal:any[];reports:any[];lifecycle:any[];planned:any[];routes:any[];deployments?:any[]};
export function buildCoverage(startIso:string,endIso:string,data:Inputs) {
 const days=windowDates(startIso,endIso),start=Date.parse(startIso),end=Date.parse(endIso);
 const inside=(ts:string)=>Date.parse(ts)>=start&&Date.parse(ts)<=end;
 const polls=[...new Map(data.journal.filter(row=>row.type==='poll_summary'&&inside(row.ts)).map(row=>[row.run_id ?? row.ts,row])).values()].sort((a,b)=>a.ts.localeCompare(b.ts));
 const hourly=new Map<string,{polls:number;expected:number;flags:Set<string>}>();
 for(let at=Math.floor(start/3600000)*3600000;at<=end;at+=3600000)hourly.set(new Date(at).toISOString(),{polls:0,expected:0,flags:new Set()});
 let expectedPolls=0;
 for(let at=Math.ceil(start/POLL_MS)*POLL_MS;at<=end;at+=POLL_MS){expectedPolls++;hourly.get(new Date(Math.floor(at/3600000)*3600000).toISOString())!.expected++;}
 for(const row of polls){const slot=hourly.get(new Date(Math.floor(Date.parse(row.ts)/3600000)*3600000).toISOString())!;slot.polls++;for(const flag of row.active_flags ?? [])slot.flags.add(flag);}
 const gaps:any[]=[];let previous=start;
 for(const at of [...polls.map(row=>Date.parse(row.ts)),end]){if(at-previous>900000)gaps.push({from:new Date(previous).toISOString(),to:new Date(at).toISOString(),minutes:Math.round((at-previous)/60000*100)/100});previous=at;}
 const reports=['briefing','recap'].map(kind=>{
  const due=days.map(date=>Temporal.ZonedDateTime.from({timeZone:'America/Los_Angeles',...Object.fromEntries(['year','month','day'].map((key,i)=>[key,Number(date.split('-')[i])])),hour:kind==='briefing'?7:18,minute:30}).toInstant().toString()).filter(inside);
  const sent=data.reports.filter(row=>row.type===kind+'_sent'&&inside(row.ts));return {kind,due,sent};
 });
 const lifecycle=data.lifecycle.filter(row=>inside(row.timestamp)).sort((a,b)=>a.timestamp.localeCompare(b.timestamp));
 const event=(name:string)=>lifecycle.filter(row=>row.jsonPayload?.event===name);
 const planned=data.planned.filter(row=>inside(row.requested_at));
 const boots=event('state_restored').map((row,index,all)=>{
  const id=row.jsonPayload.boot_id,prior=all[index-1]?.jsonPayload.boot_id;
  const exact=planned.find(p=>p.new_boot_id===id);
  const deployment=data.deployments?.find(row=>['image_ready','verified'].includes(row.type)&&row.new_boot_id===id);
  const pending=planned.find(p=>p.old_boot_id===prior&&Date.parse(row.timestamp)>=Date.parse(p.requested_at)&&Date.parse(row.timestamp)<=Date.parse(p.completed_at));
  const network=event('network_repair_failed').some(e=>e.jsonPayload.boot_id===prior&&Date.parse(e.timestamp)<Date.parse(row.timestamp));
  return {boot:id,at:row.timestamp,cause:exact?'scheduled':deployment?'owner_authorized_deployment':pending?'scheduled_unverified':network?'automatic_network_repair':'unclassified',healthy:event('healthy').some(e=>e.jsonPayload.boot_id===id)};
 });
 const incidents=['boot_failed','gateway_unhealthy','flush_failed','network_repair_started','network_repair_failed','network_repair_complete','network_repair_verification_failed','local_peer_offline','grader_access_failed'].map(name=>[name,event(name).length]).filter(([,n])=>n);
 const hours=[...hourly].map(([hour,slot])=>({hour,polls:slot.polls,expected:slot.expected,flags:[...slot.flags]}));
 const routes=Object.fromEntries([...new Set(data.routes.map(row=>row.jsonPayload?.route))].filter(Boolean).map(route=>[route,data.routes.filter(row=>row.jsonPayload?.route===route&&inside(row.timestamp)).length]));
 const summary={routes,polls:polls.length,expectedPolls,gaps:gaps.length,boots:boots.length,planned:planned.length,incidents,hourly:hours,boot_causes:boots,reports:reports.map(r=>({kind:r.kind,expected:r.due.length,delivered:r.sent.length,due:r.due}))};
 const markdown=['# Coverage','',`Window: ${startIso} to ${endIso}.`,'','Nominal ten-minute slots are coverage expectations, not individually diagnosed failed jobs. Startup success is separate from complete follow-up verification.','',`Poll summaries: ${polls.length}; nominal slots: ${expectedPolls}; gaps over 15 minutes: ${gaps.length}.`,...reports.map(r=>`${r.kind}: ${r.sent.length} delivered; ${r.due.length} due.`),'','## Hourly polls','','| Hour UTC | Polls | Nominal slots | Flags |','| --- | --- | --- | --- |',...hours.map(h=>`| ${h.hour} | ${h.polls} | ${h.expected} | ${h.flags.join(', ')||'-'} |`),'','## Boots','','| Boot | UTC | Cause | Healthy |','| --- | --- | --- | --- |',...boots.map(b=>`| ${b.boot} | ${b.at} | ${b.cause} | ${b.healthy} |`),'','## Poll gaps','','| From | To | Minutes |','| --- | --- | --- |',...gaps.map(g=>`| ${g.from} | ${g.to} | ${g.minutes} |`),''].join('\n');
 return {markdown,summary};
}
export function coverage(start:string,end:string,plannedFile=join(root,'evidence/48h-run/planned-restarts.jsonl')) {
 const days=windowDates(start,end),bucket='gs://csci-599-hw3-agent-state';
 const journal=(prefix:string)=>days.flatMap(day=>{
  try{return gcloud('storage','cat',`${bucket}/${prefix}-${day}.jsonl`,'--project=csci-599-hw3').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line));}
  catch(error:any){if(/matched no objects|No URLs matched|404|not found/i.test(error.stderr ?? ''))return [];throw error;}
 });
 const logs=(filter:string)=>{const rows=JSON.parse(gcloud('logging','read',`resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND timestamp>="${start}" AND timestamp<="${end}" AND ${filter}`,'--project=csci-599-hw3','--order=asc','--limit=5000','--format=json'));if(rows.length>=5000)throw Error('Logging export may be truncated; paginate before claiming complete coverage');return rows;};
 const deploymentFile=join(dirname(plannedFile),'deployments.jsonl');
 return buildCoverage(start,end,{journal:journal('journal'),reports:[...journal('briefing'),...journal('recap')],lifecycle:logs('jsonPayload.event:*'),routes:logs('jsonPayload.component="a3-router"'),planned:existsSync(plannedFile)?readFileSync(plannedFile,'utf8').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)):[],deployments:existsSync(deploymentFile)?readFileSync(deploymentFile,'utf8').split('\n').filter(Boolean).map(line=>JSON.parse(line)):[]});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const arg=(name:string)=>process.argv[process.argv.indexOf('--'+name)+1];
 if(!process.argv.includes('--start'))throw Error('Use --start ISO --end ISO [--out FILE]');
 const result=coverage(arg('start'),process.argv.includes('--end')?arg('end'):new Date().toISOString());
 if(process.argv.includes('--out')){mkdirSync(dirname(arg('out')),{recursive:true});writeFileSync(arg('out'),result.markdown);}
 console.log(JSON.stringify(result.summary));
}
