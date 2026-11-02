import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { clock } from './src/core/clock.ts';
import { createGogSources,gogExecutor } from './src/adapters/sources.ts';
import { loadRuntime } from '../deploy/config.ts';
import { createOllamaClient,createNimClient } from '../router/clients.ts';
import { loadCanaries,canaryGuard } from '../router/canary.ts';
import { createFileTelegramSink } from './src/adapters/telegram.ts';
import { poll } from './src/poll.ts';

async function environment(file?:string):Promise<Record<string,string|undefined>> {
  const keys=['NVIDIA_API_KEY','NVIDIA_MODEL_ID','AI_GATEWAY_API_KEY','TEST_GMAIL','TEST_CALENDAR_ID','GOG_KEYRING_PASSWORD','GOG_KEYRING_BACKEND','GOG_HOME'];
  const parsed=file?parseEnv(await readFile(file,'utf8')):{};
  return Object.fromEntries(keys.map(key=>[key,process.env[key] ?? parsed[key]]));
}
async function save(file:string,data:any) {await mkdir('evidence/checks',{recursive:true});await writeFile(`evidence/checks/${file}`,JSON.stringify(data,null,2)+'\n');}
export async function sourceProbe(envFile?:string) {
  const env=await environment(envFile);
  if (!env.TEST_GMAIL || !env.TEST_CALENDAR_ID) throw new Error('Test account and calendar configuration required');
  const sources=createGogSources({run:gogExecutor({account:env.TEST_GMAIL,env:{...process.env,...Object.fromEntries(Object.entries(env).filter(([key,value])=>key.startsWith('GOG_')&&value!==undefined))}}),calendarId:env.TEST_CALENDAR_ID});
  const now=clock().now(),start=new Date(now.getTime()-7*86400000).toISOString(),end=new Date(now.getTime()+30*86400000).toISOString();
  const ids=await sources.mail.list(start);
  const mail=ids.length?await sources.mail.get(ids[0]):null;
  const events=await sources.calendar.list(start,end);
  const result={mode:'live_read_only',checked_at:now.toISOString(),mail_list_ok:true,mail_sample_verified:!!mail,calendar_list_ok:true,calendar_event_count:events.length,mutations:0,status:'PASS'};
  await save('sources-live.json',result);return result;
}
export async function main(args=process.argv.slice(2)) {
  const mode=args[0];
  if (mode==='sources') {console.log(JSON.stringify(await sourceProbe(args[1]),null,2));return;}
  if (mode==='poll') {
    const config=loadRuntime(args[1]),env=await environment(args[2]);
    if(!env.TEST_GMAIL||!env.TEST_CALENDAR_ID)throw new Error('Test account configuration required');
    const time=clock(config.paths.clockFile ?? '');
    const sources=createGogSources({run:gogExecutor({account:env.TEST_GMAIL}),calendarId:env.TEST_CALENDAR_ID});
    const canaries=await loadCanaries(config.paths.canaryFile);
    const clients={gemma:createOllamaClient(),nim:createNimClient({apiKey:env.NVIDIA_API_KEY ?? '',model:env.NVIDIA_MODEL_ID,scan:canaryGuard(canaries,row=>{console.log(JSON.stringify(row));})})};
    const result=await poll({config,...sources,clients,clock:time,telegram:createFileTelegramSink(resolve(config.paths.stateDir,'telegram-poll.jsonl'),{clock:time})});
    console.log(JSON.stringify({skipped:result.skipped,summary:result.summary},null,2));return;
  }
  throw new Error('Usage: node pipeline/phase2.ts sources [env-file] | poll <runtime-file> [env-file]');
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error=>{console.error(error instanceof Error ? error.message : 'Phase 2 check failed');process.exitCode=1;});
}
