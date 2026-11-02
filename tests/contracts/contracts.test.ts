import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate } from '../../pipeline/src/core/contracts.ts';
import { emailId, actionId, recordId } from '../../pipeline/src/core/ids.ts';

const fixtures = JSON.parse(readFileSync(new URL('../fixtures/contracts/entries.json', import.meta.url), 'utf8'));
test('stream contracts accept typed fixtures and reject raw-body fields and malformed entries', () => {
  for (const { kind, valid, invalid } of fixtures) {
    assert.doesNotThrow(() => validate(kind, valid), kind);
    assert.throws(() => validate(kind, invalid), undefined, kind);
    for (const key of ['raw', 'html', 'email_body', 'content']) assert.throws(() => validate(kind, { ...valid, [key]: 'private' }), undefined, `${kind}.${key}`);
  }
  const mail = fixtures.find(f => f.kind === 'email_processed').valid;
  assert.throws(() => validate('journal', { ...mail, triage: 'not_job', summary: 'secret' }));
  const action = fixtures.find(f => f.kind === 'draft_created').valid;
  assert.doesNotThrow(() => validate('actions-poll', { ...action, action_id: 'p12345' }));
  assert.throws(() => validate('actions-poll', action));
  assert.doesNotThrow(() => validate('actions-gw', action));
  assert.throws(() => validate('actions-gw', { ...action, action_id: 'p12345' }));
  assert.doesNotThrow(() => validate('actions-gw', { v: 1, ts: action.ts, type: 'draft_approved', action_id: 'p12345' }));
});
test('Message-ID normalization is stable and generated IDs fit stream contracts', () => {
  assert.equal(emailId('<ABC@EXAMPLE.COM>'), emailId('abc@example.com'));
  assert.equal(emailId('abc@example.com'), '9eceb13483d7f187');
  assert.equal(emailId('<test@example.com>'), '973dfe463ec85785');
  assert.equal(emailId('<a>'), 'ca978112ca1bbdca');
  assert.match(actionId('g'), /^g[0-9a-hjkmnp-tv-z]{5}$/);
  assert.match(recordId(), /^r[0-9a-hjkmnp-tv-z]{6}$/);
});
