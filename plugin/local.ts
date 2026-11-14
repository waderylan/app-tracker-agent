import { readFileSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createFixtureSources } from '../pipeline/src/adapters/sources.ts';
import { createFileTelegramSink } from '../pipeline/src/adapters/telegram.ts';
import { clock } from '../pipeline/src/core/clock.ts';
import { createService } from './service.ts';

export function localService(config:any,file:string) {
 if(process.env.A3_LOCAL_TEST!=='1')throw new Error('Local test mode required');
 const data=JSON.parse(readFileSync(file,'utf8')),sources=createFixtureSources(data.messages,data.events ?? []);
 const time=clock(config.paths.clockFile ?? undefined),effects=join(config.paths.stateDir,'phase3-effects.jsonl');
 return createService({config,...sources,clock:time,telegram:createFileTelegramSink(join(config.paths.stateDir,'phase3-notices.jsonl'),{clock:time}),writes:{
  async send(message:any){await appendFile(effects,JSON.stringify({kind:'mail',...message})+'\n',{mode:0o600});return 'recorded-runtime-mail';},
  async draft(message:any){await appendFile(effects,JSON.stringify({kind:'gmail_draft',...message})+'\n',{mode:0o600});return 'recorded-runtime-draft';},
  async deleteDraft(){},
  async create(event:any){const id=await sources.calendar.create(event);await appendFile(effects,JSON.stringify({kind:'calendar',...event})+'\n',{mode:0o600});return id;}
 }});
}
