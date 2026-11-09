import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { briefing } from '../../pipeline/src/reports.ts';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail,scriptedClient } from '../fixtures/phase2/models.ts';
import { ModelError,cloudText } from '../../router/clients.ts';
const weather={async forecast(){return {temperature_unit:'F',forecast:[{low:54,high:72,precipitation_chance:10,condition:'clear'}]};}};

test('actual briefing has ten ordered sections, source-time followups, private summaries and only job facts in NIM',async()=>{
 const noise={...fixtureMail,id:'noise',messageId:'<private@bank.example>',from:'Bank <bank@bank.example>',threadId:'noise',body:'PRIVATE_FIXTURE_CANARY'};
 const f=await pollFixture([fixtureMail,noise]);try{
  await f.run({seeding:true});f.time.value=new Date('2026-11-10T15:30:00Z');
  // Recent receipt of this summary is synthetic; its contents stay outside the writer request.
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'email_processed',email_id:'0123456789abcdef',triage:'not_job',triage_route:'gemma',summary:'PRIVATE_SUMMARY_ONLY: statement available.'});
  const records=(await f.run({seeding:true})).records,record=[...records.values()][0];
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'stage_changed',record_id:record.id,stage:'oa',email_id:record.message_ids[0]});
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'deadline_set',record_id:record.id,kind:'oa_expiry',at:'2026-11-11T18:00:00Z',email_id:record.message_ids[0]});
  const nim=scriptedClient(req=>{assert.equal(req.task,'brief_job');assert.doesNotMatch(cloudText(req),/PRIVATE|statement|Bank/);return {text:'Fable has an assessment deadline tomorrow.'};});
  const options={...f.options,clients:{...f.options.clients,nim},weather};
  assert.equal((await briefing(options)).skipped,false);
  const notice=(await readFile(f.telegramPath,'utf8')).trim().split('\n').map(line=>JSON.parse(line)).map(row=>row.text).join('\n');
  for(const title of ['1. Weather',"2. Today's schedule",'3. Free time','4. Deadlines','5. Job update','6. Follow-ups','7. Inbound outreach','8. Other mail','9. Pending approvals','10. New job emails'])assert.ok(notice.includes(title));
  assert.match(notice,/High: 72 °F; low: 54 °F/);
  assert.match(notice,/PRIVATE_SUMMARY_ONLY/);assert.match(notice,/last inbound Nov 02/);assert.equal(nim.requests.length,1);
  assert.equal((await briefing(options)).reason,'already_sent');assert.equal(nim.requests.length,1);
  await mkdir('evidence/demo',{recursive:true});await writeFile('evidence/demo/replay-briefing.txt','Local actual briefing; synthetic poll/model responses and Telegram file sink.\n'+notice+'\nPASS\n');
 }finally{await f.close();}
});

test('weather and NIM failures use truthful fallback; partial delivery resumes without resending acknowledged chunks',async()=>{
 const f=await pollFixture();try{
  await f.run({seeding:true});f.time.value=new Date('2026-11-03T15:30:00Z');
  const record=[...(await f.run({seeding:true})).records.values()][0];
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'stage_changed',record_id:record.id,stage:'oa',email_id:record.message_ids[0]});
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'deadline_set',record_id:record.id,kind:'oa_expiry',at:'2026-11-04T18:00:00Z',email_id:record.message_ids[0]});
  for(let i=0;i<5;i++)await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'email_processed',email_id:i.toString(16).padStart(16,'0'),triage:'not_job',triage_route:'gemma',summary:'x'.repeat(500)});
  for(let i=0;i<3;i++)await f.options.calendar.create({title:'Synthetic long event '+i+' '+ 'y'.repeat(600),description:'',start:'2026-11-03T20:00:00Z',end:'2026-11-03T21:00:00Z'});
  const nim=scriptedClient(()=>{throw new ModelError('429');}),sent:string[]=[],keys:string[]=[];let attempts=0;
  const options={...f.options,clients:{...f.options.clients,nim},weather:{async forecast(){throw Error('synthetic unavailable');}},telegram:{async send(text:string,key:string){if(++attempts===2)throw Error('synthetic transport failure');sent.push(text);keys.push(key);return 'recorded-'+attempts;}}};
  await assert.rejects(briefing(options));assert.equal(sent.length,1);
  assert.equal((await briefing(options)).skipped,false);assert.equal(new Set(keys).size,keys.length);assert.equal(nim.requests.length,1);
  assert.match(sent.join('\n'),/Weather unavailable/);assert.match(sent.join('\n'),/Nearest deadline/);
  assert.equal((await f.store.readAll(['briefing'])).length,1);
 }finally{await f.close();}
});
