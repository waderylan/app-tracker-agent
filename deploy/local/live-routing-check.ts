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
import { mkdirSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MODEL, root, sleep, ollamaListsModel, stopOllama, startOllama, waitForOllama, sendOnInstance, routingLog } from './live-agent.ts';

const REQUESTS = [
  { n: 1, ollama: 'up', text: 'What is 12 times 9?', route: 'local', rule: 'simple_task' },
  { n: 2, ollama: 'up', text: 'Explain step by step why the sky is blue.', route: 'cloud', rule: 'reasoning_heavy' },
  { n: 3, ollama: 'down', text: 'This is confidential: remind me my locker code is on a sticky note.', route: 'held', rule: 'privacy_local_unavailable' },
  { n: 4, ollama: 'up', text: 'This is confidential: say "back online" in three words.', route: 'local', rule: 'privacy_sensitive' },
] as const;

export async function liveRoutingCheck() {
  const startedAt = new Date().toISOString();
  if (!await ollamaListsModel()) throw new Error('Start Ollama with ' + MODEL + ' before the check');
  try {
    for (const request of REQUESTS) {
      if (request.ollama === 'down') { stopOllama(); await sleep(12000); if (await ollamaListsModel()) throw new Error('Ollama is still up'); }
      if (request.n === 4) { startOllama(); await waitForOllama(); await sleep(8000); }
      try { sendOnInstance(request.text); }
      catch (error) { if (request.route !== 'held') throw error; }
      console.log(`request ${request.n} sent`);
    }
  } finally { if (!await ollamaListsModel()) { try { startOllama(); } catch { /* reported below */ } } }
  await sleep(20000); // Cloud Logging ingestion delay
  const lines = routingLog(startedAt);
  const failures: string[] = [];
  for (const [index, request] of REQUESTS.entries()) {
    const line = lines[index];
    if (!line) failures.push(`request ${request.n}: no routing line`);
    else if (line.route !== request.route || line.rule !== request.rule) failures.push(`request ${request.n}: logged ${line.route}/${line.rule}`);
    else if (request.route === 'local' && line.model !== MODEL) failures.push(`request ${request.n}: model ${line.model}`);
    else if (request.route === 'held' ? line.ok !== false || line.target !== 'none' || line.model !== null : line.ok !== true) failures.push(`request ${request.n}: invalid completion or held result`);
    if (JSON.stringify(line ?? {}).includes(request.text.slice(0, 20))) failures.push(`request ${request.n}: log line holds message text`);
  }
  if (lines.length !== REQUESTS.length) failures.push(`expected ${REQUESTS.length} routing lines, found ${lines.length}`);
  const status = failures.length ? 'FAIL' : 'PASS';
  mkdirSync(join(root, 'evidence/routing'), { recursive: true });
  const prior = join(root, 'evidence/routing/agent-routing-live-before-fixes.json');
  if (existsSync(join(root, 'evidence/routing/agent-routing-live.json')) && !existsSync(prior)) copyFileSync(join(root, 'evidence/routing/agent-routing-live.json'), prior);
  writeFileSync(join(root, 'evidence/routing/agent-routing-live.json'), JSON.stringify({ environment: 'cloud-run-instance job-assistant, laptop Ollama toggled', started_at: startedAt, routing_log: lines, failures, status }, null, 2) + '\n');
  console.log(failures.length ? failures.join('\n') : 'Four routed requests on the deployed agent: PASS');
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) liveRoutingCheck().catch(error => { console.error(error.message); process.exitCode = 1; });
