import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail,scriptedClient,classification,extraction } from '../fixtures/phase2/models.ts';
import { cloudText,ModelError } from '../../router/clients.ts';
import { reduceRecords } from '../../pipeline/src/core/reducer.ts';
import { pendingCalendarProposals } from '../../pipeline/src/calendar.ts';
import { createService } from '../../plugin/service.ts';
import { createFixtureSources } from '../../pipeline/src/adapters/sources.ts';

async function outage(value:any,count=1,source=value) {
 const body=source.label==='invite'?`Fable invites you to an interview. Starts ${source.event_start} and ends ${source.event_end} UTC.`:`Fable is pleased to offer you the AI Engineer position. Decision deadline ${source.deadline} UTC.`;
 const replies=Array.from({length:count},(_,i)=>({...fixtureMail,id:'reply'+i,messageId:`<provisional-${i}@ats.example>`,subject:'Update '+i,receivedAt:`2026-11-02T${String(13+i).padStart(2,'0')}:00:00Z`,body:'PROVISIONAL_REPLY '+body}));
 const f=await pollFixture([fixtureMail,...replies]);
 const gemma=scriptedClient(req=>req.task==='extract'?extraction:value);
 const nim=scriptedClient(req=>{if(cloudText(req).includes('PROVISIONAL_REPLY'))throw new ModelError('429');return req.task==='extract'?extraction:classification;});
 await f.run({clients:{gemma,nim},seeding:true});
 return {...f,outageGemma:gemma};
}
const offer={...classification,label:'offer',deadline:'2026-11-09T18:00:00Z'};

test('new mail cannot header-link to a record removed by a provisional correction',async()=>{
 const f=await pollFixture([{...fixtureMail,body:'Fable is pleased to offer you the AI Engineer position. Decision deadline 2026-11-09T18:00:00Z UTC.'}]);try{
  const nimDown=scriptedClient(()=>{throw new ModelError('429');}),gemma=scriptedClient(req=>req.task==='extract'?extraction:offer);
  const first=await f.run({clients:{gemma,nim:nimDown},seeding:true}),old=[...first.records.keys()][0];assert.ok(old);
  const next={...fixtureMail,id:'new-invite',messageId:'<new-invite@ats.example>',inReplyTo:fixtureMail.messageId,receivedAt:'2026-11-02T18:00:00Z',body:'VALID_INVITE Fable invites you to an interview. Starts 2026-11-05T18:00:00Z and ends 2026-11-05T19:00:00Z UTC.'};
  f.time.value=new Date('2026-11-02T18:01:00Z');
  const nim=scriptedClient(req=>cloudText(req).includes('VALID_INVITE')?{...classification,label:'invite',stage:'technical',event_start:'2026-11-05T18:00:00Z',event_end:'2026-11-05T19:00:00Z'}:{...classification,label:'other_job'});
  const result=await f.run({...createFixtureSources([fixtureMail,next]),clients:{...f.options.clients,nim},seeding:true});
  assert.equal(result.records.size,1);assert.equal(result.records.has(old),false);
  const record=[...result.records.values()][0];assert.equal(record.status,'Interviewing');assert.equal(record.needs_review,true);assert.equal(result.summary.pending_backlog,0);
 }finally{await f.close();}
});
test('NIM-only disagreement removes the provisional offer/deadline, deduplicates tools and preserves the original journal',async()=>{
 const f=await outage(offer);try{
  const before=await f.store.readAll(['journal']);assert.equal([...reduceRecords(before).values()][0].status,'Offer');
  const nim=scriptedClient(req=>{assert.equal(req.task,'classify');return {...classification,label:'other_job'};});
  const result=await f.run({clients:{...f.options.clients,nim},seeding:true});
  const record=[...result.records.values()][0];assert.equal(record.status,'Applied');assert.equal(record.stage,'applied');assert.deepEqual(record.deadlines,{});assert.equal(record.provisional,false);
  const after=await f.store.readAll(['journal']);assert.deepEqual(after.slice(0,before.length),before);assert.equal(after.filter(r=>r.type==='provisional_recheck'&&!r.agreed).length,1);
  const service=createService({...f.options,writes:{}});assert.equal((await service.tool('email_list',{})).length,2);
  await f.run({clients:{...f.options.clients,nim},seeding:true});assert.equal(nim.requests.length,1);
 }finally{await f.close();}
});
test('stage/time corrections invalidate the old poll proposal while retaining later human status corrections',async()=>{
 const f=await outage({...classification,label:'invite',stage:'unknown',event_start:'2026-11-05T18:00:00Z',event_end:'2026-11-05T19:00:00Z'},1,{label:'invite',event_start:'2026-11-05T20:00:00Z',event_end:'2026-11-05T21:00:00Z'});try{
  const legacy=(await f.store.readAll(['journal'])).find(e=>e.type==='email_processed'&&e.provisional);
  await f.store.append('journal',{...legacy,event_start:'2026-11-05T18:00:00.000Z',event_end:'2026-11-05T19:00:00.000Z'});
  const initial=(await f.store.readAll(['journal'])).find(e=>e.type==='record_created');
  await f.store.append('journal',{v:1,ts:f.time.now().toISOString(),type:'prep_cached',record_id:initial.record_id,queries:['Python interview','system design'],notes:'Old-round prep',generated_at:f.time.now().toISOString()});
  assert.equal(reduceRecords(await f.store.readAll(['journal'])).get(initial.record_id).prep.notes,'Old-round prep');
  // Live reconciliation creates the original proposal without another successful model call.
  const oldNim=scriptedClient(()=>{throw new ModelError('429');});await f.run({clients:{...f.options.clients,nim:oldNim}});
  const original=(await f.store.readAll(['actions-poll'])).find(r=>r.type==='calendar_proposed');assert.ok(original);
  const nim=scriptedClient(()=>({...classification,label:'invite',stage:'recruiter_screen',event_start:'2026-11-05T20:00:00Z',event_end:'2026-11-05T21:00:00Z'}));
  const result=await f.run({clients:{...f.options.clients,nim}});const record=[...result.records.values()][0];assert.equal(record.stage,'recruiter_screen');
  assert.equal(record.prep,null,'A revised interview must not reuse prep for its prior stage/time');
  const journal=await f.store.readAll(['journal']),actions=await f.store.readAll(['actions-poll','actions-gw']);
  assert.equal(pendingCalendarProposals(actions,journal,f.time.now()).some(a=>a.action_id===original.action_id),false);
  await f.store.append('actions-gw',{v:1,ts:'2026-11-02T18:00:01Z',type:'status_corrected',action_id:'g12345',record_id:record.id,to:'Withdrawn'});
  f.time.value=new Date('2026-11-02T18:00:02Z');const corrected=await f.run({clients:{...f.options.clients,nim}});assert.equal(corrected.records.get(record.id).status,'Withdrawn');
 }finally{await f.close();}
});

