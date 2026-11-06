import { createHash, randomUUID } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { clock } from '../pipeline/src/core/clock.ts';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';

const exec = promisify(execFile);
const now = () => clock().now().toISOString();
const digest = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
const safeBootId = (value: string) => /^[a-zA-Z0-9_-]{1,100}$/.test(value);
function bucketChild(root: string, path: string) {
  if (!path || isAbsolute(path) || path.includes('\\') || path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid bucket-relative path');
  const target = resolve(root, path), rel = relative(resolve(root), target);
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error('Path escapes bucket');
  return target;
}
function origin(value: string, loopbackOnly = false) {
  const url = new URL(value);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/' || (loopbackOnly && !local) || (url.protocol !== 'https:' && !(url.protocol === 'http:' && local))) throw new Error('Invalid probe origin');
  return url;
}

export class GemmaProbeError extends Error {
  reason: 'transport' | 'http' | 'invalid_response' | 'model_identity' | 'incomplete_inference';
  status?: number;
  constructor(reason: GemmaProbeError['reason'], status?: number) {
    super(`Gemma probe failed (${reason}); model identity and completed inference are required`);
    this.reason = reason; this.status = status;
  }
}

export async function probeGemma(options: { baseUrl: string; model: string; timeoutMs?: number; signal?: AbortSignal }) {
  const base = origin(options.baseUrl, true);
  if (!/^gemma4:[a-zA-Z0-9._-]+$/.test(options.model)) throw new Error('A Gemma 4 model tag is required');
  const started = performance.now();
  const signal = options.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(options.timeoutMs ?? 120_000)]) : AbortSignal.timeout(options.timeoutMs ?? 120_000);
  const body: any = await new Promise((resolve, reject) => {
    const request = (base.protocol === 'https:' ? httpsRequest : httpRequest)(new URL('/api/chat', base), {
      method: 'POST', agent: false, signal, headers: { 'content-type': 'application/json' },
    }, response => {
      if (!response.statusCode || response.statusCode < 200 || response.statusCode >= 300) { response.resume(); reject(new GemmaProbeError('http', response.statusCode)); return; }
      const chunks: Buffer[] = [];
      response.on('data', chunk => chunks.push(chunk));
      response.once('error', () => reject(new GemmaProbeError('transport')));
      response.once('end', () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch { reject(new GemmaProbeError('invalid_response')); }
      });
    });
    request.once('error', () => reject(new GemmaProbeError('transport')));
    request.end(JSON.stringify({ model: options.model, messages: [{ role: 'user', content: 'Reply with LOCAL_OK.' }], stream: false, think: false, keep_alive: '10m', options: { num_ctx: 29000, num_predict: 32, temperature: 0 } }));
  });
  if (body.model !== options.model) throw new GemmaProbeError('model_identity');
  if (body.done !== true || typeof body.message?.content !== 'string' || !body.message.content.includes('LOCAL_OK')) throw new GemmaProbeError('incomplete_inference');
  return { v: 1, ts: now(), probe: 'first_gemma_call', route: 'gemma', property: 'availability', outcome: 'ok', simulated: false, requested_model: options.model, model: body.model, endpoint: base.origin, latency_ms: Math.round(performance.now() - started), cloud_location: 'not attested by this probe; preserve instance boot/log context separately' };
}

