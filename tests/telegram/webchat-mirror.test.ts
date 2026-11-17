import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mirrorToWebChat } from '../../pipeline/src/adapters/webchat.ts';
import { TelegramSendError } from '../../pipeline/src/adapters/telegram.ts';

test('a delivered Telegram message is mirrored to the web chat with the same text', async () => {
  const sent: string[] = [], injected: string[] = [];
  const sink = mirrorToWebChat({ async send(text) { sent.push(text); return '41'; } }, async text => { injected.push(text); });
  assert.equal(await sink.send('Meeting in 25 minutes: Interview', 'meeting:1'), '41');
  assert.deepEqual(sent, ['Meeting in 25 minutes: Interview']);
  assert.deepEqual(injected, sent);
});

test('an injector failure neither fails nor repeats the Telegram send', async () => {
  let sends = 0;
  const sink = mirrorToWebChat({ async send() { sends++; return '42'; } }, async () => { throw new Error('Gateway transport failed'); });
  assert.equal(await sink.send('New meeting on your calendar', 'meeting:2'), '42');
  assert.equal(sends, 1);
});

test('a failed Telegram send is not mirrored and keeps its error for the caller', async () => {
  let injected = 0;
  const sink = mirrorToWebChat({ async send() { throw new TelegramSendError(429, 3); } }, async () => { injected++; });
  await assert.rejects(sink.send('Deadline in 24 hours', 'deadline:1'), TelegramSendError);
  assert.equal(injected, 0);
});
