import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { makePlan } from '../../simulator/src/plan.ts';
import { readArtifacts } from '../../simulator/src/artifacts.ts';
import { assertTargets, fixtureDelivery, googleDelivery, rfc822 } from '../../simulator/src/delivery.ts';
import { engine } from '../../simulator/src/engine.ts';
import { readLines } from '../../simulator/src/storage.ts';

const targets = { account: 'william@test.example', recipientAccount: 'recruiter@test.example', calendar: 'dedicated-calendar@test.example' };
test('Google import resumes a lost reply by exact Message-ID and refuses duplicate identities', async () => {
  const p=makePlan(),a=await readArtifacts('simulator/data/emails'),event=p.events.find(e=>e.kind==='email')!;
  const stored=new Map<string,string>();let current='',imports=0,lost=true;
  const delivery=googleDelivery(targets,{account:targets.account,calendar:targets.calendar},true,async(args,input)=>{
    assert.ok(args.includes('--gmail-no-send'));assert.equal(args[args.indexOf('--client')+1],'simulator');
    if(args.includes('gmail.users.messages.list')){current=JSON.parse(args[args.indexOf('--params')+1]).q;return {messages:stored.has(current)?[{id:stored.get(current)}]:[]};}
    imports++;assert.match(input!,/Message-ID:/);const id='gmail-'+imports;stored.set(current,id);
    if(lost){lost=false;throw Error('reply lost after server accepted import');}return {messageId:id};
  });
  await assert.rejects(delivery.importMail(event,a.get(event.id)!,'first-run'),/reply lost/);
  assert.equal(await delivery.importMail(event,a.get(event.id)!,'first-run'),'gmail-1');assert.equal(imports,1);
  assert.equal(await delivery.importMail(event,a.get(event.id)!,'next-run'),'gmail-2');assert.equal(imports,2);
  assert.match(current,new RegExp(`${event.id}\\.next-run@simulator\\.example`));
  const duplicate=googleDelivery(targets,{account:targets.account,calendar:targets.calendar},true,async()=>({messages:[{id:'a'},{id:'b'}]}));
  await assert.rejects(duplicate.importMail(event,a.get(event.id)!,'first-run'),/Duplicate simulator/);
});
test('real writes require exact targets; RFC822 preserves source headers and synthetic body', async () => {
  assert.throws(() => googleDelivery(targets, targets, false));
  assert.throws(() => assertTargets(targets, { account: 'personal@example.com', calendar: targets.calendar }));
  assert.throws(() => assertTargets({ ...targets, calendar: 'primary' }, { account: targets.account, calendar: 'primary' }));
  const p = makePlan(), a = await readArtifacts('simulator/data/emails');
  const event = p.events.find(e => e.deliverable)!;
  const text = rfc822(event, a.get(event.id)!, targets, 'testrun');
  assert.ok(text.includes('recruiter@test.example'));
  assert.ok(text.includes(`Message-ID: <${event.id}.testrun@simulator.example>`));
  assert.ok(text.includes('In-Reply-To:'));
  const body = Buffer.from(text.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString();
  assert.match(body, /confirm your graduation/);
  assert.throws(() => rfc822(event, { ...a.get(event.id)!, sender_name: 'bad\nBcc: x' }, targets, 'run'));
});

test('calendar receipt survives interrupted mail delivery; retries and reset remain scoped', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'a3-delivery-'));
  const p = makePlan();
  const event = p.events.find(e => e.calendar?.operation === 'create' && e.kind === 'email')!;
  p.events = [event];
  const a = await readArtifacts('simulator/data/emails');
  const sink = fixtureDelivery(join(dir, 'sink'), targets);
  let fail = true, calendarCalls = 0;
  const delivery = { ...sink, async calendar(e, a) { calendarCalls++; return sink.calendar(e, a); }, async importMail(e, a, run) { if (fail) { fail = false; throw new Error('interrupted'); } return sink.importMail(e, a, run); } };
  const options = { plan: p, artifacts: a, directory: dir, delivery, mode: 'fixture' as const };
  await assert.rejects(() => engine(options).step(p.end), /interrupted/);
  const result = await engine(options).step(p.end);
  assert.equal(result.delivered, 1);
  assert.equal(calendarCalls, 1);
  assert.equal((await engine(options).step(p.end)).delivered, 0);
  assert.equal((await readLines(join(dir, 'delivery.jsonl'))).filter(r => r.type === 'delivery').length, 1);
  const state = JSON.parse(await readFile(join(dir, 'sink/fixture.json'), 'utf8'));
  assert.equal(Object.keys(state.calendar).length, 1);
  await assert.rejects(() => engine(options).reset(false));
  await engine(options).reset(true);
  assert.equal((await readLines(join(dir, 'delivery.jsonl'))).length, 0);
  console.log('FIXTURE_ONLY; this suite performs no real writes; actual account check is in sim-delivery-google.json');
});
