import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, createConnection } from 'node:net';
import { once } from 'node:events';
import { socksConnect, startForwarder } from '../../deploy/forwarder.ts';

test('forwarder uses SOCKS for the target, preserves payload, and closes both connections', async () => {
  const requested: string[] = [];
  const proxy = createServer(socket => {
    let phase = 0;
    socket.on('data', chunk => {
      if (phase === 0) { assert.deepEqual([...chunk], [5, 1, 0]); socket.write(Buffer.from([5, 0])); phase = 1; }
      else if (phase === 1) { requested.push(chunk.subarray(5, 5 + chunk[4]).toString()); socket.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, 0, 80])); phase = 2; }
      else socket.write(chunk);
    });
  });
  proxy.listen(0, '127.0.0.1'); await once(proxy, 'listening');
  const forwarder = await startForwarder({ targetHost: '100.64.0.1', listenPort: 0, proxyPort: (proxy.address() as any).port });
  try {
    const client = createConnection({ host: '127.0.0.1', port: (forwarder.server.address() as any).port });
    await once(client, 'connect'); client.write('payload');
    const [data] = await once(client, 'data'); assert.equal(data.toString(), 'payload'); assert.deepEqual(requested, ['100.64.0.1']);
    client.destroy();
  } finally { await forwarder.close(); await new Promise<void>(r => proxy.close(() => r())); }
});
test('failed SOCKS negotiation rejects instead of opening a direct fallback connection', async () => {
  const proxy = createServer(socket => socket.once('data', () => socket.end(Buffer.from([5, 255]))));
  proxy.listen(0, '127.0.0.1'); await once(proxy, 'listening');
  try { await assert.rejects(socksConnect('100.64.0.1', 11434, (proxy.address() as any).port), /refused/); }
  finally { await new Promise<void>(r => proxy.close(() => r())); }
});

test('a client reset during SOCKS negotiation closes the late target connection', { timeout: 5000 }, async () => {
  const proxySockets = new Set<any>();
  const proxy = createServer(socket => { proxySockets.add(socket); socket.on('error', () => {}); socket.on('close', () => proxySockets.delete(socket)); });
  proxy.listen(0, '127.0.0.1'); await once(proxy, 'listening');
  const forwarder = await startForwarder({ targetHost: '100.64.0.1', listenPort: 0, proxyPort: (proxy.address() as any).port });
  let client: ReturnType<typeof createConnection> | undefined;
  try {
    const accepted = once(forwarder.server, 'connection');
    const connecting = once(proxy, 'connection');
    client = createConnection({ host: '127.0.0.1', port: (forwarder.server.address() as any).port }); client.on('error', () => {});
    const [inbound] = await accepted;
    const [remote] = await connecting;
    await once(remote, 'data');
    const closedClient = new Promise<void>(done => inbound.once('close', () => done()));
    client.resetAndDestroy(); await closedClient;
    remote.write(Buffer.from([5, 0]));
    await once(remote, 'data');
    const closedRemote = new Promise<void>(done => remote.once('close', () => done()));
    remote.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, 0, 80]));
    await closedRemote;
  } finally { client?.destroy(); await forwarder.close(); for (const socket of proxySockets) socket.destroy(); await new Promise<void>(r => proxy.close(() => r())); }
});

test('shutdown cancels unfinished SOCKS negotiation', { timeout: 5000 }, async () => {
  const proxySockets = new Set<any>();
  const proxy = createServer(socket => { proxySockets.add(socket); socket.on('error', () => {}); socket.on('close', () => proxySockets.delete(socket)); });
  proxy.listen(0, '127.0.0.1'); await once(proxy, 'listening');
  const forwarder = await startForwarder({ targetHost: '100.64.0.1', listenPort: 0, proxyPort: (proxy.address() as any).port });
  const connecting = once(proxy, 'connection');
  const client = createConnection({ host: '127.0.0.1', port: (forwarder.server.address() as any).port }); client.on('error', () => {});
  try {
    const [remote] = await connecting;
    await once(remote, 'data');
    const closed = new Promise<void>(done => remote.once('close', () => done()));
    await forwarder.close(); await closed;
  } finally { client.destroy(); await forwarder.close(); for (const socket of proxySockets) socket.destroy(); await new Promise<void>(r => proxy.close(() => r())); }
});
