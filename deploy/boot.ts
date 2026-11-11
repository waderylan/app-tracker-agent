import { spawn, execFile, type ChildProcess } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, appendFile, cp, rm, lstat, statfs, realpath, symlink } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { createConnection } from 'node:net';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { clock } from '../pipeline/src/core/clock.ts';
import { loadRuntime, renderConfig, validateOpenClaw, STARTUP_TIMEOUT_MS } from './config.ts';
import { connectGateway, GatewayRpcError, ensureMaintenanceJobs, ensurePipelineJobs, ensureMainSession } from './gateway.ts';
import { startForwarder } from './forwarder.ts';
import { assertEffectiveTools, assertNoBackgroundJobs, assertOpenAIProbe, isolationReport } from './selfcheck.ts';
import { snapshot, restoreLatest, exportLogs } from './persistence.ts';
import { createTelegramSink } from '../pipeline/src/adapters/telegram.ts';
import { probeBucketAppend, probeGemma } from './cloud-probes.ts';
import { bootstrapWorkspace } from './workspace.ts';
import { bootstrapGoogle } from './google.ts';
import { verifyBucketMount } from './mount.ts';
import { createNetworkRecovery, inspectOllama } from './recovery.ts';

const exec = promisify(execFile);

export async function waitForStartup(origin: string, { timeoutMs = STARTUP_TIMEOUT_MS, signal }: { timeoutMs?: number; signal?: AbortSignal } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    signal?.throwIfAborted();
    let ready = true;
    for (const path of ['/startupz', '/readyz']) {
      const timeout = AbortSignal.timeout(2000);
      const response = await fetch(new URL(path, origin), { signal: signal ? AbortSignal.any([signal, timeout]) : timeout }).catch(() => undefined);
      await response?.body?.cancel();
      if (!response?.ok) { ready = false; break; }
    }
    signal?.throwIfAborted();
    if (ready) return;
    await sleep(1000, undefined, { signal });
  }
  throw new Error('Gateway startup inspection/readiness timed out');
}

export function monitorHealth(url: string, unhealthy: () => void, { intervalMs = 30000, timeoutMs = 5000, failureThreshold = 3 } = {}) {
  let failures = 0, checking = false;
  const timer = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      await response.body?.cancel();
      failures = response.ok ? 0 : failures + 1;
    } catch { failures++; }
    finally { checking = false; }
    if (failures >= failureThreshold) { clearInterval(timer); unhealthy(); }
  }, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}

export function tailscalePaths({ stateDir, bucketDir }: { stateDir: string; bucketDir: string }) {
  const socket = join(stateDir, 'tailscale/tailscaled.sock');
  const state = join(bucketDir, 'tailscale/tailscaled.state');
  return { socket, state, args: ['--tun=userspace-networking', '--socks5-server=127.0.0.1:1055', `--state=${state}`, `--socket=${socket}`] };
}

// Grader access (L58): an HTTPS link on the tailnet that opens the gateway chat with no token.
// OpenClaw's own Tailscale Serve (gateway.tailscale.mode "serve") publishes the link and
// identifies each visitor with `tailscale whois` on the default socket path, so that path
// links to the daemon's private socket before the gateway starts. A `tailscale serve` started
// by hand is an ordinary proxy to OpenClaw and does not give tokenless access.
export const WHOIS_SOCKET_LINK = '/var/run/tailscale/tailscaled.sock';

