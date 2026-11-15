import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBounds, canRestart } from '../../deploy/local/attempt.ts';
import { fixedBounds, operatingAuthorized, assertRecordedBounds, nimObservation, summarizeHealth } from '../../deploy/local/attempt-policy.ts';
import { boundedRows, sanitizeEvidence } from '../../deploy/local/attempt-export.ts';
import { reclaimDeadSimulatorLock } from '../../deploy/local/attempt-process.ts';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { boundedProcess } from '../../deploy/local/bounded-process.ts';
import { buildCoverage } from '../../deploy/local/coverage.ts';
import { refreshUnauthorized } from '../../deploy/local/gcloud.ts';

test('explicit single-window authorization preserves failed human admission and immutable bounds through repairs', () => {
  const now = Date.parse('2026-11-14T04:20:00Z');
  const window = { status: 'READY', placement: '2026-11-14T04:00:00Z', admission_verified: false, owner_authorization: { mode: 'single-window-v2', human_checks: 'UNVERIFIED', evidence: 'authorization.json' } };
  const running = startBounds(window, now);
  assert.equal(running.admission_verified, false);
  assert.equal(running.actual_start, new Date(now).toISOString());
  assert.equal(fixedBounds(running).end, now + 172800000);
  assert.equal(canRestart(running, now + 30000), true);
  assert.equal(canRestart(running, now + 172800000), false);
  assert.throws(() => startBounds(running, now + 60000));
  assert.throws(() => fixedBounds({ ...running, planned_end: new Date(now + 172860000).toISOString() }));
  assert.doesNotThrow(() => assertRecordedBounds(running, running));
  assert.throws(() => assertRecordedBounds({ ...running, actual_start: new Date(now + 60000).toISOString(), planned_end: new Date(now + 172860000).toISOString() }, running), /bounds/);
  assert.equal(operatingAuthorized({ ...window, owner_authorization: {} }), false);
});

test('bounded export excludes later recovery and seeded rows without moving the clock', () => {
  const rows = [{ ts: '2026-11-14T04:19:59Z' }, { ts: '2026-11-14T04:20:00Z' }, { timestamp: '2026-11-16T04:20:00Z' }, { ts: '2026-11-16T04:20:01Z' }, { type: 'no-clock' }];
  assert.deepEqual(boundedRows(rows, '2026-11-14T04:20:00Z', '2026-11-16T04:20:00Z'), rows.slice(1, 3));
});

test('shared evidence redacts credentials, real accounts and private transport URLs while preserving synthetic provenance', () => {
  const secret = 'PRIVATE_SECRET_SENTINEL_123456';
  const source = { refresh_token: 'credential', url: 'https://a3-agent.tail123.ts.net/path', host: '100.66.43.79', sender: 'real@example.com', synthetic: 'recruiter@fable.example', detail: secret, nested: [{ password: 'bad' }] };
  const clean = sanitizeEvidence(source, [secret]);
  const text = JSON.stringify(clean);
  for (const value of ['credential', 'tail123', '100.66.43.79', 'real@example.com', secret, 'bad']) assert.ok(!text.includes(value));
  assert.equal(clean.synthetic, 'recruiter@fable.example');
});

test('dead simulator lock is archived without touching delivery identity or progress; live owners retain their lock', () => {
  const state = mkdtempSync(join(tmpdir(), 'a3-v2-lock-'));
  try {
    writeFileSync(join(state, 'run.lock'), JSON.stringify({ pid: 123, ts: '2026-11-14T04:20:00Z' }));
    writeFileSync(join(state, 'state.json'), 'original cursor and identity');
    writeFileSync(join(state, 'delivery.jsonl'), 'completed receipt');
    assert.equal(reclaimDeadSimulatorLock(state, join(state, 'archive'), () => true), null);
    const receipt = reclaimDeadSimulatorLock(state, join(state, 'archive'), () => false)!;
    assert.equal(receipt.prior_pid, 123); assert.ok(existsSync(receipt.archived));
    assert.equal(existsSync(join(state, 'run.lock')), false);
    assert.equal(readFileSync(join(state, 'state.json'), 'utf8'), 'original cursor and identity');
    assert.equal(readFileSync(join(state, 'delivery.jsonl'), 'utf8'), 'completed receipt');
  } finally { rmSync(state, { recursive: true, force: true }); }
});

