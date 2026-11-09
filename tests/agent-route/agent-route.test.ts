import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseRoute, LONG_MIN_CHARS, SIMPLE_MAX_CHARS } from '../../router/agent-route.ts';

// The four requests of the local Gemma video (docs/assignment/Assignment3_local_Gemma.pdf Part 4).
test('video request 1: a simple task goes to local Gemma', () => {
  assert.deepEqual(chooseRoute('What is 12 times 9?', true), { route: 'local', rule: 'simple_task' });
});

test('video request 2: a reasoning task goes to the cloud model', () => {
  assert.deepEqual(chooseRoute('Explain step by step why the sky is blue.', true), { route: 'cloud', rule: 'reasoning_heavy' });
});

test('video request 3: a private task is held while local Gemma is down (L60)', () => {
  assert.deepEqual(chooseRoute('This is confidential: remind me my locker code is on a sticky note.', false), { route: 'held', rule: 'privacy_local_unavailable' });
});

test('video request 4: a private task goes to local Gemma once it is back', () => {
  assert.deepEqual(chooseRoute('This is confidential: say "back online" in three words.', true), { route: 'local', rule: 'privacy_sensitive' });
});

test('private work never reaches the cloud, whatever its length or wording', () => {
  const longPrivate = 'personal ' + 'x'.repeat(LONG_MIN_CHARS);
  const reasoningPrivate = 'Analyze my medical history step by step.';
  for (const prompt of [longPrivate, reasoningPrivate]) {
    assert.equal(chooseRoute(prompt, true).route, 'local');
    assert.equal(chooseRoute(prompt, false).route, 'held');
  }
});

test('non-private work is answered by the cloud when local Gemma is down', () => {
  assert.deepEqual(chooseRoute('What is 12 times 9?', false), { route: 'cloud', rule: 'simple_task_local_unavailable' });
  assert.equal(chooseRoute('Explain step by step why the sky is blue.', false).route, 'cloud');
});

test('long and medium requests go to the cloud', () => {
  assert.deepEqual(chooseRoute('x'.repeat(LONG_MIN_CHARS), true), { route: 'cloud', rule: 'long_context' });
  assert.deepEqual(chooseRoute('x'.repeat(SIMPLE_MAX_CHARS + 1), true), { route: 'cloud', rule: 'default_cloud' });
});