export async function probeBucketAppend(bucketDir: string, count = 4) {
  if (!isAbsolute(bucketDir) || !Number.isInteger(count) || count < 2 || count > 100) throw new Error('Invalid bucket probe arguments');
  if (!(await stat(bucketDir)).isDirectory()) throw new Error('Bucket mount path is not a directory');
  const path = join(bucketDir, `phase1-append-probe-${randomUUID()}.jsonl`);
  await writeFile(path, '', { flag: 'wx', mode: 0o600 });
  const writer = "const fs=require('node:fs'); fs.appendFileSync(process.argv[1],JSON.stringify({sequence:Number(process.argv[2]),marker:process.argv[3]})+'\\n');";
  const marker = randomUUID();
  try {
    for (let index = 0; index < count; index++) {
      await exec(process.execPath, ['-e', writer, path, String(index), marker], { timeout: 15_000 });
      const raw = await readFile(path, 'utf8');
      if (!raw.endsWith('\n')) throw new Error('Append was not visible as a complete line');
      const rows = raw.trim().split('\n').map(line => JSON.parse(line));
      if (rows.length !== index + 1 || rows.some((row, i) => row.sequence !== i || row.marker !== marker)) throw new Error('Cross-process append visibility or integrity failed');
    }
    return { v: 1, ts: now(), probe: 'bucket_append_visibility', outcome: 'ok', writes: count, separate_writer_processes: count, reader: 'parent process after each writer exits', bucket_dir: resolve(bucketDir), cloud_mount: 'not attested by this probe; inspect deployed mount configuration separately' };
  } finally {
    await rm(path, { force: true });
  }
}

export async function inspectShutdown(options: { bucketDir: string; bootId: string; stopRequestedAt: string }) {
  if (!isAbsolute(options.bucketDir) || !safeBootId(options.bootId) || !Number.isFinite(Date.parse(options.stopRequestedAt))) throw new Error('Invalid shutdown inspection arguments');
  const receipt = JSON.parse(await readFile(bucketChild(options.bucketDir, `logs/${options.bootId}/shutdown.json`), 'utf8'));
  if (receipt.v !== 1 || receipt.event !== 'shutdown_complete' || receipt.boot_id !== options.bootId || !Number.isFinite(Date.parse(receipt.ts)) || Date.parse(receipt.ts) < Date.parse(options.stopRequestedAt)) throw new Error('Missing or stale shutdown receipt');
  if (!receipt.snapshot_path?.startsWith('snapshots/') || !receipt.logs_path?.startsWith(`logs/${options.bootId}/`)) throw new Error('Invalid shutdown artifact locations');
  const snapshot = bucketChild(options.bucketDir, receipt.snapshot_path);
  const logs = bucketChild(options.bucketDir, receipt.logs_path);
  const manifestRaw = await readFile(join(snapshot, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  const complete = JSON.parse(await readFile(join(snapshot, 'complete.json'), 'utf8'));
  if (complete.manifest_sha256 !== digest(manifestRaw) || manifest.boot_id !== options.bootId || !Array.isArray(manifest.files) || !manifest.files.length || !Number.isFinite(Date.parse(manifest.created_at)) || Date.parse(manifest.created_at) < Date.parse(options.stopRequestedAt)) throw new Error('Shutdown snapshot is incomplete, stale, or corrupt');
  const seen = new Set<string>();
  for (const file of manifest.files) {
    if (typeof file.path !== 'string' || seen.has(file.path) || !/^agents\/[a-z0-9][a-z0-9_-]*\/agent\/openclaw-agent\.sqlite$/.test(file.path) && file.path !== 'state/openclaw.sqlite') throw new Error('Invalid shutdown snapshot database path');
    seen.add(file.path);
    const body = await readFile(bucketChild(snapshot, file.path));
    if (body.length !== file.bytes || digest(body) !== file.sha256) throw new Error('Shutdown snapshot database checksum mismatch');
  }
  if (!(await stat(logs)).isDirectory() || !(await readdir(logs)).some(file => /^openclaw-\d{4}-\d{2}-\d{2}\.log(?:\.\d+)?$/.test(file))) throw new Error('Shutdown log export is missing');
  return { v: 1, ts: now(), probe: 'sigterm_flush', outcome: 'ok', boot_id: options.bootId, stop_requested_at: options.stopRequestedAt, shutdown_completed_at: receipt.ts, elapsed_ms: Date.parse(receipt.ts) - Date.parse(options.stopRequestedAt), snapshot_path: receipt.snapshot_path, logs_path: receipt.logs_path, limitation: 'Receipt proves application flush completion; confirm actual Cloud Run SIGTERM and grace period from platform logs' };
}

export async function probeGateway(options: { baseUrl: string; timeoutMs?: number }) {
  const base = origin(options.baseUrl);
  const timeout = options.timeoutMs ?? 10_000;
  const health: Record<string, number> = {};
  for (const path of ['/startupz', '/readyz']) {
    const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(timeout), redirect: 'error' });
    health[path] = response.status;
    await response.body?.cancel();
    if (!response.ok) throw new Error(`Gateway probe ${path}: HTTP ${response.status}`);
  }
  const wsUrl = new URL(base);
  wsUrl.protocol = wsUrl.protocol === 'https:' ? 'wss:' : 'ws:';
  await new Promise<void>((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    const timer = setTimeout(() => { socket.close(); reject(new Error('Gateway WebSocket upgrade timed out')); }, timeout);
    socket.addEventListener('open', () => { clearTimeout(timer); socket.close(); resolve(); }, { once: true });
    socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Gateway WebSocket upgrade failed')); }, { once: true });
  });
  return { v: 1, ts: now(), probe: 'gateway_transport', outcome: 'ok', origin: base.origin, health, websocket_upgrade: true, authentication_verified: false, pairing_verified: false, limitation: 'Upgrade and health only; owner must authenticate and approve a fresh browser pairing' };
}

