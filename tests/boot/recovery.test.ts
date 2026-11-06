import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assertBucketMount, verifyBucketMount } from '../../deploy/mount.ts';
import { createNetworkRecovery, inspectOllama, type LocalHealth } from '../../deploy/recovery.ts';
import { GemmaProbeError } from '../../deploy/cloud-probes.ts';

test('durable mount validation rejects missing mounts, unrelated filesystems, loose permissions and read-only storage', () => {
  const path = '/mnt/state bucket', encoded = '/mnt/state\\040bucket';
  const info = `101 1 0:70 / ${encoded} rw,nosuid,nodev - fuse.gcsfuse bucket rw,user_id=1000,group_id=1000`;
  const owner = { uid: 1000, mode: 0o40700 };
  assert.doesNotThrow(() => assertBucketMount(path, info, owner, 1000));
  for (const value of ['', info.replace('fuse.gcsfuse', 'ext4'), info.replace('rw,nosuid', 'ro,nosuid'), info.replace('bucket rw,', 'bucket ro,')]) {
    assert.throws(() => assertBucketMount(path, value, owner, 1000));
  }
  assert.throws(() => assertBucketMount(path, info, { ...owner, uid: 0 }, 1000));
  assert.throws(() => assertBucketMount(path, info, { ...owner, mode: 0o40777 }, 1000));
});

test('local mount probe requires an existing directory and removes its test object', async () => {
  const root = await mkdtemp(join(tmpdir(), 'a3-mount-'));
  try {
    await verifyBucketMount(root, true);
    assert.deepEqual(await readdir(root), []);
    await assert.rejects(verifyBucketMount(join(root, 'absent'), true));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('Ollama inspection separates model/HTTP/JSON problems from transport failure', async () => {
  let status = 200, body = JSON.stringify({ models: [{ name: 'gemma4:e4b' }] });
  const server = createServer((_req, res) => { res.writeHead(status); res.end(body); });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  try {
    assert.equal(await inspectOllama(base, 'gemma4:e4b'), 'ok');
    assert.equal(await inspectOllama(base, 'missing'), 'application');
    status = 503; assert.equal(await inspectOllama(base, 'gemma4:e4b'), 'application');
    status = 200; body = '{'; assert.equal(await inspectOllama(base, 'gemma4:e4b'), 'application');
  } finally { await new Promise<void>(done => server.close(() => done())); }
  assert.equal(await inspectOllama(base, 'gemma4:e4b'), 'transport');
});

function rig() {
  let health: LocalHealth = 'transport', online: boolean | undefined = true, now = 0, repairs = 0, inference = 0, restarts = 0;
  const events: string[] = [];
  const options = {
    inspect: async () => health,
    peerOnline: async () => online,
    repair: async () => { repairs++; health = 'ok'; },
    verifyInference: async () => { inference++; },
    restart: () => { restarts++; }, event: async (name: string) => { events.push(name); }, now: () => now,
    pause: async () => {},
  };
  return { options, events, setHealth(value: LocalHealth) { health = value; }, setOnline(value: boolean | undefined) { online = value; }, advance() { now += 3 * 3600000; }, counts: () => ({ repairs, inference, restarts }) };
}
const tick = async (check: () => Promise<void>, count = 3) => { for (let i = 0; i < count; i++) await check(); };

test('recovery confirms a failure, preserves service during one repair and verifies inference', async () => {
  const r = rig(), check = createNetworkRecovery(r.options);
  await tick(check, 2); assert.equal(r.counts().repairs, 0);
  await check(); assert.deepEqual(r.counts(), { repairs: 1, inference: 1, restarts: 0 });
  assert.deepEqual(r.events, ['network_repair_started', 'network_repair_complete']);
  r.setHealth('transport'); await tick(check); assert.equal(r.counts().repairs, 1);
  r.advance(); await check(); assert.equal(r.counts().repairs, 2);
});

test('offline peers, model errors and a successful fresh confirmation do not trigger repair', async () => {
  const r = rig(); r.setOnline(false);
  await tick(createNetworkRecovery(r.options)); assert.equal(r.counts().repairs, 0);
  r.setOnline(true); r.setHealth('application'); await tick(createNetworkRecovery(r.options));
  assert.equal(r.counts().repairs, 0);
  let calls = 0;
  await tick(createNetworkRecovery({ ...r.options, inspect: async () => ++calls < 4 ? 'transport' : 'ok' }));
  assert.equal(r.counts().repairs, 0);
});

test('recovery waits for the restarted connection before certifying real inference', async () => {
  const r = rig();
  let repaired = false, checks = 0, waits = 0;
  await tick(createNetworkRecovery({ ...r.options,
    repair: async () => { repaired = true; },
    inspect: async () => repaired && ++checks >= 4 ? 'ok' : 'transport',
    pause: async () => { waits++; },
  }));
  assert.equal(waits, 3);
  assert.equal(r.counts().inference, 1);
  assert.deepEqual(r.events, ['network_repair_started', 'network_repair_complete']);
});

test('a connection that never returns exhausts a bounded wait and requests one restart', async () => {
  const r = rig(); let waits = 0;
  await tick(createNetworkRecovery({ ...r.options, repair: async () => {}, pause: async () => { waits++; } }), 8);
  assert.equal(waits, 11);
  assert.equal(r.counts().inference, 0);
  assert.equal(r.counts().restarts, 1);
  assert.deepEqual(r.events, ['network_repair_started', 'network_repair_failed']);
});

test('shutdown cancels the reconnect wait without certifying or restarting', async () => {
  const r = rig(), abort = new AbortController();
  await tick(createNetworkRecovery({ ...r.options, signal: abort.signal,
    repair: async () => {}, pause: async () => { abort.abort(); },
  }));
  assert.equal(r.counts().inference, 0);
  assert.equal(r.counts().restarts, 0);
  assert.deepEqual(r.events, ['network_repair_started']);
});

test('failed transport repair requests one graceful fallback; inference errors alone do not', async () => {
  const r = rig();
  const check = createNetworkRecovery({ ...r.options, repair: async () => { throw new Error('synthetic failure'); } });
  await tick(check, 8); assert.equal(r.counts().restarts, 1);
  assert.deepEqual(r.events, ['network_repair_started', 'network_repair_failed']);
  const app = rig();
  await tick(createNetworkRecovery({ ...app.options, verifyInference: async () => { throw new Error('synthetic model failure'); } }));
  assert.equal(app.counts().restarts, 0);
  assert.equal(app.events.at(-1), 'network_repaired_inference_failed');
});

test('recovery excludes overlaps and honors shutdown cancellation', async () => {
  const r = rig(), abort = new AbortController();
  let release!: () => void;
  const waiting = new Promise<void>(done => { release = done; });
  const check = createNetworkRecovery({ ...r.options, signal: abort.signal, repair: async () => { await waiting; } });
  await tick(check, 2);
  const active = check();
  await new Promise(done => setImmediate(done));
  await check(); abort.abort(); release(); await active; await check();
  assert.deepEqual(r.events, ['network_repair_started']);
  assert.equal(r.counts().restarts, 0);
});

test('failed verification retains a safe failure reason without restarting a repaired transport', async () => {
  const r = rig(), events: any[] = [];
  await tick(createNetworkRecovery({ ...r.options, verifyInference: async () => { throw new GemmaProbeError('http', 503); }, event: async (name, detail) => { events.push({ name, ...detail }); } }));
  assert.deepEqual(events.at(-1), { name: 'network_repaired_inference_failed', reason: 'http', status: 503 });
  assert.equal(r.counts().restarts, 0);
});