test('failed native commands retain private stdout/stderr without exposing them in shared error objects', () => {
  const directory = mkdtempSync(join(tmpdir(), 'a3-v2-private-error-')), before = process.env.A3_PROCESS_LOG_DIR;
  process.env.A3_PROCESS_LOG_DIR = directory;
  try {
    assert.throws(() => boundedProcess(process.execPath, ['-e', 'console.log("PRIVATE_STDOUT");console.error("PRIVATE_STDERR");process.exit(3)']), error => !JSON.stringify(error).includes('PRIVATE_'));
    const receipt = JSON.parse(readFileSync(join(directory, readdirSync(directory)[0]), 'utf8'));
    assert.equal(receipt.status, 3); assert.match(receipt.stdout, /PRIVATE_STDOUT/); assert.match(receipt.stderr, /PRIVATE_STDERR/);
  } finally { if (before === undefined) delete process.env.A3_PROCESS_LOG_DIR; else process.env.A3_PROCESS_LOG_DIR = before; rmSync(directory, { recursive: true, force: true }); }
});

test('isolated prep rejection retains failed-call evidence while operational pipeline health passes', () => {
  const poll = { ts: '2026-11-14T05:10:19Z', run_id: 'poll', nim_ok: false, active_flags: ['prep_pending'] };
  const routes = [{ run_id: 'poll', route: 'nim', task: 'prep_queries', outcome: 'invalid_json', ts: poll.ts }];
  const model = nimObservation(poll, routes);
  assert.equal(model.result, 'FAIL'); assert.equal(model.scope, 'feature'); assert.equal(model.detail.failures.length, 1);
  assert.deepEqual(summarizeHealth([{ name: 'production_poll', result: 'PASS' }, model]), { status: 'DEGRADED', pipeline_status: 'HEALTHY', feature_warnings: ['last_nim_pipeline_result'] });
  assert.equal(summarizeHealth([{ name: '/readyz', result: 'FAIL' }, model]).pipeline_status, 'ATTENTION');
});

test('model failures in classification, provider timeouts or missing attribution cannot be hidden as isolated prep rejection', () => {
  const poll = { run_id: 'poll', nim_ok: false, active_flags: ['prep_pending'] };
  for (const routes of [[], [{ run_id: 'other-poll', route: 'nim', task: 'prep_queries', outcome: 'invalid_json' }], [{ run_id: 'poll', route: 'nim', task: 'classify', outcome: 'invalid_json' }], [{ run_id: 'poll', route: 'nim', task: 'prep_queries', outcome: 'timeout' }]]) {
    const model = nimObservation(poll, routes);
    assert.equal(model.scope, 'pipeline'); assert.equal(summarizeHealth([model]).pipeline_status, 'ATTENTION');
  }
});

test('an authorized image change is attributed to its deployment receipt without erasing the poll gap', () => {
  const at='2026-11-14T06:59:00Z';
  const coverage=buildCoverage('2026-11-14T06:40:00Z','2026-11-14T07:10:00Z',{journal:[],reports:[],planned:[],routes:[],lifecycle:[{timestamp:at,jsonPayload:{event:'state_restored',boot_id:'new-image-boot'}}],deployments:[{type:'verified',new_boot_id:'new-image-boot',requested_at:'2026-11-14T06:50:00Z',ready_at:at}]});
  assert.equal(coverage.summary.boot_causes[0].cause,'owner_authorized_deployment');
  assert.equal(coverage.summary.gaps,1);assert.equal(coverage.summary.polls,0);
});

test('a cloud read reacquires the token after 401 and preserves the fresh token for later polling', async () => {
  const used:string[]=[];let renewals=0;
  const read=await refreshUnauthorized('expired',async token=>{used.push(token);return new Response('',{status:token==='expired'?401:200});},()=>{renewals++;return 'fresh';});
  assert.deepEqual(used,['expired','fresh']);assert.equal(renewals,1);assert.equal(read.response.status,200);assert.equal(read.token,'fresh');assert.equal(read.refreshed,true);
});

test('403 is not retried and repeated 401 remains a failure after one token renewal', async () => {
  let renewals=0,calls=0;
  const forbidden=await refreshUnauthorized('token',async()=>new Response('',{status:403}),()=>{renewals++;return 'fresh';});
  assert.equal(forbidden.response.status,403);assert.equal(renewals,0);
  const refused=await refreshUnauthorized('expired',async()=>{calls++;return new Response('',{status:401});},()=>{renewals++;return 'fresh';});
  assert.equal(refused.response.status,401);assert.equal(calls,2);assert.equal(renewals,1);
});
