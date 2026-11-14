import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureSources,createGogSources,gogExecutor,normalizeGogMail,normalizeGogEvent,zonedMidnight,SourceError } from '../../pipeline/src/adapters/sources.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
const raw={headers:{message_id:'<fixture-a@ats.example>',from:'Fable Talent <fable@ats.example>',subject:'Interview',in_reply_to:'<parent@ats.example>',references:'<old@ats.example> <parent@ats.example>'},message:{threadId:'thread-a',internalDate:String(Date.parse('2026-11-02T12:00:00Z')),payload:{mimeType:'multipart/alternative',parts:[{mimeType:'text/plain',body:{data:Buffer.from('Plain synthetic message').toString('base64url')}},{mimeType:'text/html',body:{data:Buffer.from('<p>HTML synthetic message</p>').toString('base64url')}}]}}};
test('fixtures filter by source time and return isolated memory copies',async()=>{
 const sources=createFixtureSources([fixtureMail]);
 assert.equal((await sources.mail.list('2026-11-02T00:00:00Z')).length,1);
 assert.equal((await sources.mail.list('2026-11-03T00:00:00Z')).length,0);
 const fetched=await sources.mail.get(fixtureMail.id); fetched.body='changed';assert.equal((await sources.mail.get(fixtureMail.id)).body,fixtureMail.body);
 const id=await sources.calendar.create({title:'Fixture event',description:'Synthetic',start:'2026-11-03T12:00:00Z',end:'2026-11-03T13:00:00Z'});
 assert.equal((await sources.calendar.list('2026-11-03T00:00:00Z','2026-11-04T00:00:00Z'))[0].id,id);
});
test('gog normalizes RFC headers and MIME without writing or logging bodies',()=>{
 const mail=normalizeGogMail('gmail-a',raw);
 assert.equal(mail.messageId,'<fixture-a@ats.example>');assert.equal(mail.body,'Plain synthetic message');assert.equal(mail.references!.length,2);
 assert.equal(mail.inReplyTo,'<parent@ats.example>');
 assert.throws(()=>normalizeGogMail('bad',{...raw,headers:{}}),SourceError);
 assert.equal(normalizeGogEvent({status:'cancelled'}),null);
 assert.equal(zonedMidnight('2026-11-01'),'2026-11-01T07:00:00.000Z');
 assert.equal(zonedMidnight('2026-11-02'),'2026-11-02T08:00:00.000Z');
 const allDay=normalizeGogEvent({id:'background',summary:'Study',start:{date:'2026-11-01'},end:{date:'2026-11-02'}})!;
 assert.equal(Date.parse(allDay.end)-Date.parse(allDay.start),25*3600000);
});
test('message and calendar pagination preserve all results and detect repeated tokens',async()=>{
 const calls:string[][]=[];
 const sources=createGogSources({calendarId:'synthetic-calendar',run:async args=>{
  calls.push(args);
  if (args[0]==='calendar') return {events:args.includes('--page')?[]:[{id:'event-a',summary:'Fable interview',start:{dateTime:'2026-11-03T12:00:00Z'},end:{dateTime:'2026-11-03T13:00:00Z'}}],nextPageToken:args.includes('--page')?null:'next-calendar'};
  if (args[1]==='get') return raw;
  const params=JSON.parse(args.at(-1)!);return {messages:params.pageToken?[{id:'gmail-b'}]:[{id:'gmail-a'}],nextPageToken:params.pageToken?null:'next-mail'};
 }});
 assert.deepEqual(await sources.mail.list('2026-11-01T00:00:00Z'),['gmail-a','gmail-b']);
 assert.equal((await sources.mail.get('gmail-a')).body,'Plain synthetic message');
 assert.equal((await sources.calendar.list('2026-11-01T00:00:00Z','2026-11-05T00:00:00Z')).length,1);
 assert.ok(calls[0].includes('gmail.users.messages.list'));assert.ok(calls.every(args=>!args.includes('create')));
 await assert.rejects(()=>sources.calendar.create({title:'denied',description:'',start:'2026-11-03T12:00:00Z',end:'2026-11-03T13:00:00Z'}),(e:any)=>e.kind==='read_only');
 const repeated=createGogSources({calendarId:'fixture',run:async()=>({messages:[],nextPageToken:'repeat'})});
 await assert.rejects(()=>repeated.mail.list('2026-11-01T00:00:00Z'),SourceError);
});
test('the process executor rejects mutation commands before spawning gog',async()=>{
 const run=gogExecutor({account:'fixture@example.com',executable:'must-not-run'});
 await assert.rejects(()=>run(['gmail','send']),(e:any)=>e.kind==='read_only');
 await assert.rejects(()=>run(['calendar','create']),(e:any)=>e.kind==='read_only');
});

