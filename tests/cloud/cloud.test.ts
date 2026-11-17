import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { deploymentPlan, parseCloudArgs, instanceManifest } from '../../deploy/cloud.ts';
import { inspectShutdown, probeBucketAppend, probeGateway, probeGemma, runProbeCli } from '../../deploy/cloud-probes.ts';

const cloud = { project: 'csci-599-hw3', region: 'us-west1', bucket: 'csci-599-hw3-agent-state', image: 'us-west1-docker.pkg.dev/csci-599-hw3/agent/assistant:phase-1', instance: 'a3-assistant' };
test('instance manifest binds secret references and rejects public inference targets and mismatched origins', () => {
  const connection = { publicOrigin: 'https://a3-assistant-533271794884.us-west1.run.app', ollamaHost: '100.66.43.79' };
  const manifest = instanceManifest(cloud, connection);
  const env = manifest.spec.containers[0].env;
  assert.ok(env.some(entry => entry.name === 'GATEWAY_PASSWORD' && 'valueFrom' in entry));
  assert.ok(env.some(entry => entry.name === 'GOOGLE_PIPELINE_FILE' && entry.value === '/run/secrets/google/pipeline.json'));
  assert.ok(manifest.spec.volumes.some(volume => volume.name === 'google' && 'secret' in volume && volume.secret.secretName === 'a3-google-pipeline'));
  assert.ok(manifest.spec.volumes.some(volume => volume.name === 'canaries' && 'secret' in volume && volume.secret.secretName === 'a3-canaries'));
  assert.ok(manifest.spec.containers[0].volumeMounts.some(mount=>mount.name==='canaries'&&mount.mountPath==='/run/secrets/canaries'));
  assert.ok(env.every(entry => entry.name !== 'TAILSCALE_API_KEY'));
  assert.equal('livenessProbe' in manifest.spec.containers[0], false);
  assert.equal(manifest.spec.containers[0].startupProbe.httpGet.path, '/startupz');
  assert.equal(manifest.spec.containers[0].startupProbe.periodSeconds * manifest.spec.containers[0].startupProbe.failureThreshold, 600);
  assert.throws(() => instanceManifest(cloud, { ...connection, publicOrigin: 'https://other.example' }));
  assert.throws(() => instanceManifest(cloud, { ...connection, ollamaHost: '8.8.8.8' }));
});
test('deployment is a print-only manifest plan with scoped resources and required secret provisioning', async () => {
  const parsed = parseCloudArgs(['plan', ...Object.entries(cloud).flatMap(([key, value]) => [`--${key}`, value])]);
  assert.deepEqual(parsed, cloud);
  const plan = deploymentPlan(parsed);
  assert.equal(plan.executed, false);
  const mutations = plan.steps.filter(step => step.executable === 'gcloud' && step.id !== 'verify-instance-flags');
  assert.ok(mutations.every(step => step.argv.slice(0, 3).join(' ') === 'beta run instances'));
  assert.ok(mutations.every(step => step.argv.includes('--project') && step.argv.includes(cloud.project)));
  assert.ok(plan.steps.find(step => step.id === 'deploy')?.blockedBy?.some(reason => reason.includes('F69')));
  assert.equal(plan.secretBindings.valuesPrinted, false);
  assert.equal(JSON.stringify(plan).includes('A3_LOCAL_TEST'), false);
  assert.equal(plan.runtime.cpu, 2);
  assert.equal(plan.runtime.memory, '4Gi');
  assert.throws(() => parseCloudArgs(['apply']));
  assert.throws(() => deploymentPlan({ ...cloud, instance: '--delete' }));
  assert.throws(() => deploymentPlan({ ...cloud, image: 'unrelated/image:latest' }));
  assert.throws(() => parseCloudArgs(['plan', '--project', cloud.project, '--project', cloud.project]));
  assert.equal((await runProbeCli([])).executed, false);
  await assert.rejects(runProbeCli(['run', '--probe', 'bucket', '--bucket-dir', '/no-effect']));
});

