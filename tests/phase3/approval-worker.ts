import { readFile,appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createFixtureSources } from '../../pipeline/src/adapters/sources.ts';
import { createFileTelegramSink } from '../../pipeline/src/adapters/telegram.ts';
import { createService } from '../../plugin/service.ts';
const data=JSON.parse(await readFile(process.argv[2],'utf8')),clock={now:()=>new Date(data.now)};
const sources=createFixtureSources(data.messages);
const service=createService({config:data.config,...sources,clock,telegram:createFileTelegramSink(join(data.config.paths.stateDir,'worker-notices.jsonl'),{clock}),writes:{async send(){
 if(process.argv[3]==='crash')process.exit(0);
 await appendFile(join(data.config.paths.stateDir,'worker-effects.jsonl'),'effect\n',{mode:0o600});
 await new Promise(r=>setTimeout(r,100));
 return 'recorded-child-effect';
}}});
try{console.log(await service.command('approve',{channel:'telegram',senderId:data.config.approverIds[0],isAuthorizedSender:true,args:data.actionId}));}
catch{console.log('Refused or busy');}
