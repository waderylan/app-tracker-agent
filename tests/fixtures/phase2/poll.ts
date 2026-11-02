import { mkdtemp,readFile,writeFile,mkdir,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFixtureSources } from '../../../pipeline/src/adapters/sources.ts';
import { createFileTelegramSink } from '../../../pipeline/src/adapters/telegram.ts';
import { jsonl } from '../../../pipeline/src/core/jsonl.ts';
import { poll,type PollOptions } from '../../../pipeline/src/poll.ts';
import { scriptedClient,fixtureMail,fixtureDomains,classification,extraction } from './models.ts';
import type { Mail } from '../../../pipeline/src/core/linking.ts';
import { cloudText } from '../../../router/clients.ts';
import { canaryGuard } from '../../../router/canary.ts';

export async function pollFixture(messages:Mail[]=[fixtureMail],events:any[]=[]){
 const root=await mkdtemp(join(tmpdir(),'p2-poll-')),state=join(root,'state'),bucket=join(root,'bucket'),workspace=join(bucket,'workspace');
 const config=JSON.parse(await readFile(new URL('../../../deploy/runtime.example.json',import.meta.url),'utf8'));
 config.paths={stateDir:state,bucketDir:bucket,workspaceDir:workspace,flagFile:join(state,'simulate-429'),canaryFile:join(state,'canaries.json'),clockFile:null};config.domains=fixtureDomains;
 const time={value:new Date('2026-11-02T18:00:00.000Z'),now(){return new Date(this.value);}};
 const sources=createFixtureSources(messages,events),store=jsonl(bucket),scans:any[]=[];
 const scan=canaryGuard(['PRIVATE_FIXTURE_CANARY'],row=>{scans.push(row);});
 const gemma=scriptedClient(req=>req.task==='triage'?{triage:'not_job'}:req.task==='summary'?{summary:'Synthetic non-job statement.'}:req.task==='extract'?extraction:classification,'fixture-gemma');
 const nim=scriptedClient(async req=>{
  const text=cloudText(req);await scan({text},req.emailId);
  if(req.task==='extract')return {...extraction,role:text.includes('Software Engineer')?'Software Engineer':'AI Engineer'};
  if(text.includes('TECHNICAL_INVITE'))return {...classification,label:'invite',stage:'technical',event_start:'2026-11-05T18:00:00.000Z',event_end:'2026-11-05T19:00:00.000Z'};
  if(text.includes('OFFER_DECISION'))return {...classification,label:'offer',deadline:'2026-11-10T18:00:00.000Z'};
  if(text.includes('REJECTED_APPLICATION'))return {...classification,label:'rejection'};
  return classification;
 },'fixture-nim');
 const telegramPath=join(root,'telegram.jsonl'),telegram=createFileTelegramSink(telegramPath,{clock:time});
 await mkdir(workspace,{recursive:true});await writeFile(join(workspace,'USER.md'),'# USER\n\n## Profile\n\nSynthetic profile.\n\n## Learned\n\n## Preferences\n\nSeed preferences.\n');
 const options:PollOptions={config,...sources,store,clock:time,clients:{gemma,nim},telegram};
 return {root,config,time,store,scans,gemma,nim,telegramPath,options,run:(overrides:Partial<PollOptions>={})=>poll({...options,...overrides}),close:()=>rm(root,{recursive:true,force:true})};
}