test('append probe checks new writer process visibility after each append and removes only its synthetic file', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hw3-cloud-append-'));
  try {
    await writeFile(join(root, 'keep.txt'), 'existing object');
    const report = await probeBucketAppend(root, 4);
    assert.equal(report.writes, 4);
    assert.equal(report.separate_writer_processes, 4);
    assert.equal(report.outcome, 'ok');
    assert.deepEqual(await readdir(root), ['keep.txt']);
    assert.equal(await readFile(join(root, 'keep.txt'), 'utf8'), 'existing object');
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('Gemma probe requires successful inference, records response model, and rejects redirects and other model families', async () => {
  let result: any = { model: 'gemma4:e4b', done: true, message: { content: 'LOCAL_OK' } };
  let redirect = false;
  let request: any;
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    request = { path: req.url, body: JSON.parse(body) };
    if (redirect) { res.writeHead(302, { location: 'https://example.invalid' }); res.end(); return; }
    res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(result));
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${(server.address() as any).port}`;
  try {
    const report = await probeGemma({ baseUrl, model: 'gemma4:e4b', timeoutMs: 1000 });
    assert.equal(report.model, 'gemma4:e4b');
    assert.equal(report.simulated, false);
    assert.equal(request.path, '/api/chat');
    assert.equal(request.body.think, false);
    assert.equal(request.body.options.num_ctx, 29000);
    assert.equal(JSON.stringify(report).includes('LOCAL_OK'), false);
    result = { model: 'other:model', message: { content: 'LOCAL_OK' } };
    await assert.rejects(probeGemma({ baseUrl, model: 'gemma4:e4b' }), /model identity/);
    redirect = true;
    await assert.rejects(probeGemma({ baseUrl, model: 'gemma4:e4b' }));
    await assert.rejects(probeGemma({ baseUrl: 'https://example.invalid', model: 'gemma4:e4b' }), /origin/);
  } finally { server.closeAllConnections(); await new Promise<void>(done => server.close(() => done())); }
});

test('SIGTERM inspector refuses stale receipts, path traversal, and incomplete snapshots', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hw3-cloud-flush-'));
  const bootId = 'boot-1';
  const stopRequestedAt = '2026-11-01T08:00:00.000Z';
  const snapshot = join(root, 'snapshots', 'one');
  const logs = join(root, 'logs', bootId, 'export-one');
  const receiptPath = join(root, 'logs', bootId, 'shutdown.json');
  const receipt = { v: 1, event: 'shutdown_complete', boot_id: bootId, ts: '2026-11-01T08:00:02.000Z', snapshot_path: 'snapshots/one', logs_path: 'logs/boot-1/export-one' };
  try {
    await mkdir(snapshot, { recursive: true }); await mkdir(logs, { recursive: true });
    await writeFile(join(logs, 'openclaw-2026-11-01.log'), 'synthetic exported log');
    const database = Buffer.from('synthetic snapshot bytes');
    await mkdir(join(snapshot, 'state'));
    await writeFile(join(snapshot, 'state', 'openclaw.sqlite'), database);
    const manifest = JSON.stringify({ v: 1, boot_id: bootId, created_at: '2026-11-01T08:00:01.000Z', files: [{ path: 'state/openclaw.sqlite', sha256: createHash('sha256').update(database).digest('hex'), bytes: database.length }] });
    await writeFile(join(snapshot, 'manifest.json'), manifest);
    await writeFile(join(snapshot, 'complete.json'), JSON.stringify({ manifest_sha256: createHash('sha256').update(manifest).digest('hex') }));
    await writeFile(receiptPath, JSON.stringify(receipt));
    const report = await inspectShutdown({ bucketDir: root, bootId, stopRequestedAt });
    assert.equal(report.elapsed_ms, 2000);
    await writeFile(receiptPath, JSON.stringify({ ...receipt, boot_id: 'wrong' }));
    await assert.rejects(inspectShutdown({ bucketDir: root, bootId, stopRequestedAt }), /stale/);
    await writeFile(receiptPath, JSON.stringify({ ...receipt, ts: '2026-11-01T07:59:00.000Z' }));
    await assert.rejects(inspectShutdown({ bucketDir: root, bootId, stopRequestedAt }), /stale/);
    await writeFile(receiptPath, JSON.stringify({ ...receipt, snapshot_path: 'snapshots/../../outside' }));
    await assert.rejects(inspectShutdown({ bucketDir: root, bootId, stopRequestedAt }), /path/i);
    await writeFile(receiptPath, JSON.stringify(receipt));
    await writeFile(join(snapshot, 'state', 'openclaw.sqlite'), 'corrupt');
    await assert.rejects(inspectShutdown({ bucketDir: root, bootId, stopRequestedAt }), /checksum/);
    await writeFile(join(snapshot, 'state', 'openclaw.sqlite'), database);
    await rm(logs, {recursive:true,force:true});
    await assert.rejects(inspectShutdown({ bucketDir: root, bootId, stopRequestedAt }));
    await writeFile(join(snapshot, 'complete.json'), '{}');
    await assert.rejects(inspectShutdown({ bucketDir: root, bootId, stopRequestedAt }), /incomplete/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('gateway probe observes health and WebSocket upgrade without claiming authenticated pairing', async () => {
  const server = createServer((_req, res) => { res.writeHead(200); res.end('{}'); });
  const upgraded = new Set<any>();
  server.on('upgrade', (req, socket) => {
    upgraded.add(socket); socket.on('close', () => upgraded.delete(socket));
    const accept = createHash('sha1').update(String(req.headers['sec-websocket-key']) + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    socket.on('data', () => socket.end(Buffer.from([0x88, 0x00])));
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  try {
    const report = await probeGateway({ baseUrl: `http://127.0.0.1:${(server.address() as any).port}`, timeoutMs: 1000 });
    assert.equal(report.websocket_upgrade, true);
    assert.equal(report.authentication_verified, false);
    assert.equal(report.pairing_verified, false);
    assert.deepEqual(report.health, { '/startupz': 200, '/readyz': 200 });
  } finally {
    for (const socket of upgraded) socket.destroy();
    server.closeAllConnections(); await new Promise<void>(done => server.close(() => done()));
  }
});

test('grader origin reaches the instance as a plain environment value and must be a tailnet HTTPS origin', () => {
  const connection = { publicOrigin: 'https://a3-assistant-533271794884.us-west1.run.app', ollamaHost: '100.66.43.79' };
  const graderOrigin = 'https://a3-agent.tail000000.ts.net';
  const env = instanceManifest(cloud, { ...connection, graderOrigin }).spec.containers[0].env;
  assert.ok(env.some(entry => entry.name === 'GRADER_ORIGIN' && entry.value === graderOrigin));
  assert.ok(instanceManifest(cloud, connection).spec.containers[0].env.every(entry => entry.name !== 'GRADER_ORIGIN'));
  assert.throws(() => instanceManifest(cloud, { ...connection, graderOrigin: 'https://attacker.example' }));
});
