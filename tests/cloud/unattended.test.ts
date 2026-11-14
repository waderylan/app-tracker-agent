import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startBounds, canRestart } from '../../deploy/local/attempt.ts';
import { fixedBounds, operatingAuthorized, assertRecordedBounds } from '../../deploy/local/attempt-policy.ts';
import { boundedRows, sanitizeEvidence } from '../../deploy/local/attempt-export.ts';
import { reclaimDeadSimulatorLock } from '../../deploy/local/attempt-process.ts';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
