import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { makePlan } from '../../simulator/src/plan.ts';
import { readArtifacts } from '../../simulator/src/artifacts.ts';
import { fixtureDelivery } from '../../simulator/src/delivery.ts';
import { engine } from '../../simulator/src/engine.ts';
import { readLines } from '../../simulator/src/storage.ts';

const targets = { account: 'william@test.example', recipientAccount: 'recruiter@test.example', calendar: 'calendar@test.example' };
test('local replay dispatches scheduled jobs at their clock times, pauses and resumes backlog', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'a3-replay-'));
  const plan = makePlan(); plan.events = [];
  const calls: any[] = []; let backlog = 0;
  const pipeline = { async health() { return { pending_backlog: backlog }; }, async poll(o) { calls.push(o); }, async briefing(at) { calls.push({ job: 'briefing', at }); }, async recap(at) { calls.push({ job: 'recap', at }); } };
  const replay = engine({ plan, artifacts: new Map(), directory: dir, delivery: fixtureDelivery(join(dir, 'sink'), targets), pipeline, mode: 'fixture', clockFile: join(dir, 'clock'), backlogLimit: 2 });
  const end = '2026-09-15T02:00:00.000Z';
  await replay.advance(end, 10);
  assert.deepEqual(calls.filter(x => x.job), [{ job: 'briefing', at: '2026-09-14T14:30:00.000Z' }, { job: 'recap', at: '2026-09-15T01:30:00.000Z' }]);
  assert.equal((await readFile(join(dir, 'clock'), 'utf8')).trim(), end);
  backlog = 3;
  const paused = await replay.advance('2026-09-15T02:10:00.000Z');
  assert.equal(paused.paused, true);
  assert.equal((await replay.state()).cursor, end);
  backlog = 0;
  assert.equal((await replay.advance('2026-09-15T02:10:00.000Z')).paused, false);
  await assert.rejects(() => replay.advance(plan.start), /Invalid replay target/);
});

test('seeding suppresses actions and requires a pipeline; no fixture accuracy is presented as a real replay', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'a3-seed-'));
  const plan = makePlan(); plan.events = plan.events.filter(e => e.app === 'a0006');
  const artifacts = await readArtifacts('simulator/data/emails');
  let flags: any;
  const pipeline = { async health() { return { pending_backlog: 0 }; }, async poll(o) { flags = o; }, async briefing() { throw new Error('must be suppressed'); }, async recap() { throw new Error('must be suppressed'); } };
  const base = { plan, artifacts, directory: dir, delivery: fixtureDelivery(join(dir, 'sink'), targets), mode: 'fixture' as const, clockFile: join(dir, 'clock') };
  await assert.rejects(() => engine(base).seed(), /real local pipeline/);
  await engine({ ...base, pipeline }).seed();
  assert.equal(flags.seeding, true);
  for (const key of ['notifications', 'proposals', 'prep', 'search']) assert.equal(flags[key], false);
  console.log('Replay/seed contract checked with fixture callbacks; actual Phase 2 wiring is checked in sim-integration');
});

test('the complete saved scenario delivers once and calendar cancellations and reschedules persist', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'a3-full-scenario-'));
  const plan = makePlan();
  const core = engine({ plan, artifacts: await readArtifacts('simulator/data/emails'), directory: dir, delivery: fixtureDelivery(join(dir, 'sink'), targets), mode: 'fixture' });
  const first = await core.step(plan.end);
  assert.equal(first.delivered, plan.events.length);
  assert.equal((await core.step(plan.end)).delivered, 0);
  const receipts = (await readLines(join(dir, 'delivery.jsonl'))).filter(r => r.type === 'delivery');
  assert.equal(receipts.filter(r => r.email_id).length, 452);
  const sink = JSON.parse(await readFile(join(dir, 'sink/fixture.json'), 'utf8'));
  assert.equal(Object.keys(sink.mail).length, 452);
  const cancellation = receipts.find(r => r.planted_case === 'final_cancelled_role_filled');
  assert.ok(!sink.calendar[cancellation.calendar_event_id]);
  const reschedule = receipts.find(r => r.planted_case === 'reschedule');
  assert.equal(sink.calendar[reschedule.calendar_event_id].start, reschedule.true_event_start);
  console.log('FULL_SCENARIO=501 events delivered once to file fixtures; actual assistant processing not claimed');
});
