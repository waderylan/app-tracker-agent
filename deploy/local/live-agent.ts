// Helpers shared by the live checks that drive the deployed agent from the laptop.
// Requests run on the instance through the host-shell helper: the OpenClaw CLI as the
// application user talks to the gateway on loopback with the supervisor's password, which is
// read inside the remote shell and never printed. The message is passed in a quoted heredoc,
// so no shell expands it. These helpers quit and start the laptop's Ollama.
import { spawnSync } from 'node:child_process';
import { gcloud } from './gcloud.ts';
import { join, resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '../..');
export const MODEL = 'gemma4:e4b';
export const sleep = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

export async function ollamaListsModel(): Promise<boolean> {
  try {
    const body: any = await (await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(3000) })).json();
    return body.models.some((row: any) => row.name === MODEL);
  } catch { return false; }
}

const powershell = (command: string) => spawnSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8' }).stdout;

export function stopOllama() {
  powershell("Get-Process 'ollama app','ollama' -ErrorAction SilentlyContinue | Stop-Process -Force");
}

export function startOllama() {
  const launcher = powershell("Join-Path $env:LOCALAPPDATA 'Programs/Ollama/ollama app.exe'").trim();
  if (powershell(`Test-Path -LiteralPath '${launcher}'`).trim() !== 'True') throw new Error('Ollama app not found; start Ollama by hand and rerun');
  powershell(`Start-Process -FilePath '${launcher}'`);
}

export async function waitForOllama(timeoutMs = 120000) {
  for (let waited = 0; waited < timeoutMs && !await ollamaListsModel(); waited += 2000) await sleep(2000);
  if (!await ollamaListsModel()) throw new Error('Ollama did not list ' + MODEL);
}

// Unloads the model so the next request is a cold start.
export async function unloadModel() {
  await fetch('http://127.0.0.1:11434/api/generate', { method: 'POST', body: JSON.stringify({ model: MODEL, keep_alive: 0 }) });
  await sleep(2000);
}

// Runs a shell script on the instance as root and returns its combined output.
export function onInstance(script: string, timeoutMs = 600000): string {
  const wrapped = `echo ${Buffer.from(script).toString('base64')} | base64 -d | sh`;
  const result = spawnSync('python', [join(root, 'deploy/local/gateway-host.py'), wrapped], { encoding: 'utf8', timeout: timeoutMs, stdio: ['ignore', 'pipe', 'pipe'] });
  return (result.stdout ?? '') + (result.stderr ?? '');
}

// One agent turn on the instance; returns the CLI output tail.
export function sendOnInstance(text: string): string {
  // The password reaches the application user through the environment (su -m); the message
  // is read from a file inside single quotes, so the shell never parses its content.
  return onInstance([
    String.raw`cat > /tmp/a3-message <<'A3_EOF'`,
    text,
    'A3_EOF',
    'chmod 644 /tmp/a3-message',
    String.raw`PW=$(tr '\0' '\n' < /proc/1/environ | sed -n 's/^GATEWAY_PASSWORD=//p')`,
    String.raw`OPENCLAW_GATEWAY_PASSWORD="$PW" su -m node -s /bin/sh -c 'HOME=/home/node OPENCLAW_STATE_DIR=/home/node/.openclaw OPENCLAW_CONFIG_PATH=/home/node/.openclaw/openclaw.json openclaw agent --agent main --message "$(cat /tmp/a3-message)" --json' 2>&1 | tail -c 600`,
    'rm -f /tmp/a3-message',
  ].join('\n'));
}

// Routing lines written after `sinceIso`, oldest first.
export function routingLog(sinceIso: string): any[] {
  const out = gcloud('logging', 'read', `resource.type="cloud_run_instance" AND jsonPayload.component="a3-router" AND timestamp>="${sinceIso}"`, '--project=csci-599-hw3', '--order=asc', '--format=json');
  return JSON.parse(out).map((entry: any) => ({ timestamp: entry.timestamp, ...entry.jsonPayload }));
}
