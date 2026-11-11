import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryRows } from '../../deploy/local/seed-memory.ts';
import { learnedPreferences, kbActionEntries } from '../../pipeline/src/core/kb.ts';

test('reseed retains original teachings, forgets and cap history without reviving write approvals', () => {
  const first = { type: 'kb_written', kb_id: 'a', key: 'tone', value: 'warm', ts: '2026-11-10T20:00:00Z' };
  const second = { ...first, kb_id: 'b', value: 'formal' };
  const teach = { type: 'kb_proposed', action_id: 'owner-a', kb_id: 'a', key: 'tone', value: 'warm', ts: first.ts };
  const files = {
    'actions-gw-2026-11-10.jsonl': [teach, { type: 'kb_forgotten', action_id: 'owner-forget', kb_id: 'b', ts: first.ts }, { type: 'send_approved', action_id: 'write' }],
    'journal-2026-11-10.jsonl': [first, second, { type: 'kb_removed', kb_id: 'b' }, { type: 'action_folded', action_id: 'owner-a', action_type: 'kb_proposed' }, { type: 'action_folded', action_id: 'write', action_type: 'send_approved' }, { type: 'alert_sent' }],
  };
  const selected = memoryRows(files), rows = selected['journal-2026-11-10.jsonl'];
  assert.deepEqual([...learnedPreferences(rows).keys()], ['a']);
  assert.deepEqual(kbActionEntries(teach, rows), []);
  assert.deepEqual(kbActionEntries({ ...teach, kb_id: 'c' }, rows, 2), []);
  assert.equal(selected['actions-gw-2026-11-10.jsonl'].length, 2);
  assert.equal(rows.some(row => row.type === 'alert_sent' || row.action_id === 'write'), false);
  assert.equal(rows[0], first); // Original timestamp/provenance survives unchanged.
});
