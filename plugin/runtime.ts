import { loadRuntime } from '../deploy/config.ts';
import { clock } from '../pipeline/src/core/clock.ts';
import { createGogSources,gogExecutor } from '../pipeline/src/adapters/sources.ts';
import { createTelegramSink } from '../pipeline/src/adapters/telegram.ts';
import { createService } from './service.ts';
import { approvedWrites } from './writes.ts';
import { createWeatherClient } from '../pipeline/src/adapters/weather.ts';
import { createSearchClient } from '../pipeline/src/adapters/research.ts';
import { jsonl } from '../pipeline/src/core/jsonl.ts';
import { readState } from './state.ts';
import { localService } from './local.ts';

export function productionService() {
  const config=loadRuntime();
  if(process.env.A3_LOCAL_TEST==='1'&&process.env.A3_PHASE3_FIXTURE)return localService(config,process.env.A3_PHASE3_FIXTURE);
  const account=process.env.TEST_GMAIL,calendarId=process.env.TEST_CALENDAR_ID;
  if(!account||!calendarId)throw new Error('Runtime sources unavailable');
  const sources=createGogSources({run:gogExecutor({account}),calendarId});
  const time=clock(config.paths.clockFile ?? undefined);
  const search=createSearchClient({config,apiKey:process.env.TAVILY_API_KEY ?? '',caller:'plugin',clock:time,blockedTerms:async()=>['William','Ryan',...[...(await readState(jsonl(config.paths.bucketDir),time.now())).records.values()].map(r=>r.company)]});
  return createService({config,...sources,search,weather:createWeatherClient({stateDir:config.paths.stateDir,clock:time}),writes:approvedWrites({account,calendarId}),clock:time,telegram:createTelegramSink({token:process.env.TELEGRAM_BOT_TOKEN ?? '',chatId:config.approverIds[0]})});
}
