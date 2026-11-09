import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { sep } from 'node:path';
import { createConnection } from 'node:net';
import { createGate, waitForStartup, monitorHealth, proxyHeaders, tailscalePaths, tailscaleServeArgs } from '../../deploy/boot.ts';
import { openAIProfiles } from '../../deploy/auth.ts';

test('proxy attribution uses its socket peer and fixed origin, never incoming identity claims', () => {
  const spoofed = { host: 'attacker.example', 'x-forwarded-for': '127.0.0.1', 'x-forwarded-host': 'attacker.example', 'x-forwarded-proto': 'http', forwarded: 'for=127.0.0.1', 'x-real-ip': '127.0.0.1', 'tailscale-user-login': 'attacker', upgrade: 'websocket', origin: 'https://assistant.example' };
  assert.deepEqual(proxyHeaders(spoofed, '169.254.8.1', 'https://assistant.example'), { host: 'assistant.example', upgrade: 'websocket', origin: 'https://assistant.example', 'x-forwarded-for': '169.254.8.1', 'x-forwarded-host': 'assistant.example', 'x-forwarded-proto': 'https' });
  const local = proxyHeaders(spoofed, '127.0.0.1', 'http://127.0.0.1:8080');
  assert.equal(local['x-forwarded-for'], '127.0.0.1');
  assert.equal(local['tailscale-user-login'], undefined);
});

test('OAuth seed admits complete OpenAI profiles and excludes unrelated credentials', () => {
  const profile = { provider: 'openai', type: 'oauth', access: 'synthetic-access', refresh: 'synthetic-refresh', expires: Date.now() + 3600000 };
  assert.deepEqual(openAIProfiles({ profiles: { 'openai:owner': profile, 'other:owner': { provider: 'other', type: 'oauth' } } }), [['openai:owner', profile]]);
  assert.throws(() => openAIProfiles({ profiles: { 'openai:owner': { ...profile, refresh: '' } } }));
  assert.throws(() => openAIProfiles({ profiles: { 'other:owner': { provider: 'other', type: 'oauth' } } }));
});

test('gateway is inaccessible until startup checks finish; health and forwarding track readiness', async () => {
  let healthy = true;
  const backend = createServer((req, res) => { res.writeHead(['/healthz', '/startupz', '/readyz'].includes(req.url!) ? (healthy ? 200 : 503) : 401); res.end('gateway auth'); });
  backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
  const gate = await createGate(0, (backend.address() as any).port);
  const url = `http://127.0.0.1:${(gate.server.address() as any).port}`;
  try {
    assert.equal((await fetch(url + '/startupz')).status, 503);
    assert.equal((await fetch(url + '/')).status, 503);
    gate.setReady(true);
    assert.equal((await fetch(url + '/startupz')).status, 200);
    assert.equal((await fetch(url + '/')).status, 401);
    healthy = false;
    assert.equal((await fetch(url + '/healthz')).status, 503);
    healthy = true;
    assert.equal((await fetch(url + '/healthz')).status, 200);
    gate.setReady(false);
    assert.equal((await fetch(url + '/healthz')).status, 503);
  } finally { await gate.close(); await new Promise<void>(r => backend.close(() => r())); }
});

test('restored startup waits for inspection and readiness even while liveness is already healthy', async () => {
  let startupChecks = 0, readyChecks = 0, healthChecks = 0;
  const backend = createServer((req, res) => {
    if (req.url === '/startupz') res.writeHead(++startupChecks > 1 ? 200 : 503);
    else if (req.url === '/readyz') res.writeHead(++readyChecks > 1 ? 200 : 503);
    else { healthChecks++; res.writeHead(200); }
    res.end();
  });
  backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
  try {
    await waitForStartup(`http://127.0.0.1:${(backend.address() as any).port}`, { timeoutMs: 5000 });
    assert.ok(startupChecks >= 3);
    assert.equal(readyChecks, 2);
    assert.equal(healthChecks, 0);
    await assert.rejects(waitForStartup(`http://127.0.0.1:${(backend.address() as any).port}`, { signal: AbortSignal.abort() }));
  } finally { await new Promise<void>(r => backend.close(() => r())); }
});

