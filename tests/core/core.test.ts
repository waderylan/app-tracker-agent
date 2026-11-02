import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clock, localDate } from '../../pipeline/src/core/clock.ts';
import { jsonl } from '../../pipeline/src/core/jsonl.ts';

test('replay time, invalid clock and Los Angeles midnight across daylight saving', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hw3-clock-'));
  const file = join(root, 'clock');
  assert.ok(Math.abs(clock('').now().getTime() - Date.now()) < 1000);
  await writeFile(file, '2026-11-01T08:00:00.000Z');
  assert.equal(clock(file).now().toISOString(), '2026-11-01T08:00:00.000Z');
  assert.equal(localDate('2026-11-01T06:59:59Z'), '2026-10-31');
  assert.equal(localDate('2026-11-01T07:00:00Z'), '2026-11-01');
  assert.equal(localDate('2026-11-02T07:59:59Z'), '2026-11-01');
  assert.equal(localDate('2026-11-02T08:00:00Z'), '2026-11-02');
  await writeFile(file, 'bad');
  assert.throws(() => clock(file).now());
});

test('concurrent appends preserve order; streams and days merge by time; corrupt input fails closed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hw3-jsonl-'));
  const store = jsonl(root);
  const entry = (index: number) => ({ v: 1, ts: '2026-11-01T08:00:00.000Z', type: 'ledger', email_id: index.toString(16).padStart(16, '0'), state: 'done', reason: null, run_id: String(index) });
  await Promise.all(Array.from({ length: 200 }, (_, i) => store.append('ledger', entry(i))));
  assert.deepEqual((await store.readAll(['ledger'])).map(e => e.run_id), Array.from({ length: 200 }, (_, i) => String(i)));
  await store.append('ledger', { ...entry(201), ts: '2026-10-31T08:00:00.000Z' });
  await store.append('recap', { v: 1, ts: '2026-11-02T08:00:00.000Z', type: 'recap_sent', date: '2026-11-02', telegram_message_ids: ['1'] });
  const rows = await store.readAll(['ledger', 'recap']);
  assert.equal(rows.length, 202);
  assert.equal(rows[0].run_id, '201');
  assert.equal(rows.at(-1).type, 'recap_sent');
  assert.equal((await store.readAll(['ledger'], { until: '2026-10-31T23:59:59Z' })).length, 1);
  assert.throws(() => store.append('../escape' as any, entry(1)));
  const file = join(root, 'ledger-2026-11-01.jsonl');
  await writeFile(file, (await readFile(file, 'utf8')) + '{');
  await assert.rejects(store.readAll(['ledger']), /Incomplete/);
});