export function probePlan() {
  return { v: 1, status: 'prepared', executed: false, runRequires: '--execute plus a named probe; no credentials read automatically', modes: { gemma: ['--base-url http://127.0.0.1:11435', '--model gemma4:e4b'], bucket: ['--bucket-dir /mnt/agent-state'], shutdown: ['--bucket-dir /mnt/agent-state', '--boot-id OLD_BOOT_ID', '--stop-requested-at UTC_TIMESTAMP'], gateway: ['--base-url https://INSTANCE_ORIGIN'] }, output: 'Optional --out PATH writes actual probe results only. Run on the instance or preserve independent instance context; local mocks are not cloud evidence.', pending: ['F55: inspect Cloud Logging stdout', 'F57: browser authentication, pairing, trusted proxies, external gateway access', 'F68: platform SIGTERM timestamp and grace period', 'F69: secret delivery and OAuth/keyring bootstrap'] };
}

export async function runProbeCli(args: string[]) {
  if (!args.length || args[0] === 'plan') return probePlan();
  if (args[0] !== 'run' || !args.includes('--execute')) throw new Error('Probe execution requires run --execute');
  const flags: Record<string, string> = {};
  const allowed = new Set(['probe', 'base-url', 'model', 'bucket-dir', 'boot-id', 'stop-requested-at', 'out']);
  for (let i = 1; i < args.length; i++) {
    if (args[i] === '--execute') continue;
    const name = args[i].slice(2), value = args[++i];
    if (!args[i - 1].startsWith('--') || !allowed.has(name) || !value || value.startsWith('--') || flags[name]) throw new Error('Invalid probe argument');
    flags[name] = value;
  }
  let report: unknown;
  if (flags.probe === 'gemma') report = await probeGemma({ baseUrl: flags['base-url'], model: flags.model });
  else if (flags.probe === 'bucket') report = await probeBucketAppend(flags['bucket-dir']);
  else if (flags.probe === 'shutdown') report = await inspectShutdown({ bucketDir: flags['bucket-dir'], bootId: flags['boot-id'], stopRequestedAt: flags['stop-requested-at'] });
  else if (flags.probe === 'gateway') report = await probeGateway({ baseUrl: flags['base-url'] });
  else throw new Error('Unknown probe');
  if (flags.out) {
    await mkdir(dirname(resolve(flags.out)), { recursive: true });
    await writeFile(flags.out, JSON.stringify(report, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
  }
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { process.stdout.write(JSON.stringify(await runProbeCli(process.argv.slice(2)), null, 2) + '\n'); }
  catch (error: any) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