export function proxyHeaders(headers: Record<string, string | string[] | undefined>, peer: string, publicOrigin: string) {
  const clean = Object.fromEntries(Object.entries(headers).filter(([key]) => !/^(forwarded|x-real-ip|x-forwarded-.*|tailscale-.*)$/i.test(key)));
  const origin = new URL(publicOrigin);
  clean.host = origin.host;
  clean['x-forwarded-for'] = peer;
  clean['x-forwarded-proto'] = origin.protocol.slice(0, -1);
  clean['x-forwarded-host'] = origin.host;
  return clean;
}
export async function createGate(port: number, gatewayPort: number, publicOrigin = 'http://127.0.0.1:8080') {
  let ready = false;
  const upgrades = new Set<ReturnType<typeof createConnection>>();
  const server = createServer((req, res) => {
    if (['/startupz', '/healthz', '/readyz'].includes(req.url ?? '')) {
      if (!ready) { res.writeHead(503); res.end('starting'); return; }
      let answered = false;
      const reply = (healthy: boolean) => {
        if (answered || res.destroyed) return;
        answered = true;
        clearTimeout(timer);
        const ok = ready && healthy;
        res.writeHead(ok ? 200 : 503); res.end(ok ? 'ready' : 'unavailable');
      };
      const health = request({ host: '127.0.0.1', port: gatewayPort, path: req.url, method: 'GET', agent: false }, response => {
        response.resume();
        reply(response.statusCode === 200);
      });
      const timer = setTimeout(() => { reply(false); health.destroy(); }, 2000);
      health.on('error', () => reply(false));
      res.once('close', () => { clearTimeout(timer); health.destroy(); });
      health.end(); return;
    }
    if (!ready) { res.writeHead(503); res.end('starting'); return; }
    const upstream = request({ host: '127.0.0.1', port: gatewayPort, path: req.url, method: req.method, headers: proxyHeaders(req.headers, req.socket.remoteAddress!, publicOrigin) }, incoming => { res.writeHead(incoming.statusCode ?? 502, incoming.headers); incoming.pipe(res); });
    upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); }); req.pipe(upstream);
  });
  server.on('upgrade', (req, socket, head) => {
    if (!ready) { socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n'); return; }
    const upstream = createConnection({ host: '127.0.0.1', port: gatewayPort });
    upgrades.add(socket as ReturnType<typeof createConnection>); upgrades.add(upstream);
    upstream.on('connect', () => {
      const headers = proxyHeaders(req.headers, req.socket.remoteAddress!, publicOrigin);
      upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n` + Object.entries(headers).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}\r\n`).join('') + '\r\n');
      if (head.length) upstream.write(head); socket.pipe(upstream); upstream.pipe(socket);
    });
    upstream.on('error', () => socket.destroy()); socket.on('error', () => upstream.destroy());
    socket.on('close', () => { upgrades.delete(socket as ReturnType<typeof createConnection>); upstream.destroy(); });
    upstream.on('close', () => { upgrades.delete(upstream); socket.destroy(); });
  });
  await new Promise<void>((ok, fail) => { server.once('error', fail); server.listen(port, '0.0.0.0', ok); });
  return { server, setReady(value: boolean) { ready = value; }, close: () => new Promise<void>(done => { ready = false; for (const socket of upgrades) socket.destroy(); server.closeAllConnections(); server.close(() => done()); }) };
}

async function stop(child?: ChildProcess): Promise<boolean> {
  if (!child || child.exitCode !== null || child.signalCode !== null) return true;
  const ended = new Promise<void>(r => child.once('exit', () => r()));
  child.kill('SIGTERM');
  let timer: ReturnType<typeof setTimeout>;
  const graceful = await Promise.race([ended.then(() => true), new Promise<boolean>(r => { timer = setTimeout(() => r(false), 15000); })]);
  clearTimeout(timer!);
  if (!graceful) { child.kill('SIGKILL'); await ended; }
  return graceful;
}

