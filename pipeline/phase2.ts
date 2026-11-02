import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { clock } from './src/core/clock.ts';
import { createGogSources,gogExecutor } from './src/adapters/sources.ts';
import { loadRuntime } from '../deploy/config.ts';
import { createOllamaClient,createNimClient } from '../router/clients.ts';
import { loadCanaries,canaryGuard } from '../router/canary.ts';
import { createFileTelegramSink } from './src/adapters/telegram.ts';
import { poll } from './src/poll.ts';
import { createJevClient } from '../router/jev.ts';
import { createRouter } from '../router/router.ts';
import { createTasks } from './src/tasks.ts';
import { validate } from './src/core/contracts.ts';

const suites=['transitions','reducer','redaction','linking','router','canary-scan','model-tasks','sources','poll-fixture','calendar-match','jev'];

async function environment(file?:string):Promise<Record<string,string|undefined>> {
  const keys=['NVIDIA_API_KEY','NVIDIA_MODEL_ID','AI_GATEWAY_API_KEY','TEST_GMAIL','TEST_CALENDAR_ID','GOG_KEYRING_PASSWORD','GOG_KEYRING_BACKEND','GOG_HOME'];
  const parsed=file?parseEnv(await readFile(file,'utf8')):{};
  return Object.fromEntries(keys.map(key=>[key,process.env[key] ?? parsed[key]]));
}
function gogEnvironment(env:Record<string,string|undefined>):NodeJS.ProcessEnv {return {...process.env,...Object.fromEntries(Object.entries(env).filter(([key,value])=>key.startsWith('GOG_')&&value!==undefined))};}
async function save(file:string,data:any) {await mkdir('evidence/checks',{recursive:true});await writeFile(`evidence/checks/${file}`,JSON.stringify(data,null,2)+'\n');}
export async function sourceProbe(envFile?:string) {
  const env=await environment(envFile);
  if (!env.TEST_GMAIL || !env.TEST_CALENDAR_ID) throw new Error('Test account and calendar configuration required');
  const sources=createGogSources({run:gogExecutor({account:env.TEST_GMAIL,env:gogEnvironment(env)}),calendarId:env.TEST_CALENDAR_ID});
  const now=clock().now(),start=new Date(now.getTime()-7*86400000).toISOString(),end=new Date(now.getTime()+30*86400000).toISOString();
  const ids=await sources.mail.list(start);
  const mail=ids.length?await sources.mail.get(ids[0]):null;
  const events=await sources.calendar.list(start,end);
  const result={mode:'live_read_only',checked_at:now.toISOString(),mail_list_ok:true,mail_sample_verified:!!mail,calendar_list_ok:true,calendar_event_count:events.length,mutations:0,status:'PASS'};
  await save('sources-live.json',result);return result;
}
export async function modelProbe(envFile?:string) {
  const env=await environment(envFile),time=clock(),logs:any[]=[],scans:any[]=[];
  if(!env.NVIDIA_API_KEY||!env.AI_GATEWAY_API_KEY)throw new Error('Configured NIM and Jev credentials required');
  const scan=canaryGuard(['PRIVATE_FIXTURE_CANARY'],row=>{scans.push(row);});
  const clients={gemma:createOllamaClient(),nim:createNimClient({apiKey:env.NVIDIA_API_KEY,model:env.NVIDIA_MODEL_ID,scan}),jev:createJevClient({apiKey:env.AI_GATEWAY_API_KEY,scan})};
  const router=createRouter({clients,clock:time,runId:'phase2-live-synthetic-probes',append:async row=>{logs.push(row);}});
  const tasks=createTasks({router,domains:{ats:['ats.example'],oa:[],scheduling:[],agency:[]}});
  const mail={id:'synthetic-probe',messageId:'<phase2-live-probe@fable.example>',threadId:'probe-thread',from:'Fable Talent <jobs@fable.example>',subject:'Technical interview for AI Engineer',receivedAt:time.now().toISOString(),body:'Hi William, Fable invites you to a technical interview for AI Engineer on November 6, 2026, from 10:00 to 11:00 America/Los_Angeles. Contact jobs@fable.example. Compensation is $120,000 per year.'};
  const results:any[]=[];
  const run=async(provider:'gemma'|'nim'|'jev',task:string,request:any)=>{
    try {const result=await tasks.call(provider,request,{property:provider==='gemma'?'privacy_class':'accuracy_need'});results.push({provider,task,model:result.model,latency_ms:result.latency_ms,validated:true,outcome:'ok'});return result;}
    catch(error:any){results.push({provider,task,validated:false,outcome:error.outcome ?? 'blocked'});return null;}
  };
  const triage=await run('gemma','triage',tasks.request(mail,'triage','unknown','Decide job or not_job for this synthetic email.'));
  await run('gemma','extract',tasks.request(mail,'extract','job','Extract company, role and applied_date, null if absent.'));
  if(triage?.value.triage==='job') {
    await run('nim','classify',tasks.request(mail,'classify','job','Classify label and invite stage; extract explicit UTC deadline and event times. Null for absent fields.'));
    await run('jev','classify',tasks.request(mail,'decision','job','Choose label and stage.'));
  }
  const result={mode:'live_synthetic_probes',checked_at:time.now().toISOString(),results,outgoing_canary_checks:scans.length,outgoing_canary_hits:scans.filter(row=>row.hit).length,jev_primary_gate:'closed',benchmark_qualification:false,status:results.length===4&&results.every(row=>row.validated)&&scans.every(row=>!row.hit)?'PASS':'FAIL'};
  await save('models-live.json',result);await mkdir('evidence/routing',{recursive:true});await writeFile('evidence/routing/phase2-model-probes.jsonl',logs.map(row=>JSON.stringify(row)).join('\n')+'\n');
  if(result.status!=='PASS')throw new Error('Live synthetic model probes failed; see models-live.json');return result;
}
export async function verify() {
  const run=promisify(execFile);
  for(const suite of suites) {
    try {const {stdout}=await run(process.execPath,['tests/check.ts',suite],{encoding:'utf8',maxBuffer:8*1024*1024,windowsHide:true});if(!stdout.trimEnd().endsWith('PASS'))throw new Error(`${suite} failed`);console.log(`${suite}: PASS`);}
    catch(error:any){if(error.stdout)process.stdout.write(error.stdout);throw new Error(`Phase 2 suite failed: ${suite}`);}
  }
  const regressions=['core/core.test.ts','contracts/contracts.test.ts','config/config.test.ts','plugin/plugin.test.ts','telegram/telegram.test.ts','persistence/persistence.test.ts','isolation/isolation.test.ts','boot/boot.test.ts','boot/maintenance.test.ts','cloud/cloud.test.ts','cloud/auth-login.test.ts','forwarder/forwarder.test.ts'];
  try {
    const {stdout,stderr}=await run(process.execPath,['--test',...regressions.map(file=>`tests/${file}`)],{encoding:'utf8',maxBuffer:8*1024*1024,env:{...process.env,NODE_NO_WARNINGS:'1'},windowsHide:true});
    await writeFile('evidence/checks/phase2-regressions.txt',`Phase 1 local regressions; no deployment/network writes\n${stdout}${stderr}\nPASS\n`);console.log('Phase 1 regressions: PASS');
  } catch(error:any) {await writeFile('evidence/checks/phase2-regressions.txt',`${error.stdout ?? ''}${error.stderr ?? ''}\nFAIL\n`);throw new Error('Phase 1 regressions failed');}
}
export async function phaseGate() {
  const lines:string[]=[];
  for(const suite of suites) {
    const file=`evidence/checks/${suite}.txt`,text=await readFile(file,'utf8');
    if(!text.trimEnd().endsWith('PASS')||!/# fail 0\b/.test(text))throw new Error(`Gate rejected ${file}`);lines.push(`${file}: PASS`);
  }
  const routing=JSON.parse('['+(await readFile('evidence/routing/ratelimit-sim.jsonl','utf8')).trim().split('\n').join(',')+']');
  routing.forEach((row:any)=>validate('routing-poll',row));
  for(const route of ['jev','nim'])if(!routing.some((row:any)=>row.route===route&&row.outcome==='429'&&row.simulated))throw new Error('Missing simulated cloud failure');
  if(!routing.some((row:any)=>row.route==='gemma'&&row.outcome==='ok'&&row.provisional&&row.fallback_from==='nim'))throw new Error('Missing local provisional fallback');
  if(!routing.some((row:any)=>row.route==='nim'&&row.outcome==='ok'&&!row.simulated))throw new Error('Missing flag removal recovery');
  lines.push('evidence/routing/ratelimit-sim.jsonl: PASS');
  const regression=await readFile('evidence/checks/phase2-regressions.txt','utf8');if(!regression.trimEnd().endsWith('PASS')||!/# fail 0\b/.test(regression))throw new Error('Regression gate failed');
  lines.push('evidence/checks/phase2-regressions.txt: PASS','Fixture verification; benchmark qualification remains Phase 5.','PASS');
  const output=lines.join('\n')+'\n';await writeFile('evidence/checks/phase2-gate.txt',output);return output;
}
export async function main(args=process.argv.slice(2)) {
  const mode=args[0];
  if (mode==='sources') {console.log(JSON.stringify(await sourceProbe(args[1]),null,2));return;}
  if (mode==='models') {console.log(JSON.stringify(await modelProbe(args[1]),null,2));return;}
  if (mode==='verify') {await verify();return;}
  if (mode==='gate') {try{console.log(await phaseGate());}catch(error){await save('phase2-gate.txt',{status:'FAIL'});throw error;}return;}
  if (mode==='poll') {
    const config=loadRuntime(args[1]),env=await environment(args[2]);
    if(!env.TEST_GMAIL||!env.TEST_CALENDAR_ID)throw new Error('Test account configuration required');
    const time=clock(config.paths.clockFile ?? undefined);
    const sources=createGogSources({run:gogExecutor({account:env.TEST_GMAIL,env:gogEnvironment(env)}),calendarId:env.TEST_CALENDAR_ID});
    const canaries=await loadCanaries(config.paths.canaryFile);
    const scan=canaryGuard(canaries,row=>{console.log(JSON.stringify(row));});
    const clients={gemma:createOllamaClient(),nim:createNimClient({apiKey:env.NVIDIA_API_KEY ?? '',model:env.NVIDIA_MODEL_ID,scan}),jev:createJevClient({apiKey:env.AI_GATEWAY_API_KEY ?? '',scan})};
    const jevQualification=args[3]?JSON.parse(await readFile(args[3],'utf8')):undefined;
    const result=await poll({config,...sources,clients,clock:time,jevQualification,telegram:createFileTelegramSink(resolve(config.paths.stateDir,'telegram-poll.jsonl'),{clock:time})});
    console.log(JSON.stringify({skipped:result.skipped,summary:result.summary},null,2));return;
  }
  throw new Error('Usage: node pipeline/phase2.ts verify | gate | sources [env-file] | models [env-file] | poll <runtime-file> [env-file] [qualification-file]');
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error=>{console.error(error instanceof Error ? error.message : 'Phase 2 check failed');process.exitCode=1;});
}
