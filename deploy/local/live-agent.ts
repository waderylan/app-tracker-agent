// Helpers shared by the live checks that drive the deployed agent from the laptop.
// Requests run on the instance through the host-shell helper: the OpenClaw CLI as the
// application user talks to the gateway on loopback with the supervisor's password, which is
// read inside the remote shell and never printed. The message is passed in a quoted heredoc,
// so no shell expands it. These helpers quit and start the laptop's Ollama.
import { spawnSync } from 'node:child_process';
import { gcloud } from './gcloud.ts';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';

export const root = resolve(import.meta.dirname, '../..');
export const MODEL = 'gemma4:e4b';
export const sleep = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

export function tailscaleExecutable() {
  const installed = join(process.env.ProgramFiles ?? 'C:/Program Files', 'Tailscale', 'tailscale.exe');
  return process.platform === 'win32' && existsSync(installed) ? installed : 'tailscale';
}

export async function ollamaListsModel(): Promise<boolean> {
  try {
    const body: any = await (await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(3000) })).json();
    return body.models.some((row: any) => row.name === MODEL);
  } catch { return false; }
}

const powershell = (command: string) => spawnSync('powershell', ['-NoProfile', '-Command', command], { encoding: 'utf8', windowsHide: true }).stdout;

export function stopOllama() {
  powershell("Get-Process 'ollama app','ollama' -ErrorAction SilentlyContinue | Stop-Process -Force");
}

export function startOllama() {
  const launcher = powershell("Join-Path $env:LOCALAPPDATA 'Programs/Ollama/ollama app.exe'").trim();
  if (powershell(`Test-Path -LiteralPath '${launcher}'`).trim() !== 'True') throw new Error('Ollama app not found; start Ollama by hand and rerun');
  powershell(`Start-Process -FilePath '${launcher}' -WindowStyle Hidden`);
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
  const result = spawnSync('python', [join(root, 'deploy/local/gateway-host.py'), wrapped], { encoding: 'utf8', timeout: timeoutMs, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  if (result.error || result.status !== 0) throw new Error('Instance command failed or timed out');
  return (result.stdout ?? '') + (result.stderr ?? '');
}

export function agentScript(text: string, sessionKey: string, thinking?: string) {
  if (!/^agent:main:[a-zA-Z0-9:_-]+$/.test(sessionKey)) throw new Error('Invalid check session');
  if (thinking !== undefined && !['off','low','medium','high'].includes(thinking)) throw new Error('Invalid check thinking level');
  const path = '/tmp/a3-check-' + randomUUID();
  const command = `HOME=/home/node OPENCLAW_STATE_DIR=/home/node/.openclaw OPENCLAW_CONFIG_PATH=/home/node/.openclaw/openclaw.json openclaw agent --agent main --session-key ${sessionKey} --message-file ${path} --json${thinking ? ' --thinking ' + thinking : ''}`;
  return `node <<'A3_AGENT_SCRIPT'\n` + String.raw`
const fs=require('fs'),{spawnSync}=require('child_process');
const path=PATH_VALUE;
try {
 fs.writeFileSync(path,Buffer.from(TEXT_VALUE,'base64'),{mode:0o644});
 const pw=fs.readFileSync('/proc/1/environ','utf8').split('\0').find(v=>v.startsWith('GATEWAY_PASSWORD=')).slice('GATEWAY_PASSWORD='.length);
 const child=spawnSync('su',['-m','node','-s','/bin/sh','-c',COMMAND_VALUE],{encoding:'utf8',env:{...process.env,OPENCLAW_GATEWAY_PASSWORD:pw},timeout:360000,maxBuffer:8*1024*1024});
 if(child.error||child.status!==0)throw Error('Agent CLI failed');
 const out=child.stdout.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').trim();
 const match=out.match(/(?:^|\n)(\{[\s\S]*\})\s*$/);
 if(!match)throw Error('Agent CLI returned no JSON');
 const result=JSON.parse(match[1]);
 if(result.status&&result.status!=='ok')throw Error('Agent turn failed');
 console.log('A3_AGENT_RESULT='+JSON.stringify(result));
} finally {fs.rmSync(path,{force:true});}
`.replace('PATH_VALUE',JSON.stringify(path)).replace('TEXT_VALUE',JSON.stringify(Buffer.from(text).toString('base64'))).replace('COMMAND_VALUE',JSON.stringify(command)) + '\nA3_AGENT_SCRIPT';
}

export function parseAgentResult(out: string) {
  const line = out.split(/\r?\n/).find(line => line.startsWith('A3_AGENT_RESULT='));
  if (!line) throw new Error('No completed agent response');
  return JSON.parse(line.slice('A3_AGENT_RESULT='.length));
}

export function sendAgentTurn(text: string, options: { sessionKey?: string; thinking?: string } = {}) {
  const sessionKey = options.sessionKey ?? `agent:main:check-${randomUUID()}`;
  return { sessionKey, result: parseAgentResult(onInstance(agentScript(text, sessionKey, options.thinking))) };
}

export function sendOnInstance(text: string): string {
  return JSON.stringify(sendAgentTurn(text).result);
}

// Routing lines written after `sinceIso`, oldest first.
export function routingLog(sinceIso: string): any[] {
  const out = gcloud('logging', 'read', `resource.type="cloud_run_instance" AND jsonPayload.component="a3-router" AND timestamp>="${sinceIso}"`, '--project=csci-599-hw3', '--order=asc', '--format=json');
  return JSON.parse(out).map((entry: any) => ({ timestamp: entry.timestamp, ...entry.jsonPayload }));
}
