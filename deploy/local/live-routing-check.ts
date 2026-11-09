// Live check of the four video requests against the deployed agent (PRODUCT_SPEC 5.8, L58, L60).
//
//   node deploy/local/live-routing-check.ts
//
// What it does, in order, from the laptop:
//   1. confirms local Ollama is up, then sends request 1 (simple) and request 2 (reasoning)
//   2. quits Ollama, waits, sends request 3 (private), which must be held
//   3. starts Ollama, waits until it lists the model, sends request 4 (private), which must go local
//   4. reads the routing log from Cloud Logging and compares each line with the expected route
//
// Requests run on the instance through the host-shell helper: the OpenClaw CLI as the
// application user talks to the gateway on loopback with the supervisor's password, which is
// read into the remote shell and never printed. This changes the laptop's Ollama state, so run
// it only outside the 48-hour window. Evidence: evidence/routing/agent-routing-live.json.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '../..');
const MODEL = 'gemma4:e4b';
const REQUESTS = [
  { n: 1, ollama: 'up', text: 'What is 12 times 9?', route: 'local', rule: 'simple_task' },
  { n: 2, ollama: 'up', text: 'Explain step by step why the sky is blue.', route: 'cloud', rule: 'reasoning_heavy' },
  { n: 3, ollama: 'down', text: 'This is confidential: remind me my locker code is on a sticky note.', route: 'held', rule: 'privacy_local_unavailable' },
  { n: 4, ollama: 'up', text: 'This is confidential: say "back online" in three words.', route: 'local', rule: 'privacy_sensitive' },
] as const;

const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));

async function ollamaListsModel(): Promise<boolean> {
  try {
    const body: any = await (await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(3000) })).json();
    return body.models.some((row: any) => row.name === MODEL);
  } catch { return false; }
}

function stopOllama() {
  spawnSync('powershell', ['-NoProfile', '-Command', "Get-Process 'ollama app','ollama' -ErrorAction SilentlyContinue | Stop-Process -Force"]);
}

function startOllama() {
  const exe = spawnSync('powershell', ['-NoProfile', '-Command', "(Get-Command 'ollama app.exe' -ErrorAction SilentlyContinue).Source; Join-Path $env:LOCALAPPDATA 'Programs\\Ollama\\ollama app.exe'"], { encoding: 'utf8' }).stdout.split('\n').map(line => line.trim()).filter(Boolean);
  const launcher = exe.find(path => spawnSync('powershell', ['-NoProfile', '-Command', `Test-Path -LiteralPath '${path}'`], { encoding: 'utf8' }).stdout.trim() === 'True');
  if (!launcher) throw new Error('Ollama app not found; start Ollama by hand and rerun');
  spawnSync('powershell', ['-NoProfile', '-Command', `Start-Process -FilePath '${launcher}'`]);
}

// One request on the instance. The message is passed inside a quoted heredoc so no shell expands it.
function sendOnInstance(text: string): string {
  const script = [
    "PW=$(tr '\\0' '\\n' < /proc/1/environ | sed -n 's/^GATEWAY_PASSWORD=//p')",
    "su node -s /bin/sh -c \"OPENCLAW_GATEWAY_PASSWORD='$PW' OPENCLAW_STATE_DIR=/home/node/.openclaw OPENCLAW_CONFIG_PATH=/home/node/.openclaw/openclaw.json openclaw agent --agent main --message \\\"\\$(cat /tmp/a3-message)\\\" --json\" 2>&1 | tail -c 600",
  ].join('\n');
  const remote = `cat > /tmp/a3-message <<'A3_EOF'\n${text}\nA3_EOF\necho ${Buffer.from(script).toString('base64')} | base64 -d | sh; rm -f /tmp/a3-message`;
  const result = spawnSync('python', [join(root, 'deploy/local/gateway-host.py'), `echo ${Buffer.from(remote).toString('base64')} | base64 -d | sh`], { encoding: 'utf8', timeout: 400000, stdio: ['ignore', 'pipe', 'pipe'] });
  return (result.stdout ?? '') + (result.stderr ?? '');
}

function routingLog(): any[] {
  const out = execFileSync('gcloud', ['logging', 'read', 'resource.type="cloud_run_instance" AND jsonPayload.component="a3-router"', '--project=csci-599-hw3', '--freshness=30m', '--order=asc', '--format=json'], { encoding: 'utf8', shell: true, maxBuffer: 8 * 1024 * 1024 });
  return JSON.parse(out).map((entry: any) => ({ timestamp: entry.timestamp, ...entry.jsonPayload }));
}

export async function liveRoutingCheck() {
  const startedAt = new Date().toISOString();
  const replies: Record<number, string> = {};
  if (!await ollamaListsModel()) throw new Error('Start Ollama with ' + MODEL + ' before the check');
  try {
    for (const request of REQUESTS) {
      if (request.ollama === 'down') { stopOllama(); await sleep(12000); if (await ollamaListsModel()) throw new Error('Ollama is still up'); }
      if (request.n === 4) { startOllama(); for (let i = 0; i < 60 && !await ollamaListsModel(); i++) await sleep(2000); await sleep(8000); }
      replies[request.n] = sendOnInstance(request.text);
      console.log(`request ${request.n} sent`);
    }
  } finally { if (!await ollamaListsModel()) { try { startOllama(); } catch { /* reported below */ } } }
  await sleep(20000); // Cloud Logging ingestion delay
  const lines = routingLog().filter(line => line.timestamp >= startedAt);
  const failures: string[] = [];
  for (const [index, request] of REQUESTS.entries()) {
    const line = lines[index];
    if (!line) failures.push(`request ${request.n}: no routing line`);
    else if (line.route !== request.route || line.rule !== request.rule) failures.push(`request ${request.n}: logged ${line.route}/${line.rule}`);
    else if (request.route === 'local' && line.model !== MODEL) failures.push(`request ${request.n}: model ${line.model}`);
    else if (request.route === 'held' ? line.ok !== false : line.ok !== true) failures.push(`request ${request.n}: ok=${line.ok}`);
    if (JSON.stringify(line ?? {}).includes(request.text.slice(0, 20))) failures.push(`request ${request.n}: log line holds message text`);
  }
  if (lines.length !== REQUESTS.length) failures.push(`expected ${REQUESTS.length} routing lines, found ${lines.length}`);
  const status = failures.length ? 'FAIL' : 'PASS';
  mkdirSync(join(root, 'evidence/routing'), { recursive: true });
  writeFileSync(join(root, 'evidence/routing/agent-routing-live.json'), JSON.stringify({ environment: 'cloud-run-instance job-assistant, laptop Ollama toggled', started_at: startedAt, routing_log: lines, failures, status }, null, 2) + '\n');
  console.log(failures.length ? failures.join('\n') : 'Four routed requests on the deployed agent: PASS');
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) liveRoutingCheck().catch(error => { console.error(error.message); process.exitCode = 1; });