test('a complete inbox scan omits Gmail after:0 while incremental scans retain their lower bound',async()=>{
 const queries:string[]=[],source=createGogSources({calendarId:'fixture',run:async args=>{const q=JSON.parse(args.at(-1)!).q;queries.push(q);return {messages:q==='in:inbox'?[{id:'existing-mail'}]:[]};}});
 assert.deepEqual(await source.mail.list('1970-01-01T00:00:00Z'),['existing-mail']);
 await source.mail.list('2026-11-01T00:00:00Z');
 assert.deepEqual(queries,['in:inbox','in:inbox after:1793491199']);
});
test('read-only linked-event lookup normalizes reschedules, missing/cancelled events and source failures',async()=>{
 const calls:string[][]=[];
 let response:any={event:{id:'linked-event',summary:'Fable rescheduled',start:{dateTime:'2027-03-10T10:00:00-08:00'},end:{dateTime:'2027-03-10T11:00:00-08:00'}}};
 const source=createGogSources({calendarId:'fixture-calendar',run:async args=>{calls.push(args);return response;}}).calendar;
 assert.equal((await source.get!('linked-event'))!.start,'2027-03-10T18:00:00.000Z');
 assert.deepEqual(calls[0],['calendar','event','fixture-calendar','linked-event']);
 response=null;assert.equal(await source.get!('linked-event'),null);
 response={event:{status:'cancelled'}};assert.equal(await source.get!('linked-event'),null);
 const unavailable=createGogSources({calendarId:'fixture-calendar',run:async()=>{throw new SourceError('unavailable');}}).calendar;
 await assert.rejects(unavailable.get!('linked-event'),SourceError);
 await assert.rejects(source.get!('--invalid'),SourceError);
 await assert.rejects(source.create({title:'No write',description:'',start:'2027-03-10T18:00:00Z',end:'2027-03-10T19:00:00Z'}),(e:any)=>e.kind==='read_only');
 const fixture=createFixtureSources([],[{id:'linked-event',title:'Fable',description:'',start:'2027-03-10T18:00:00Z',end:'2027-03-10T19:00:00Z'}]).calendar;
 const event=await fixture.get!('linked-event');event!.title='mutated';
 assert.equal((await fixture.get!('linked-event'))!.title,'Fable');assert.equal(await fixture.get!('missing'),null);
});

 test('generic API calls cannot broaden the read-only executor to writes or other methods',async()=>{
 const run=gogExecutor({account:'fixture@example.com',executable:'must-not-run'});
 for(const method of ['gmail.users.messages.send','gmail.users.messages.delete','gmail.users.getProfile']) await assert.rejects(run(['api','call','gmail','v1',method]),(e:any)=>e.kind==='read_only');
 });

test('calendar reads merge the test and primary calendars and linked lookups fall back to primary',async()=>{
 const calls:string[][]=[];
 const event=(id:string,summary:string)=>({id,summary,start:{dateTime:'2026-11-03T12:00:00Z'},end:{dateTime:'2026-11-03T13:00:00Z'}});
 const source=createGogSources({calendarId:'test-calendar',run:async args=>{
  calls.push(args);
  if(args[1]==='events')return {events:args[2]==='primary'?[event('grader-event','Grader meeting'),event('shared','Same event'),{...event('desk','Office'),eventType:'workingLocation'}]:[event('shared','Same event')]};
  return args[2]==='primary'?{event:event(args[3],'Outside invitation')}:null;
 }}).calendar;
 assert.deepEqual((await source.list('2026-11-01T00:00:00Z','2026-11-05T00:00:00Z')).map(e=>e.id),['shared','grader-event']);
 assert.deepEqual(calls.map(args=>args[2]),['test-calendar','primary']);
 assert.equal((await source.get!('outside'))!.title,'Outside invitation');
});
