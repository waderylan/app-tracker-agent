import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { loadRuntime } from '../../deploy/config.ts';
import { clock } from './core/clock.ts';
import { jsonl } from './core/jsonl.ts';
import { createGogSources,gogExecutor,createFixtureSources } from './adapters/sources.ts';
import { createTelegramSink,createFileTelegramSink } from './adapters/telegram.ts';
import { createAlertsInjector,mirrorToWebChat } from './adapters/webchat.ts';
import { createWeatherClient } from './adapters/weather.ts';
import { createSearchClient } from './adapters/research.ts';
import { createOllamaClient,createNimClient,ModelError,type ModelClient } from '../../router/clients.ts';
import { createJevClient } from '../../router/jev.ts';
import { canaryGuard } from '../../router/canary.ts';
import { reduceRecords } from './core/reducer.ts';

function fixtureClient(responses:Record<string,unknown>):ModelClient {
  return {async probe(){return true;},async complete(request){
    const value=responses[request.task];if(value===undefined)throw new ModelError('timeout');
    return {value:structuredClone(value),model:'local-scripted-fixture',latency_ms:0,tokens_in:0,tokens_out:0};
  }};
}
export async function createJobOptions() {
  const config=loadRuntime(),time=clock(config.paths.clockFile ?? undefined),store=jsonl(config.paths.bucketDir);
  let sources,clients,telegram,weather,search;
  if(process.env.A3_LOCAL_TEST==='1') {
    if(!process.env.A3_PHASE4_FIXTURE)throw Error('Scheduled local tests require an explicit fixture');
    const data=JSON.parse(await readFile(process.env.A3_PHASE4_FIXTURE,'utf8'));
    sources=createFixtureSources(data.messages,data.events ?? []);
    clients={gemma:fixtureClient(data.responses),nim:fixtureClient(data.responses)};
    telegram=createFileTelegramSink(join(config.paths.stateDir,'pipeline-telegram.jsonl'),{clock:time});
    weather=createWeatherClient({stateDir:config.paths.stateDir,clock:time,fetch:async()=>{if(!data.weather)throw Error('Fixture weather unavailable');return new Response(JSON.stringify(data.weather));}});
    search=createSearchClient({config,clock:time,caller:'poll',apiKey:'synthetic-fixture',fetch:async()=>{if(!data.search)throw Error('Fixture search unavailable');return new Response(JSON.stringify(data.search));}});
  } else {
    const account=process.env.TEST_GMAIL,calendarId=process.env.TEST_CALENDAR_ID;
    if(!account||!calendarId)throw Error('Scheduled Google sources unavailable');
    sources=createGogSources({run:gogExecutor({account}),calendarId});
    const canaries=JSON.parse(await readFile(config.paths.canaryFile,'utf8'));
    if(!Array.isArray(canaries)||canaries.some(value=>typeof value!=='string'||!value))throw Error('Invalid canary configuration');
    const scan=(provider:'nim'|'jev')=>canaryGuard(canaries,row=>store.append('scan',{v:1,ts:time.now().toISOString(),type:'payload_scan',provider,...row}));
    clients={gemma:createOllamaClient({baseUrl:process.env.OLLAMA_BASE_URL ?? 'http://127.0.0.1:11435'}),nim:createNimClient({apiKey:process.env.NVIDIA_API_KEY ?? '',model:process.env.NVIDIA_MODEL_ID,backupModel:process.env.NVIDIA_BACKUP_MODEL_ID,scan:scan('nim')}),jev:createJevClient({apiKey:process.env.AI_GATEWAY_API_KEY ?? '',scan:scan('jev')})};
    telegram=createTelegramSink({token:process.env.TELEGRAM_BOT_TOKEN ?? '',chatId:config.approverIds[0]});
    weather=createWeatherClient({stateDir:config.paths.stateDir,clock:time});
    search=createSearchClient({config,clock:time,caller:'poll',apiKey:process.env.TAVILY_API_KEY ?? '',blockedTerms:async()=>['William','Ryan',...[...reduceRecords(await store.readAll(['journal'])).values()].map(record=>record.company)]});
  }
  if(process.env.GATEWAY_PASSWORD)telegram=mirrorToWebChat(telegram,createAlertsInjector(process.env.GATEWAY_PASSWORD));
  return {config,...sources,clients,telegram,weather,search,clock:time,store};
}
