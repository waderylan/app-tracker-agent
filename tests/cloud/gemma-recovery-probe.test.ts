import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { probeGemma } from '../../deploy/cloud-probes.ts';

test('recovery verification establishes a fresh connection instead of reusing a pre-repair HTTP socket', async () => {
  const sockets = new Set();
  const server = createServer(async (req, res) => {
    for await (const _ of req) {}
    sockets.add(req.socket);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ model: 'gemma4:e4b', done: true, message: { content: 'LOCAL_OK' } }));
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
    const baseUrl = `http://127.0.0.1:${(server.address() as any).port}`;
    for (let i = 0; i < 3; i++) {
      await probeGemma({ baseUrl, model: 'gemma4:e4b' });
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(sockets.size, 3);
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});

test('recovery inference rejects an incomplete answer and another Gemma tag, and honors cancellation', async () => {
  let mode = 'incomplete';
  const server = createServer(async (req, res) => {
    for await (const _ of req) {}
    if (mode === 'cancel') return;
    res.end(JSON.stringify({ model: mode === 'wrong-model' ? 'gemma4:e2b' : 'gemma4:e4b', done: mode !== 'incomplete', message: { content: 'LOCAL_OK' } }));
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${(server.address() as any).port}`;
  try {
    await assert.rejects(probeGemma({ baseUrl, model: 'gemma4:e4b' }));
    mode = 'wrong-model';
    await assert.rejects(probeGemma({ baseUrl, model: 'gemma4:e4b' }));
    mode = 'cancel';
    const abort = new AbortController();
    const pending = probeGemma({ baseUrl, model: 'gemma4:e4b', signal: abort.signal });
    abort.abort();
    await assert.rejects(pending);
  } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});
