import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { recap,briefing } from '../../pipeline/src/reports.ts';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail,scriptedClient, fixtureBodies} from '../fixtures/phase2/models.ts';
import { cloudText } from '../../router/clients.ts';
const weather={async forecast(){return {forecast:[{low:12,high:22,precipitation_chance:10,condition:'clear'}]};}};
test('actual recap covers local-day state, next-day schedule, applied preferences and backlog without cloud non-job text',async()=>{
 const f=await pollFixture([{...fixtureMail,body:fixtureBodies.offer}]);try{
  await f.run();
  f.time.value=new Date('2026-11-03T02:30:00Z');
  await f.store.append('journal',{v:1,ts:'2026-11-02T23:00:00Z',type:'kb_written',kb_id:'k12345',key:'tone',value:'warm'});
  await f.store.append('ledger',{v:1,ts:f.time.now().toISOString(),type:'ledger',email_id:'0123456789abcdef',state:'pending',reason:'gemma_unreachable',run_id:'pending'});
  await f.options.calendar.create({title:'Tomorrow study block',description:'',start:'2026-11-03T18:00:00Z',end:'2026-11-03T19:00:00Z'});
  const nim=scriptedClient(req=>{assert.doesNotMatch(cloudText(req),/PRIVATE|non-job/);return {text:'Fable sent an offer today.'};});
  const options={...f.options,clients:{...f.options.clients,nim},weather};
  await Promise.all([recap(options),recap(options)]);
  const lines=(await readFile(f.telegramPath,'utf8')).trim().split('\n').map(line=>JSON.parse(line));
  assert.equal((await f.store.readAll(['recap'])).length,1);assert.equal(nim.requests.length,1);
  const text=lines.map(row=>row.text).join('\n');
  for(let i=1;i<=8;i++)assert.ok(text.includes(i+'. '));
  assert.match(text,/Evening recap — 2026-11-02/);assert.match(text,/Tomorrow study block/);assert.match(text,/waiting for laptop: 1/);assert.match(text,/Learned tone: "warm"/);assert.match(text,/offer: Fable/);
  assert.equal((await recap(options)).reason,'already_sent');
  const routing=await f.store.readAll(['routing-recap']);assert.equal(routing[0].task,'brief_job');assert.equal(routing[0].route,'nim');
  await mkdir('evidence/demo',{recursive:true});await writeFile('evidence/demo/replay-recap.txt','Local actual recap; synthetic poll/model responses and Telegram file sink.\n'+text+'\nPASS\n');
  f.time.value=new Date('2026-11-03T15:30:00Z');await briefing(options);
  const following=(await readFile(f.telegramPath,'utf8')).trim().split('\n').map(line=>JSON.parse(line)).filter(row=>row.key.startsWith('briefing:')).map(row=>row.text).join('\n');
  assert.match(following,/10\. New job emails\n- None/);
 }finally{await f.close();}
});
test('seeding cannot send a briefing or recap or create a daily sent marker',async()=>{
 const f=await pollFixture();try{
  const options={...f.options,weather,seeding:true};
  assert.equal((await briefing(options)).reason,'seeding');assert.equal((await recap(options)).reason,'seeding');
  assert.equal((await f.store.readAll(['briefing','recap'])).length,0);
 }finally{await f.close();}
});

test('same-day seed imports and older receipts do not become new daily activity',async()=>{
 const old={...fixtureMail,receivedAt:'2026-10-01T12:00:00.000Z',body:fixtureBodies.offer};
 const f=await pollFixture([old]);try{
  await f.run({seeding:true});
  f.time.value=new Date('2026-11-03T02:30:00Z');
  const record=(await f.store.readAll(['journal'])).find(r=>r.type==='record_created');
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'status_changed',record_id:record.record_id,from:'Offer',to:'Rejected',reason:'label',email_id:null,seeded:true});
  await recap({...f.options,weather});
  const text=(await readFile(f.telegramPath,'utf8')).trim().split('\n').map(line=>JSON.parse(line).text).join('\n');
  assert.match(text,/Applications created: 0/);assert.match(text,/Status changes recorded: 0/);
  assert.doesNotMatch(text,/offer: 1/);assert.match(text,/Applications: 1/);
 }finally{await f.close();}
});