export async function runBoot(env = process.env) {
  const runtime = loadRuntime(env.RUNTIME_CONFIG);
  const { stateDir, bucketDir, workspaceDir } = runtime.paths;
  const bootId = env.BOOT_ID ?? randomUUID();
  const startupDeadline = Date.now() + STARTUP_TIMEOUT_MS;
  const time = clock(runtime.paths.clockFile ?? undefined);
  const local = env.A3_LOCAL_TEST === '1';
  await verifyBucketMount(bucketDir, local);
  const lifecycle = join(bucketDir, 'logs', bootId, 'lifecycle.jsonl');
  await mkdir(dirname(lifecycle), { recursive: true, mode: 0o700 });
  const event = async (name: string, extra = {}) => {
    const line = JSON.stringify({ v: 1, ts: time.now().toISOString(), boot_id: bootId, event: name, ...extra }) + '\n';
    process.stdout.write(line); await appendFile(lifecycle, line, { mode: 0o600 });
  };
  const gate = await createGate(Number(env.PORT ?? 8080), 18789, env.PUBLIC_ORIGIN ?? 'http://127.0.0.1:8080');
  let gateway: ChildProcess | undefined, tailscaled: ChildProcess | undefined;
  let forwarder: Awaited<ReturnType<typeof startForwarder>> | undefined;
  let closing: Promise<void> | undefined;
  let stopMonitoring: (() => void) | undefined;
  let networkTimer: ReturnType<typeof setInterval> | undefined;
  let networkCheck: Promise<void> | undefined;
  let rpc: Awaited<ReturnType<typeof connectGateway>> | undefined;
  let cancelled = false;
  let stage = 'restore';
  const step = async (name: string) => { stage = name; await event('startup_step', { stage }); };
  const startup = new AbortController();
  const checkpoint = () => { if (cancelled) throw new Error('Startup cancelled'); };
  const runtimeProbe = async () => {
    const limit = (name: string) => readFile(`/sys/fs/cgroup/${name}`, 'utf8').then(value => value.trim()).catch(() => 'unavailable');
    await event('runtime_probe', { uid: process.getuid?.(), gid: process.getgid?.(), state_realpath: await realpath(stateDir), state_fs_type: await statfs(stateDir).then(value => value.type.toString(16)).catch(() => 'unavailable'), cpu_limit: await limit('cpu.max'), cpu_usage: await limit('cpu.stat'), memory_limit: await limit('memory.max'), memory_usage: await limit('memory.current') });
  };
  const childEnv = { ...env, OPENCLAW_STATE_DIR: stateDir, OPENCLAW_CONFIG_PATH: join(stateDir, 'openclaw.json'), OPENCLAW_GATEWAY_PASSWORD: env.GATEWAY_PASSWORD, BOOT_ID: bootId, CLOCK_FILE: runtime.paths.clockFile ?? '', XDG_CONFIG_HOME: join(stateDir, 'config'), GOG_KEYRING_BACKEND: 'file' };
  const flush = async () => {
    const saved = await snapshot({ stateDir, bucketDir, bootId });
    const logs = await exportLogs({ logDir: '/tmp/openclaw', bucketDir, bootId });
    const receipt = { v: 1, event: 'shutdown_complete', boot_id: bootId, ts: time.now().toISOString(), snapshot_path: relative(bucketDir, saved.path), logs_path: relative(bucketDir, logs.path) };
    await writeFile(join(bucketDir, 'logs', bootId, 'shutdown.json'), JSON.stringify(receipt) + '\n', { mode: 0o600 });
    await event('shutdown_complete');
  };
  const shutdown = (code: number, save = true) => {
    if (closing) return closing;
    cancelled = true;
    startup.abort();
    closing = (async () => {
      gate.setReady(false);
      stopMonitoring?.();
      clearInterval(networkTimer);
      await networkCheck;
      rpc?.close();
      const graceful = await stop(gateway);
      try { if (save && gateway && graceful) await flush(); else await event('shutdown_without_snapshot', { graceful }); }
      catch { code = 1; await event('flush_failed'); }
      await forwarder?.close(); await stop(tailscaled); await gate.close();
      process.exitCode = code;
    })();
    return closing;
  };
  process.once('SIGTERM', () => void shutdown(0));
  process.once('SIGINT', () => void shutdown(0));
  const { socket, state, args: tailscaledArgs } = tailscalePaths({ stateDir, bucketDir });
  // OpenClaw starts Serve with the gateway; this reports whether the HTTPS route is in place.
  const checkGraderAccess = async () => {
    try {
      const { stdout } = await exec('tailscale', [`--socket=${socket}`, 'serve', 'status', '--json'], { env: childEnv, timeout: 15000, signal: startup.signal });
      // OpenClaw's managed route is a foreground entry whose handler proxies to its own loopback listener.
      if (!stdout.includes('"Proxy": "http://127.0.0.1:')) throw new Error('no Serve route');
      await event('grader_access_ready', { origin: env.GRADER_ORIGIN });
    } catch { await event('grader_access_failed'); }
  };
  const startNetwork = async () => {
    checkpoint();
    await mkdir(dirname(socket), { recursive: true, mode: 0o700 });
    await mkdir(dirname(state), { recursive: true, mode: 0o700 });
    await rm(socket, { force: true });
    tailscaled = spawn('tailscaled', tailscaledArgs, { env: childEnv, stdio: 'inherit' });
    let failed = false;
    tailscaled.on('error', () => { failed = true; });
    let ready = false;
    for (let i = 0; i < 100; i++) {
      checkpoint();
      if (failed || tailscaled.exitCode !== null || tailscaled.signalCode !== null) throw new Error('Tailscale daemon exited');
      if (await lstat(socket).then(s => s.isSocket()).catch(() => false)) { ready = true; break; }
      await sleep(100, undefined, { signal: startup.signal });
    }
    if (!ready) throw new Error('Tailscale daemon startup timed out');
    await exec('tailscale', [`--socket=${socket}`, 'up', `--authkey=${env.TAILSCALE_AUTHKEY}`, '--hostname=a3-agent'], { env: childEnv, timeout: 60000, signal: startup.signal });
    checkpoint();
    if (env.GRADER_ORIGIN) {
      await mkdir(dirname(WHOIS_SOCKET_LINK), { recursive: true });
      await rm(WHOIS_SOCKET_LINK, { force: true });
      await symlink(socket, WHOIS_SOCKET_LINK);
    }
    forwarder = await startForwarder({ targetHost: env.OLLAMA_TAILNET_HOST! });
  };
  try {
    await mkdir(stateDir, { recursive: true, mode: 0o700 });
    const restored = await restoreLatest({ stateDir, bucketDir });
    checkpoint();
    await event('state_restored', { restored: restored.restored });
    await runtimeProbe();
    await step('configuration');
    const seed = resolve(fileURLToPath(new URL('../workspace-seed', import.meta.url)));
    const skillsSeed = resolve(fileURLToPath(new URL('../skills-seed', import.meta.url)));
    await bootstrapWorkspace(workspaceDir, seed, skillsSeed);
    if (env.GOOGLE_PIPELINE_FILE) {
      await step('google_credentials');
      Object.assign(childEnv, await bootstrapGoogle(env.GOOGLE_PIPELINE_FILE, stateDir, childEnv));
      await event('google_credentials_ready', { client: 'pipeline' });
    }
    if (env.GOG_KEYRING_DIR) {
      const keyring = join(stateDir, 'config/gogcli/keyring');
      await mkdir(dirname(keyring), { recursive: true, mode: 0o700 });
      await cp(env.GOG_KEYRING_DIR, keyring, { recursive: true, errorOnExist: true, force: false });
    }
    let config = renderConfig(runtime, { ...env, PORT: '18789', PLUGIN_PATH: '/opt/a3/plugin' });
    config.gateway.bind = 'loopback';
    if (local) {
      if (!env.STUB_BASE_URL || !/^http:\/\/(host\.docker\.internal|127\.0\.0\.1):\d+\/v1$/.test(env.STUB_BASE_URL)) throw new Error('Local test requires a local stub');
      config.channels.telegram.enabled = false;
      config.agents.defaults.model = { primary: 'stub/stub-1' };
      config.models.providers.stub = { baseUrl: env.STUB_BASE_URL, apiKey: 'synthetic-key', api: 'openai-completions', models: [{ id: 'stub-1', name: 'Stub', reasoning: false, input: ['text'], contextWindow: 32000, maxTokens: 4096 }] };
    } else if (!env.TAILSCALE_AUTHKEY || !env.OLLAMA_TAILNET_HOST || !env.TELEGRAM_BOT_TOKEN) throw new Error('Cloud boot requires Tailscale, Ollama target and Telegram credentials');
    await writeFile(childEnv.OPENCLAW_CONFIG_PATH, JSON.stringify(config), { mode: 0o600 });
    checkpoint();
    if (!local) {
      if (!restored.restored && !env.OPENAI_AUTH_FILE) throw new Error('First boot requires an OpenAI OAuth seed');
      if (!restored.restored) {
        await step('oauth_seed');
        await exec(process.execPath, [fileURLToPath(new URL('./auth.ts', import.meta.url)), env.OPENAI_AUTH_FILE!], { env: childEnv, timeout: 60000, maxBuffer: 1024 * 1024 });
        checkpoint();
      }
    }
    if (!local) {
      await step('tailscale');
      await startNetwork();
    }
    config = JSON.parse(await readFile(childEnv.OPENCLAW_CONFIG_PATH, 'utf8'));
    await step('config_validation');
    validateOpenClaw(config, runtime);
    checkpoint();
    await step('gateway_startup');
    gateway = spawn('openclaw', ['gateway', 'run'], { env: childEnv, stdio: 'inherit' });
    gateway.on('error', () => void shutdown(1, false));
    gateway.once('exit', () => { if (!closing) void shutdown(1, false); });
    await waitForStartup('http://127.0.0.1:18789', { signal: startup.signal });
    checkpoint();
    await step('background_jobs');
    await runtimeProbe();
    let automations: any;
    while (true) {
      checkpoint();
      try {
        rpc = await connectGateway(env.GATEWAY_PASSWORD!, undefined, Math.max(1, Math.min(120000, startupDeadline - Date.now())));
        checkpoint();
        automations = await rpc.request('cron.list', { includeDisabled: true });
        break;
      } catch (error) {
        rpc?.close(); rpc = undefined;
        if (!(error instanceof GatewayRpcError) || error.code !== 'UNAVAILABLE' || error.retryable === false || Date.now() >= startupDeadline) throw error;
        await event('gateway_warming', { rpc_code: error.code, detail_code: error.detailCode, retryable: error.retryable, retry_in_ms: 5000 });
        await sleep(5000, undefined, { signal: startup.signal });
      }
    }
    await event('background_job_inventory', { inventory_keys: Object.keys(automations ?? {}), jobs: (Array.isArray(automations) ? automations : automations?.jobs ?? []).map((job: any) => ({ id: job.id, name: job.name, enabled: job.enabled, kind: job.kind, payload_kind: job.payload?.kind })) });
    assertNoBackgroundJobs(automations);
    await step('session_creation');
    await ensureMainSession(rpc, {deadline:startupDeadline,signal:startup.signal,onRetry:detail=>event('session_admission_retry',{detail_code:detail,retry_in_ms:5000})});
    checkpoint();
    await step('effective_tools');
    const effective = await rpc.request('tools.effective', { sessionKey: 'agent:main:main' });
    await event('effective_tool_inventory', { model: config.agents.defaults.model.primary, tools: Array.isArray(effective?.toolAccess?.tools) ? effective.toolAccess.tools.map((tool: any) => ({ id: tool.id, status: tool.status, reason: tool.reason })) : [], inventory_keys: Object.keys(effective?.toolAccess ?? {}) });
    assertEffectiveTools(effective);
    if (!local) {
      await step('oauth_inference');
      const auth = await rpc.request('models.probe', { provider: 'openai', agentId: 'main', timeoutMs: 20000 });
      await event('oauth_probe_result', { provider: auth?.provider, status: auth?.status, result_keys: Object.keys(auth ?? {}), results: Array.isArray(auth?.results) ? auth.results.map((row: any) => ({ status: row.status, model: typeof row.model === 'string' && /^[a-zA-Z0-9_./:-]{1,100}$/.test(row.model) ? row.model : undefined, error_code: typeof row.error?.code === 'string' && /^[a-zA-Z0-9_.-]{1,80}$/.test(row.error.code) ? row.error.code : undefined, result_keys: Object.keys(row) })) : [] });
      assertOpenAIProbe(auth);
    }
    await step('maintenance_jobs');
    await ensureMaintenanceJobs(rpc, { deadline: startupDeadline, signal: startup.signal, onRetry: job => event('maintenance_admission_retry', { job, detail_code: 'SQLITE_ADMISSION_TIMEOUT', retry_in_ms: 5000 }) });
    await step('pipeline_jobs');
    await ensurePipelineJobs(rpc, { deadline: startupDeadline, signal: startup.signal, onRetry: job => event('pipeline_admission_retry', { job, detail_code: 'SQLITE_ADMISSION_TIMEOUT', retry_in_ms: 5000 }) });
    assertNoBackgroundJobs(await rpc.request('cron.list', { includeDisabled: true }));
    rpc.close(); rpc = undefined;
    await step('isolation_report');
    const report = await isolationReport({ effective, config, runtime, bootId });
    await mkdir(join(bucketDir, 'isolation'), { recursive: true });
    await writeFile(join(bucketDir, 'isolation', `startup-${bootId}.json`), JSON.stringify(report, null, 2) + '\n');
    await event('healthy', { local_test: local });
    checkpoint();
    gate.setReady(true);
    if (!local && env.GRADER_ORIGIN) await checkGraderAccess();
    stopMonitoring =monitorHealth('http://127.0.0.1:18789/healthz', () => { void event('gateway_unhealthy'); void shutdown(1); });
    if (!local) {
      const checkNetwork = createNetworkRecovery({
        signal: startup.signal,
        inspect: () => inspectOllama('http://127.0.0.1:11435', 'gemma4:e4b', startup.signal),
        peerOnline: async () => {
          try {
            const { stdout } = await exec('tailscale', [`--socket=${socket}`, 'status', '--json'], { env: childEnv, timeout: 5000, signal: startup.signal, maxBuffer: 1024 * 1024 });
            const target = env.OLLAMA_TAILNET_HOST!.toLowerCase().replace(/\.$/, '');
            const peer = Object.values(JSON.parse(stdout).Peer ?? {}).find((row: any) => row.TailscaleIPs?.includes(target) || row.DNSName?.toLowerCase().replace(/\.$/, '') === target) as any;
            return typeof peer?.Online === 'boolean' ? peer.Online : undefined;
          } catch { return undefined; }
        },
        repair: async () => {
          await forwarder?.close(); forwarder = undefined;
          await stop(tailscaled); tailscaled = undefined;
          await startNetwork();
        },
        verifyInference: async () => { await probeGemma({ baseUrl: 'http://127.0.0.1:11435', model: 'gemma4:e4b', signal: startup.signal }); },
        event,
        restart: () => { void shutdown(1); },
      });
      networkTimer = setInterval(() => {
        if (networkCheck) return;
        const pending = checkNetwork().catch(() => { if (!cancelled) return event('network_check_failed').catch(() => {}); });
        networkCheck = pending;
        void pending.finally(() => { if (networkCheck === pending) networkCheck = undefined; });
      }, 30000);
      networkTimer.unref();
    }
    if (!local && env.PHASE1_PROBES === '1') {
      const dir = join(bucketDir, 'checks', bootId);
      void (async () => {
        await mkdir(dir, { recursive: true });
        const bucket = await probeBucketAppend(bucketDir);
        await writeFile(join(dir, 'bucket.json'), JSON.stringify({ ...bucket, boot_id: bootId, environment: 'cloud-run-instance' }) + '\n');
        const gemma = await probeGemma({ baseUrl: 'http://127.0.0.1:11435', model: 'gemma4:e4b' });
        await writeFile(join(dir, 'gemma.json'), JSON.stringify({ ...gemma, boot_id: bootId, environment: 'cloud-run-instance', instance_origin: env.PUBLIC_ORIGIN }) + '\n');
        await event('cloud_probes_complete');
      })().catch(() => event('cloud_probe_failed'));
    }
    return { bootId, shutdown, gate };
  } catch (error) {
    const failure = error as any;
    const rpcTimeout = error instanceof Error && /^Gateway (RPC|authentication) timed out/.test(error.message);
    const reason = error instanceof Error && error.message.startsWith('Effective tool') ? 'effective_tool_mismatch' : rpcTimeout ? 'gateway_rpc_timeout' : 'startup_check_failed';
    const safeDetail = error instanceof Error && /^(Gateway (RPC (rejected: [A-Z_]+|timed out: [a-zA-Z.]+)|authentication timed out|connection (closed|is closed)|transport failed|supervisor disconnected)|Unexpected background model job|Missing (automation|effective tool) inventory|Effective tool inventory mismatch: [a-zA-Z0-9_.:,-]*|OpenAI inference probe failed|Runtime must be non-root|Runtime has effective Linux capabilities)$/.test(error.message) ? error.message : undefined;
    await event('boot_failed', { stage, error: reason, detail: safeDetail, rpc_code: error instanceof GatewayRpcError ? error.code : undefined, rpc_detail_code: error instanceof GatewayRpcError ? error.detailCode : undefined, exit_code: typeof failure?.code === 'number' ? failure.code : undefined, signal: ['SIGTERM', 'SIGKILL'].includes(failure?.signal) ? failure.signal : undefined, timed_out: failure?.killed === true || rpcTimeout });
    if (!local && !cancelled && env.TELEGRAM_BOT_TOKEN) await createTelegramSink({ token: env.TELEGRAM_BOT_TOKEN, chatId: runtime.approverIds[0] }).send(`Assistant boot ${bootId} failed at ${stage} (${reason}). Inspect lifecycle logs.`, `boot-failed:${bootId}`).catch(() => {});
    await shutdown(1, false);
    throw new Error('Boot failed; inspect lifecycle events and gateway logs');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const job = process.argv[2];
  if (job === 'snapshot' || job === 'logexport') {
    const { paths } = loadRuntime();
    if (!process.env.BOOT_ID) throw new Error('BOOT_ID is required');
    if (job === 'snapshot') await snapshot({ ...paths, bootId: process.env.BOOT_ID });
    else await exportLogs({ logDir: '/tmp/openclaw', bucketDir: paths.bucketDir, bootId: process.env.BOOT_ID });
    process.stdout.write(`${job}: complete\n`);
  } else await runBoot();
}
