import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile,writeFile,access,mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail as mail,classification, fixtureBodies} from '../fixtures/phase2/models.ts';
import { scriptedClient } from '../fixtures/phase2/models.ts';
import { ModelError,createOllamaClient,createNimClient } from '../../router/clients.ts';
import { canaryGuard } from '../../router/canary.ts';
import { createJevClient } from '../../router/jev.ts';
import { modelServer } from '../fixtures/phase2/http.ts';
import { qualification } from '../fixtures/phase2/qualification.ts';
import { createFixtureSources,SourceError } from '../../pipeline/src/adapters/sources.ts';
import { TelegramSendError } from '../../pipeline/src/adapters/telegram.ts';
import { emailId } from '../../pipeline/src/core/ids.ts';
import { validPreference } from '../../pipeline/src/core/kb.ts';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
const later={...mail,id:'gmail-b',messageId:'<fixture-b@ats.example>',receivedAt:'2026-11-02T13:00:00.000Z',subject:'Re: Application for AI Engineer'};
test('complete fixture path keeps privacy, links replies, deduplicates and replays without work',async()=>{
 const invite={...later,id:'invite',messageId:'<invite@ats.example>',subject:'Technical interview',inReplyTo:mail.messageId,body:fixtureBodies.technical};
 const noise={...mail,id:'noise',messageId:'<noise@bank.example>',threadId:'noise',from:'bank@bank.example',body:'PRIVATE_FIXTURE_CANARY raw non-job body',subject:'Synthetic statement'};
 const f=await pollFixture([mail,later,invite,noise]);
 try{
  const result=await f.run();assert.equal(result.summary.pending_backlog,0);assert.equal(result.records.size,1);
  const record=[...result.records.values()][0];assert.equal(record.status,'Interviewing');assert.equal(record.stage,'technical');
  const journal=await f.store.readAll(['journal']),rows=journal.filter(e=>e.type==='email_processed');assert.equal(rows.length,4);
  assert.equal(rows.find(e=>e.email_id===emailId(later.messageId)).duplicate_of,emailId(mail.messageId));
  assert.equal(rows.find(e=>e.email_id===emailId(noise.messageId)).triage,'not_job');
  assert.equal(f.scans.filter(row=>row.hit).length,0);
  assert.ok(!JSON.stringify(await f.store.readAll(['journal','routing-poll','ledger'])).includes('raw non-job body'));
  const calls=f.nim.requests.length+f.gemma.requests.length;await f.run();assert.equal(f.nim.requests.length+f.gemma.requests.length,calls);
  assert.equal((await f.store.readAll(['journal'])).filter(e=>e.type==='email_processed').length,4);
 }finally{await f.close();}
});
test('pending private work retries in bounded batches after local recovery',async()=>{
 const noise={...mail,from:'bank@bank.example',body:'PRIVATE_FIXTURE_CANARY',threadId:'noise'};
 const f=await pollFixture([noise]);
 try{
  const offline=scriptedClient(()=>{throw new ModelError('timeout');});
  const result=await f.run({clients:{nim:f.nim,gemma:offline}});assert.equal(result.summary.pending_backlog,1);assert.equal(result.summary.gemma_ok,false);assert.equal(f.nim.requests.length,0);
  assert.equal((await f.store.readAll(['ledger'])).at(-1).state,'pending');
  assert.equal((await f.run()).summary.pending_backlog,0);assert.equal(f.nim.requests.length,0);
 }finally{await f.close();}
});
test('interrupted offer commits recover missing effects without another model call',async()=>{
 for(const crashType of ['email_processed','status_changed','stage_changed','deadline_set','ledger']){
  const f=await pollFixture();
  try{
   await f.run();
   const offer={...later,id:'offer',messageId:'<offer@ats.example>',subject:'Offer',body:fixtureBodies.offer,inReplyTo:mail.messageId};
   f.options.mail=createFixtureSources([mail,offer]).mail;
   let crashed=false;
   const failing={...f.store,async append(stream:any,row:any){await f.store.append(stream,row);if(!crashed&&row.type===crashType&&(crashType!=='ledger'||row.state==='done')){crashed=true;throw new Error('Injected storage interruption');}}};
   await assert.rejects(()=>f.run({store:failing}),/Injected/);
   const calls=f.nim.requests.length;
   if(crashType!=='ledger'){assert.equal((await f.run()).summary.pending_backlog,1);assert.equal(f.nim.requests.length,calls);}
   f.time.value=new Date('2026-11-02T18:16:00.000Z');
   const result=await f.run();assert.equal(f.nim.requests.length,calls);assert.equal(result.summary.pending_backlog,0);
   const record=[...result.records.values()][0];assert.equal(record.status,'Offer',crashType);assert.equal(record.stage,'offer',crashType);assert.equal(record.deadlines.offer_decision.at,'2026-11-10T18:00:00.000Z');
   const journal=await f.store.readAll(['journal']);
   assert.equal(journal.filter(e=>e.type==='email_processed'&&e.email_id===emailId(offer.messageId)).length,1);
   assert.equal(journal.filter(e=>e.type==='stage_changed'&&e.stage==='offer').length,1);
  }finally{await f.close();}
 }
});
test('batch bound, source-time ghosting, pending actions and a corrupt journal fail safely',async()=>{
 const second={...later,threadId:'thread-b',subject:'Application for Software Engineer',body:'Application for Software Engineer'};
 const f=await pollFixture([mail,second]);
 try{
  const first=await f.run({batchSize:1});assert.equal(first.summary.pending_backlog,1);
  const secondRun=await f.run({batchSize:1});assert.equal(secondRun.summary.pending_backlog,0);
  const journal=await f.store.readAll(['journal']),record=journal.find(e=>e.type==='record_created').record_id;
  const ts=f.time.now().toISOString();
  await f.store.append('actions-poll',{v:1,ts,type:'calendar_proposed',action_id:'p00001',record_id:record,title:'Synthetic interview',start:'2026-11-05T18:00:00.000Z',end:'2026-11-05T19:00:00.000Z',conflicts:[],expires_at:'2026-11-03T18:00:00.000Z'});
  assert.ok((await f.run()).records.get(record).pending.includes('p00001'));
  f.time.value=new Date('2026-11-24T18:00:00Z');assert.equal((await f.run()).records.get(record).status,'Ghosted');
  const history=await f.store.readAll(['journal']);assert.equal(history.filter(e=>e.type==='status_changed'&&e.reason==='ghost_timer'&&e.record_id===record).length,1);
  const broken={...f.store,async readAll(){throw new Error('Incomplete JSONL');}};
  await assert.rejects(()=>f.run({store:broken}),/Incomplete/);await assert.rejects(()=>access(join(f.config.paths.stateDir,'poll.lock')));
 }finally{await f.close();}
});
test('overlap skips writes and stale dead-process lock is recovered',async()=>{
 const f=await pollFixture();
 try{
  let started!:()=>void,release!:()=>void;const waiting=new Promise<void>(resolve=>{release=resolve;}),entered=new Promise<void>(resolve=>{started=resolve;});
  const blocked=scriptedClient(async()=>{started();await waiting;return classification;});
  const first=f.run({clients:{gemma:f.gemma,nim:blocked}});await entered;
  const skipped=await f.run();assert.equal(skipped.skipped,true);release();await first;
  assert.equal((await f.run()).summary.skipped_runs,1);
  await writeFile(join(f.config.paths.stateDir,'poll.lock'),JSON.stringify({token:'stale',pid:2147483647,ts:'2026-11-02T17:00:00Z'}));
  assert.equal((await f.run()).skipped,false);
  await assert.rejects(()=>access(join(f.config.paths.stateDir,'poll.lock')));
 }finally{await f.close();}
});
test('actions and bounded knowledge fold once while preserving other USER sections',async()=>{
 const f=await pollFixture();
 try{
  const first=await f.run(),record=[...first.records.values()][0];const ts=f.time.now().toISOString();
  for(let i=1;i<=6;i++)await f.store.append('actions-gw',{v:1,ts,type:'kb_proposed',action_id:`k0000${i}`,kb_id:`k0000${i}`,key:'tone',value:'warm'});
  await f.store.append('actions-gw',{v:1,ts,type:'kb_forgotten',action_id:'g00001',kb_id:'k00001'});
  await f.store.append('actions-gw',{v:1,ts,type:'status_corrected',action_id:'g00002',record_id:record.id,to:'Withdrawn'});
  const result=await f.run();assert.equal(result.records.get(record.id).status,'Withdrawn');
  const journal=await f.store.readAll(['journal']);assert.equal(journal.filter(e=>e.type==='kb_written').length,5);assert.equal(journal.filter(e=>e.type==='kb_removed').length,1);
  const user=await readFile(join(f.config.paths.workspaceDir,'USER.md'),'utf8');assert.match(user,/Synthetic profile/);assert.match(user,/Seed preferences/);assert.ok(!user.includes('[k00001]'));assert.ok(!user.includes('[k00006]'));
  await f.run();assert.equal((await f.store.readAll(['journal'])).filter(e=>e.type==='kb_written').length,5);
  assert.equal(validPreference('location','bad\nvalue'),false);assert.equal(validPreference('start_window','2027-13'),false);assert.equal(validPreference('signoff','<script>'),false);
 }finally{await f.close();}
});
test('notification failure retries its saved intent next run and source auth failure skips',async()=>{
 const orphan={...mail,subject:'Outcome',body:fixtureBodies.rejection};const f=await pollFixture([orphan]);
 try{
  const result=await f.run({telegram:{async send(){throw new TelegramSendError(503);}}});assert.equal(result.summary.pending_backlog,1);
  const calls=f.nim.requests.length;assert.equal((await f.run()).summary.pending_backlog,0);assert.equal(f.nim.requests.length,calls);
  const notices=(await readFile(f.telegramPath,'utf8')).trim().split('\n').map(line=>JSON.parse(line));assert.equal(notices.length,2);
  assert.equal(notices.filter(row=>row.text.startsWith('Review ')).length,1);assert.equal(notices.filter(row=>row.text.startsWith('rejection:')).length,1);
  const failed=await f.run({mail:{async list(){throw new SourceError('auth');},async get(){throw Error('must not fetch');}}});
  assert.ok(failed.summary.active_flags.includes('mail_auth_failure'));
 }finally{await f.close();}
});
test('complete native-HTTP fixture poll respects privacy and simulated Jev/NIM fallback',async()=>{
 for(const providers of ['', 'jev\n', 'jev\nnim\n']) {
  const noise={...mail,id:'noise-http',messageId:'<noise-http@bank.example>',threadId:'noise',from:'bank@bank.example',subject:'Synthetic statement',body:'PRIVATE_FIXTURE_CANARY non-job contents'};
  const f=await pollFixture([mail,noise]),scans:any[]=[];
  const server=await modelServer((path,payload)=>{
   if(path==='/evaluate')return {status:402};
   let value:any=classification;
   if(path==='/api/chat')value=payload.format.properties.triage?{triage:'not_job'}:payload.format.properties.summary?{summary:'Synthetic statement received.'}:payload.format.properties.company?{company:'Fable',role:'AI Engineer',applied_date:'2026-11-02'}:classification;
   return {body:path==='/api/chat'?{model:'fixture-native-gemma',message:{content:JSON.stringify(value)},prompt_eval_count:11,eval_count:4}:{model:'fixture-native-nim',choices:[{message:{content:JSON.stringify(value)}}],usage:{prompt_tokens:22,completion_tokens:6}}};
  });
  try{
   f.config.jev.gatePassed=true;await mkdir(f.config.paths.stateDir,{recursive:true});if(providers)await writeFile(f.config.paths.flagFile,providers);
   const scan=canaryGuard(['PRIVATE_FIXTURE_CANARY'],row=>{scans.push(row);});
   const clients={gemma:createOllamaClient({baseUrl:server.baseUrl}),nim:createNimClient({apiKey:'fixture',baseUrl:server.baseUrl,scan}),jev:createJevClient({apiKey:'fixture',baseUrl:server.baseUrl,scan})};
   const result=await f.run({clients,jevQualification:qualification});assert.equal(result.summary.pending_backlog,0);assert.equal(result.records.size,1);
   assert.equal([...result.records.values()][0].provisional,providers.includes('nim'));
   assert.ok(server.requests.filter(req=>req.path!=='/api/chat').every(req=>!JSON.stringify(req.payload).includes('PRIVATE_FIXTURE_CANARY')));assert.equal(scans.filter(row=>row.hit).length,0);
   const routing=await f.store.readAll(['routing-poll']);
   if(providers)assert.ok(routing.some(row=>row.route==='jev'&&row.simulated&&row.outcome==='429'));
   if(providers.includes('nim'))assert.ok(routing.some(row=>row.route==='gemma'&&row.provisional&&row.outcome==='ok'));
   const count=server.requests.length;await f.run({clients,jevQualification:qualification});assert.equal(server.requests.length,count);
  }finally{await server.close();await f.close();}
 }
});
test('two processes racing to recover a stale lock retain exactly one writer',{timeout:10000},async()=>{
 const f=await pollFixture();const workers:any[]=[];
 try{
  await mkdir(f.config.paths.stateDir,{recursive:true});
  await writeFile(join(f.config.paths.stateDir,'poll.lock'),JSON.stringify({token:'abandoned',pid:2147483647,ts:'2026-11-02T17:00:00Z'}));
  const claims=await Promise.all([0,1].map(async()=>{
   const child=fork(fileURLToPath(new URL('../fixtures/phase2/lock-worker.ts',import.meta.url)),[f.config.paths.stateDir],{execArgv:[],stdio:['ignore','ignore','ignore','ipc']});workers.push(child);
   const [message]=await once(child,'message');return {child,...message};
  }));
  assert.equal(claims.filter(row=>row.acquired).length,1);
  const owner=claims.find(row=>row.acquired)!;const ended=once(owner.child,'exit');owner.child.send('release');await ended;
  assert.equal((await f.run()).skipped,false);
 }finally{for(const child of workers)if(child.exitCode===null)child.kill();await f.close();}
});
test('a malformed fetched source enters failed state and retries successfully after repair',async()=>{
 const f=await pollFixture();
 try{
  const original=f.options.mail;let gets=0;
  const source={list:original.list,async get(id:string){if(++gets===2)throw new SourceError('invalid');return original.get(id);}};
  assert.equal((await f.run({mail:source})).summary.pending_backlog,1);
  assert.equal((await f.store.readAll(['ledger'])).at(-1).state,'failed');
  assert.equal((await f.run({mail:source})).summary.pending_backlog,0);
  assert.equal((await f.store.readAll(['ledger'])).at(-1).state,'done');
 }finally{await f.close();}
});
test('a poll reads only mail it has not seen, so a large inbox does not exhaust the Gmail quota',async()=>{
 const inbox=Array.from({length:30},(_,index)=>({...mail,id:`bulk-${index}`,messageId:`<bulk-${index}@ats.example>`,threadId:`bulk-${index}`,receivedAt:`2026-11-01T10:${String(index).padStart(2,'0')}:00.000Z`,subject:`Notice ${index}`,body:'Synthetic newsletter'}));
 const f=await pollFixture(inbox);
 try{
  await f.run({batchSize:30});
  const reads:string[]=[],listed:string[]=[],source=f.options.mail;
  const counted={list:async(since:string)=>{listed.push(since);return source.list(since);},get:async(id:string)=>{reads.push(id);return source.get(id);}};
  await f.run({mail:counted});
  assert.deepEqual(reads,[]);
  assert.equal(listed[0],'1970-01-01T00:00:00.000Z');
 }finally{await f.close();}
});