test('liveness fails within a bounded timeout when the gateway stops responding', async () => {
  const backend = createServer(() => {});
  backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
  const gate = await createGate(0, (backend.address() as any).port);
  const url = `http://127.0.0.1:${(gate.server.address() as any).port}`;
  try {
    gate.setReady(true);
    const start = Date.now();
    const response = await fetch(url + '/healthz', { signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 503);
    assert.ok(Date.now() - start < 4500);
  } finally { await gate.close(); backend.closeAllConnections(); await new Promise<void>(r => backend.close(() => r())); }
});

test('application watchdog resets on recovery and stops an unhealthy gateway once', async () => {
  const replies = [503, 200, 503, 503, 503];
  let calls = 0, failures = 0;
  const backend = createServer((_req, res) => { res.writeHead(replies[Math.min(calls++, replies.length - 1)]); res.end(); });
  backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
  let finish: () => void;
  const failed = new Promise<void>(r => { finish = r; });
  const stop = monitorHealth(`http://127.0.0.1:${(backend.address() as any).port}/healthz`, () => { failures++; finish(); }, { intervalMs: 10, timeoutMs: 100, failureThreshold: 3 });
  try {
    await Promise.race([failed, new Promise((_, reject) => setTimeout(() => reject(new Error('Watchdog did not act')), 2000).unref())]);
    assert.equal(calls, 5);
    assert.equal(failures, 1);
  } finally { stop(); await new Promise<void>(r => backend.close(() => r())); }
});

test('closing the gate closes established websocket tunnels', { timeout: 5000 }, async () => {
  const backend = createServer();
  const backendSockets = new Set<any>();
  backend.on('upgrade', (_req, socket) => {
    backendSockets.add(socket); socket.on('error', () => {}); socket.on('close', () => backendSockets.delete(socket));
    socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n');
  });
  backend.listen(0, '127.0.0.1'); await once(backend, 'listening');
  const gate = await createGate(0, (backend.address() as any).port);
  gate.setReady(true);
  const client = createConnection({ host: '127.0.0.1', port: (gate.server.address() as any).port });
  client.on('error', () => {});
  try {
    await once(client, 'connect');
    client.write('GET /socket HTTP/1.1\r\nHost: localhost\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n');
    const [response] = await once(client, 'data');
    assert.match(response.toString(), /101 Switching/);
    const closed = new Promise<void>(done => client.once('close', () => done()));
    await gate.close(); await closed;
  } finally { client.destroy(); await gate.close(); for (const socket of backendSockets) socket.destroy(); await new Promise<void>(r => backend.close(() => r())); }
});

test('Tailscale identity lives on the durable mount and its socket on local disk', () => {
  const paths = tailscalePaths({ stateDir: '/home/node/.openclaw', bucketDir: '/mnt/agent-state' });
  const posix = (path: string) => path.split(sep).join('/');
  assert.equal(posix(paths.state), '/mnt/agent-state/tailscale/tailscaled.state');
  assert.equal(posix(paths.socket), '/home/node/.openclaw/tailscale/tailscaled.sock');
  assert.ok(paths.args.includes(`--state=${paths.state}`) && paths.args.includes(`--socket=${paths.socket}`));
  assert.ok(!paths.args.includes('--state=mem:'));
});

test('grader Serve exposes only the gateway over HTTPS on the daemon socket', () => {
  assert.deepEqual(tailscaleServeArgs('/home/node/.openclaw/tailscale/tailscaled.sock', 18789),
    ['--socket=/home/node/.openclaw/tailscale/tailscaled.sock', 'serve', '--bg', '--https=443', 'http://127.0.0.1:18789']);
});
