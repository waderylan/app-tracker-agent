import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFileTelegramSink, createTelegramSink, TelegramSendError } from '../../pipeline/src/adapters/telegram.ts';

test('file sink serializes concurrent messages, preserves replay time, and reports failed writes for retry', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hw3-telegram-'));
  try {
    const path = join(root, 'messages.jsonl');
    const sink = createFileTelegramSink(path, { clock: { now: () => new Date('2026-11-01T08:00:00.000Z') } });
    const ids = await Promise.all(Array.from({ length: 50 }, (_, i) => sink.send(`message ${i}`, `alert:${i}`)));
    const rows = (await readFile(path, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
    assert.equal(new Set(ids).size, 50);
    assert.deepEqual(rows.map(row => row.key), Array.from({ length: 50 }, (_, i) => `alert:${i}`));
    assert.deepEqual(rows.map(row => row.message_id), ids);
    assert.ok(rows.every(row => row.ts === '2026-11-01T08:00:00.000Z'));
    const blocked = join(root, 'blocked');
    await writeFile(blocked, 'not a directory');
    const retrySink = createFileTelegramSink(join(blocked, 'messages.jsonl'));
    await assert.rejects(retrySink.send('retry me', 'same-key'));
    await rm(blocked);
    const id = await retrySink.send('retry me', 'same-key');
    const saved = JSON.parse((await readFile(join(blocked, 'messages.jsonl'), 'utf8')).trim());
    assert.equal(saved.message_id, id);
    assert.equal(saved.key, 'same-key');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Bot API sends plain text; rate limits and API failures remain retryable with no success cache', async () => {
  const requests: any[] = [];
  const replies = [
    { status: 429, body: { ok: false, error_code: 429, parameters: { retry_after: 7 } } },
    { status: 200, body: { ok: true, result: { message_id: 101 } } },
    { status: 200, body: { ok: false, error_code: 400, description: 'sensitive value must not escape' } },
    { status: 200, body: { ok: true, result: {} } },
    { status: 200, body: null },
  ];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    requests.push({ path: req.url, method: req.method, body: JSON.parse(Buffer.concat(chunks).toString()) });
    const reply = replies.shift()!;
    res.writeHead(reply.status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(reply.body));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address() as { port: number };
  const sink = createTelegramSink({ token: '123:fake', chatId: '456', baseUrl: `http://127.0.0.1:${address.port}` });
  try {
    await assert.rejects(sink.send('<draft> & review', 'same-key'), (error: any) => error instanceof TelegramSendError && error.status === 429 && error.retryAfterSeconds === 7);
    assert.equal(await sink.send('<draft> & review', 'same-key'), '101');
    await assert.rejects(sink.send('failure', 'key2'), (error: any) => error.status === 400 && !error.message.includes('sensitive'));
    await assert.rejects(sink.send('malformed', 'key3'), TelegramSendError);
    await assert.rejects(sink.send('null body', 'key4'), TelegramSendError);
    assert.deepEqual(requests[0], { path: '/bot123:fake/sendMessage', method: 'POST', body: { chat_id: '456', text: '<draft> & review' } });
    assert.equal(requests.length, 5);
    assert.throws(() => createFileTelegramSink('unused').send('x'.repeat(4097), 'key'));
    await assert.rejects(sink.send(' ', 'key'));
    await assert.rejects(sink.send('valid', ' '));
    assert.equal(requests.length, 5);
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});

test('network timeout is bounded and never exposes a token-bearing URL', async () => {
  const server = createServer(() => {});
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address() as { port: number };
  const sink = createTelegramSink({ token: '123:fake', chatId: '456', baseUrl: `http://127.0.0.1:${address.port}`, timeoutMs: 30 });
  try {
    await assert.rejects(sink.send('timeout', 'key'), (error: any) => error instanceof TelegramSendError && error.message === 'Telegram send failed');
  } finally {
    server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
