import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryRows, seedMailRows } from '../../deploy/local/seed-memory.ts';
import { learnedPreferences, kbActionEntries } from '../../pipeline/src/core/kb.ts';
import { pollFixture } from '../fixtures/phase2/poll.ts';
import { fixtureMail } from '../fixtures/phase2/models.ts';
import { emailId } from '../../pipeline/src/core/ids.ts';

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

test('reseed keeps completed discovery receipts without recreating prior scenario records', async () => {
  const prior = await pollFixture([fixtureMail]);
  const fresh = {...fixtureMail,id:'new-gmail',messageId:'<new-placement@simulator.example>',threadId:'new-thread'};
  const next = await pollFixture([fixtureMail,fresh]);
  try {
    await prior.run({seeding:true});
    const files = {'journal-2026-11-02.jsonl':await prior.store.readAll(['journal']),'ledger-2026-11-02.jsonl':await prior.store.readAll(['ledger'])};
    const selected = seedMailRows(files);
    assert.ok(Object.values(selected).flat().every(row=>['mail_seen','ledger'].includes(row.type)));
    for(const row of Object.values(selected).flat()) await next.store.append(row.type==='ledger'?'ledger':'journal',row);
    const get = next.options.mail.get;
    next.options.mail.get = async id => {assert.notEqual(id,fixtureMail.id);return get(id);};
    const result = await next.run({seeding:true});
    assert.equal(result.records.size,1);
    assert.deepEqual([...result.records.values()][0].message_ids,[emailId(fresh.messageId)]);
    const journal = await next.store.readAll(['journal']);
    assert.equal(journal.filter(row=>row.type==='email_processed').length,1);
    assert.equal(journal.some(row=>row.type==='email_processed'&&row.email_id===emailId(fixtureMail.messageId)),false);
  } finally {await prior.close();await next.close();}
});

test('reseed refuses pending prior work instead of inventing completion', () => {
  const row={type:'ledger',email_id:'old',state:'claimed',ts:'2026-11-13T00:00:00Z'};
  assert.throws(()=>seedMailRows({'ledger-2026-11-13.jsonl':[row]}),/incomplete/);
  const done={...row,state:'done',ts:'2026-11-13T00:01:00Z'};
  assert.deepEqual(seedMailRows({'ledger-2026-11-13.jsonl':[row,done]}),{'ledger-2026-11-13.jsonl':[done]});
});
