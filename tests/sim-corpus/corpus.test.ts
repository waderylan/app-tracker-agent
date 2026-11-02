import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makePlan } from '../../simulator/src/plan.ts';
import { makeCorpus } from '../../simulator/src/corpus.ts';
import { loadValidated } from '../../simulator/src/artifacts.ts';

test('balanced saved corpus has independent identities, required test coverage and validated artifacts', async () => {
  const { events, rows } = makeCorpus(makePlan());
  const saved = (await readFile('simulator/data/corpus-index.jsonl', 'utf8')).trim().split('\n').map(JSON.parse);
  assert.deepEqual(saved, rows);
  const testRows = rows.filter(r => r.split === 'test');
  for (const label of ['rejection', 'offer', 'invite']) assert.ok(testRows.filter(r => r.true_label === label).length >= 50);
  for (const triage of ['job', 'not_job']) assert.ok(testRows.filter(r => r.true_triage === triage).length >= 50);
  assert.ok(testRows.filter(r => r.true_deadline).length >= 50);
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  const liveIds = new Set(makePlan().events.map(e => e.id));
  assert.ok(rows.every(r => !liveIds.has(r.id)));
  for (const c of ['IT-1', 'IT-2', 'IT-3', 'final_cancelled_role_filled', 'positive_then_silence', 'time_slot_noise']) assert.ok(rows.some(r => r.planted_case === c), c);
  await loadValidated(events, 'simulator/data/corpus', 'simulator/authoring/blocklist.txt');
  assert.throws(() => makeCorpus(makePlan(), 20));
  console.log(`CORPUS=${rows.length}; DEV=${rows.length-testRows.length}; TEST=${testRows.length}; model calls=0`);
});