test('newly visible older mail is discovered after a newer message was cached',async()=>{
 const f=await pollFixture();
 try {
  await f.run();
  const older={...mail,id:'late-old',messageId:'<late-old@ats.example>',threadId:'late-old',receivedAt:'2026-10-20T12:00:00Z'};
  f.options.mail=createFixtureSources([mail,older]).mail;
  await f.run(); await f.run();
  const processed=(await f.store.readAll(['journal'])).filter(r=>r.type==='email_processed'&&r.email_id===emailId(older.messageId));
  assert.equal(processed.length,1);
 }finally{await f.close();}
});

test('cold inbox discovery bounds reads, reports undiscovered backlog and resumes after quota failure',async()=>{
 const inbox=Array.from({length:470},(_,i)=>({...mail,id:`cold-${i}`,messageId:`<cold-${i}@bank.example>`,threadId:`cold-${i}`,from:'bank@bank.example',subject:'Statement',body:'Synthetic statement'}));
 const f=await pollFixture(inbox);
 try {
  const source=f.options.mail;let reads=0,fail=true;
  f.options.mail={list:async since=>{if(fail){fail=false;throw new SourceError('unavailable');}return source.list(since);},get:async id=>{reads++;return source.get(id);}};
  const refused=await f.run({seeding:true});assert.ok(refused.summary.active_flags.includes('mail_source_failure'));
  let result=await f.run({seeding:true});assert.ok(reads<=50);assert.equal(result.summary.pending_backlog,445);
  for(let i=0;i<20&&result.summary.pending_backlog;i++){reads=0;result=await f.run({seeding:true});assert.ok(reads<=50);}
  assert.equal(result.summary.pending_backlog,0);
  assert.equal((await f.store.readAll(['journal'])).filter(r=>r.type==='email_processed').length,470);
  reads=0;await f.run({seeding:true});assert.equal(reads,0);
 }finally{await f.close();}
});