test('rechecking a provisional outreach as an application corrects its origin',async()=>{
 const f=await pollFixture();try{
  const gemma=scriptedClient(req=>req.task==='extract'?extraction:{...classification,label:'outreach'}),down=scriptedClient(()=>{throw new ModelError('429');});
  assert.equal([...(await f.run({clients:{gemma,nim:down},seeding:true})).records.values()][0].origin,'sourced');
  const nim=scriptedClient(()=>classification),record=[...(await f.run({clients:{gemma,nim},seeding:true})).records.values()][0];
  assert.equal(record.origin,'applied');assert.equal(record.provisional,false);
 }finally{await f.close();}
});
test('a revision durable before its audit recovers without another NIM call; rechecks are bounded across polls',async()=>{
 const f=await outage(offer,2);try{
  const nim=scriptedClient(()=>({...classification,label:'other_job'}));let fail=true;
  const store={...f.store,async append(stream:any,row:any){if(fail&&row.type==='provisional_recheck'){fail=false;throw Error('synthetic interrupted audit');}return f.store.append(stream,row);}};
  await assert.rejects(f.run({store,clients:{...f.options.clients,nim},recheckBatchSize:1,seeding:true}));assert.equal(nim.requests.length,1);
  const recovered=await f.run({clients:{...f.options.clients,nim},recheckBatchSize:1,seeding:true});
  assert.equal(nim.requests.length,2);assert.equal([...recovered.records.values()][0].provisional,false);assert.equal((await f.store.readAll(['journal'])).filter(e=>e.type==='provisional_recheck').length,2);
  await f.run({clients:{...f.options.clients,nim},recheckBatchSize:1,seeding:true});assert.equal(nim.requests.length,2);
 }finally{await f.close();}
});
test('corrected replay preserves later real messages and removes a record created solely by a wrong provisional label',async()=>{
 const f=await outage(offer);try{
  const journal=await f.store.readAll(['journal']),original=journal.find(e=>e.type==='email_processed'&&e.provisional),created=journal.find(e=>e.type==='record_created');
  const later={...original,ts:'2026-11-02T18:01:00Z',email_id:'0123456789abcdef',label:'rejection',deadline:null,deadline_kind:null,provisional:false};
  const revision={...original,ts:'2026-11-02T18:02:00Z',label:'other_job',deadline:null,deadline_kind:null,provisional:false};
  const rows=[...journal,later,{v:1,ts:later.ts,type:'status_changed',record_id:created.record_id,from:'Offer',to:'Rejected',reason:'label',email_id:later.email_id},revision];
  assert.equal(reduceRecords(rows).get(created.record_id).status,'Rejected');
  const actions=[{v:1,ts:'2026-11-02T18:03:00Z',type:'status_corrected',action_id:'g12345',record_id:created.record_id,to:'Withdrawn'}];
  assert.equal(reduceRecords(rows,actions).get(created.record_id).status,'Withdrawn');
  assert.equal(reduceRecords([{...created,email_id:original.email_id},original,...journal.filter(e=>['status_changed','stage_changed','deadline_set'].includes(e.type)&&e.email_id===original.email_id),revision]).size,0);
 }finally{await f.close();}
});
