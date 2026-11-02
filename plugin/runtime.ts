import { loadRuntime } from '../deploy/config.ts';
import { clock } from '../pipeline/src/core/clock.ts';
import { createGogSources,gogExecutor } from '../pipeline/src/adapters/sources.ts';
import { createTelegramSink } from '../pipeline/src/adapters/telegram.ts';
import { createService } from './service.ts';
import { approvedWrites } from './writes.ts';

export function productionService() {
  const config=loadRuntime(),account=process.env.TEST_GMAIL,calendarId=process.env.TEST_CALENDAR_ID;
  if(!account||!calendarId)throw new Error('Runtime sources unavailable');
  const sources=createGogSources({run:gogExecutor({account}),calendarId});
  return createService({config,...sources,writes:approvedWrites({account,calendarId}),clock:clock(config.paths.clockFile ?? undefined),telegram:createTelegramSink({token:process.env.TELEGRAM_BOT_TOKEN ?? '',chatId:config.approverIds[0]})});
}

