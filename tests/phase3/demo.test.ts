import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir,writeFile,readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fixture } from './fixture.ts';
import { registerTools } from '../../plugin/definitions.ts';
import { createService } from '../../plugin/service.ts';
import { createWeatherClient } from '../../pipeline/src/adapters/weather.ts';
import { createSearchClient } from '../../pipeline/src/adapters/research.ts';
test('processed synthetic mail flows through actual registry, notices, commands, folds and recorded effects',async()=>{
 const f=await fixture();try{
  const weather=createWeatherClient({stateDir:f.config.paths.stateDir,clock:f.time,fetch:(async()=>new Response(JSON.stringify({daily:{time:['2026-11-02','2026-11-03','2026-11-04','2026-11-05','2026-11-06','2026-11-07','2026-11-08'],temperature_2m_max:Array(7).fill(22),temperature_2m_min:Array(7).fill(12),precipitation_probability_max:Array(7).fill(10),weather_code:Array(7).fill(0)}}))) as any});
  const search=createSearchClient({config:f.config,apiKey:'synthetic',clock:f.time,caller:'plugin',fetch:(async()=>new Response(JSON.stringify({results:[{title:'Python documentation',url:'https://docs.python.org/3/',content:'Synthetic web-derived snippet.',score:1}]}))) as any});
  registerTools({registerTool:t=>f.tools.set(t.name,t),registerCommand:c=>f.commands.set(c.name,c)},()=>createService({...f.options,writes:f.writes,weather,search}));
  const lines=['# Local Phase 3 tool transcript','','- Environment: actual Phase 2 poll with scripted model responses; registered plugin handlers; synthetic source and recording sinks.','- Invocation: scripted local calls. Pinned OpenClaw execution is checked separately by the runtime command.','- External mail/calendar writes and Telegram network sends: zero.','- Inherited classifier/temporal failures remain in reports/routing-eval-50.md.','','~~~text'];
  async function tool(name:string,input:any={}) {const result=await f.tool(name,input);lines.push(name+' '+JSON.stringify(input),JSON.stringify(result));return result;}
  async function command(name:string,args:string) {const result=await f.command(name,args);lines.push(('/'+name+' '+args).trimEnd(),result);return result;}
  const r=(await tool('jobs_list'))[0];await tool('jobs_get',{record_id:r.id});await tool('jobs_stats');
  const mail=(await tool('email_list'))[0];await tool('email_get',{message_ref:mail.message_ref});
  const before={record_id:r.id,to:f.config.allowlist[0],subject:'Reply',body:'Thanks for the update. Best, William'};
  const a=await tool('email_draft',before);assert.match(await command('reject',a.action_id),/Rejected/);
  const kb=await tool('kb_propose',{key:'signoff',value:'Regards, William'});await f.run();
  const user=await readFile(join(f.config.paths.workspaceDir,'USER.md'),'utf8');assert.match(user,/Regards, William/);
  lines.push('Actual poll folded preference into USER.md Learned. Draft author applies that guidance below; no model-quality claim.');
  const b=await tool('email_draft',{...before,body:'Thanks for the update. Regards, William'});
  await command('pending','');assert.match(await command('approve',b.action_id),/Sent/);await command('approve',b.action_id);
  const c=await tool('calendar_propose',{record_id:r.id,title:'Fable technical interview',start:'2026-11-05T18:00:00Z',end:'2026-11-05T19:00:00Z'});
  await command('approve',c.action_id);await tool('calendar_list',{since:'2026-11-05T17:00:00Z',until:'2026-11-06T02:00:00Z'});
  await command('forget',kb.proposal_id);await command('jobstatus',r.id+' Withdrawn');await f.run();
  assert.equal((await tool('jobs_get',{record_id:r.id})).status,'Withdrawn');
  await tool('weather_forecast',{days:1});await tool('research_search',{query:'Python technical interview'});
  assert.equal(f.effects.filter(e=>e.kind==='mail').length,1);assert.equal(f.effects.filter(e=>e.kind==='calendar').length,1);
  lines.push('Recorded effects: one email send, one calendar create. Repeated approval produced no additional effect.','~~~','','PASS');
  await mkdir('evidence/demo',{recursive:true});await writeFile('evidence/demo/local-tool-transcript.md',lines.join('\n')+'\n');
 }finally{await f.close();}
});
