import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { makePlan } from '../../simulator/src/plan.ts';
import { readArtifacts } from '../../simulator/src/artifacts.ts';
import { digest, fingerprint } from '../../simulator/src/model.ts';
import { runtime } from '../../simulator/src/runtime.ts';
import { readLines } from '../../simulator/src/storage.ts';

test('live CLI refuses unseeded history, pauses backlog, delivers by real time and deduplicates a restart', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'a3-live-cli-'));
  const plan = makePlan();
  const original = { ...plan.events.find(e => e.label === 'application_received')!, planted_case: 'duplicate_confirmation' };
  const base = Date.parse(plan.start);
  plan.showcase = { start: new Date(base + 60_000).toISOString(), end: new Date(base + 68_000).toISOString() };
  plan.end = new Date(base + 120_000).toISOString();
  plan.events = [
    { ...original, id: 'history', at: new Date(base + 30_000).toISOString() },
    { ...original, id: 'due', at: new Date(base + 61_000).toISOString() },
    { ...original, id: 'future', at: new Date(base + 110_000).toISOString() },
  ];
  const source = (await readArtifacts('simulator/data/emails')).get(original.id)!;
  const artifacts = join(directory, 'artifacts');
  const healthDir = join(directory, 'health');
  await mkdir(artifacts); await mkdir(healthDir);
  for (const event of plan.events) await writeFile(join(artifacts, `${event.id}.json`), JSON.stringify({ ...source, event_id: event.id, fingerprint: fingerprint(event) }));
  const planPath = join(directory, 'plan.json');
  await writeFile(planPath, JSON.stringify(plan));
  const healthPath = join(healthDir, 'journal-2026-11-05.jsonl');
  const health = (backlog: number) => writeFile(healthPath, JSON.stringify({ ts: new Date().toISOString(), type: 'poll_summary', pending_backlog: backlog, gemma_ok: true }) + '\n');
  await health(0);
  const showcaseStart = new Date(Date.now() - 2000).toISOString();
  const args = { plan: planPath, artifacts, state: join(directory, 'run'), 'showcase-start': showcaseStart, 'journal-dir': healthDir };
  const command = Object.entries(args).flatMap(([key, value]) => [`--${key}`, value]);
  function cli(extra: string[] = [], onOutput?: (text: string) => void) {
    return new Promise<{ code: number | null; out: string; err: string }>((resolve, reject) => {
      const child = spawn(process.execPath, ['--no-warnings', 'simulator/src/cli.ts', 'live', ...command, ...extra]);
      let out = '', err = '';
      child.stdout.on('data', value => { out += value; onOutput?.(out); });
      child.stderr.on('data', value => { err += value; });
      child.on('error', reject); child.on('exit', code => resolve({ code, out, err }));
    });
  }
  const unseeded = await cli();
  assert.equal(unseeded.code, 1); assert.match(unseeded.err, /history is not fully processed/);
  const app = await runtime(args);
  // Seed the delivery boundary with a local callback; production poll coverage lives in sim-integration.
  const { engine } = await import('../../simulator/src/engine.ts');
  const { fixtureDelivery } = await import('../../simulator/src/delivery.ts');
  const seeded = engine({ plan, artifacts: app.artifacts, directory: app.directory, destination: digest(app.config.targets), delivery: fixtureDelivery(join(app.directory, 'sink'), app.config.targets), pipeline: { async health() { return { pending_backlog: 0 }; }, async poll() {} }, offset: app.offset, mode: 'fixture' });
  assert.equal((await seeded.seed()).seed_complete, true);
  const journalPath = join(app.directory, 'delivery.jsonl');
  const seededJournal = await readFile(journalPath, 'utf8');
  await writeFile(journalPath, '');
  const missingHistory = await cli();
  assert.equal(missingHistory.code, 1); assert.match(missingHistory.err, /refusing a live backfill burst/);
  await writeFile(journalPath, seededJournal);
  const forbiddenClock = await cli(['--clock-file', join(directory, 'forbidden-clock')]);
  assert.equal(forbiddenClock.code, 1); assert.match(forbiddenClock.err, /real time and cloud cron/);
  await health(101);
  let resumed: Promise<void> | undefined;
  const live = await cli([], out => { if (!resumed && out.includes('"paused":true')) resumed = health(0); });
  await resumed;
  assert.equal(live.code, 0, live.err); assert.match(live.out, /"paused":true/); assert.match(live.out, /"delivered":1/);
  const receipts = await readLines(join(app.directory, 'delivery.jsonl'));
  assert.deepEqual(receipts.filter(r => r.type === 'delivery').map(r => r.event_id), ['history', 'due']);
  const due = receipts.find(r => r.event_id === 'due')!;
  assert.ok(Date.parse(due.delivered_at) >= Date.parse(due.planned_at));
  const restarted = await cli(); assert.equal(restarted.code, 0, restarted.err);
  assert.equal((await readLines(join(app.directory, 'delivery.jsonl'))).length, receipts.length);
  const state = JSON.parse(await readFile(join(app.directory, 'state.json'), 'utf8'));
  assert.equal(state.seed_complete, true);
  console.log('LIVE_CLI=PASS; real wall clock, file delivery, external scripted health, native exit 0; no cloud cron or provider accuracy claim');
});
