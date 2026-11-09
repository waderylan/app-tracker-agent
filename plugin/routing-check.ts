// Runs the four requests of the local Gemma video through the pinned OpenClaw gateway in
// local Docker and records where each one went (PRODUCT_SPEC 5.8, L58).
//
//   node plugin/routing-check.ts      writes evidence/routing/agent-routing-local.json
//
// Model stand-ins: `stub/stub-local` plays local Gemma and `stub/stub-1` plays the cloud
// model. Both are served by the loopback stub. The stub's /api/tags plays Ollama's health
// endpoint and is switched off for request 3. The real hooks, plugin and gateway run.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { withRig, docker } from '../deploy/local/phase1.ts';
import { startStub } from '../tests/stub-model/server.ts';
import { HELD_MESSAGE } from './routing.ts';

const root = resolve(import.meta.dirname, '..');
const REQUESTS = [
  { n: 1, ollama: 'up', text: 'What is 12 times 9?', route: 'local', rule: 'simple_task', model: 'stub-local' },
  { n: 2, ollama: 'up', text: 'Explain step by step why the sky is blue.', route: 'cloud', rule: 'reasoning_heavy', model: 'stub-1' },
  { n: 3, ollama: 'down', text: 'This is confidential: remind me my locker code is on a sticky note.', route: 'held', rule: 'privacy_local_unavailable', model: null },
  { n: 4, ollama: 'up', text: 'This is confidential: say "back online" in three words.', route: 'local', rule: 'privacy_sensitive', model: 'stub-local' },
] as const;

export async function routingCheck() {
  let ollamaUp = true;
  const stub = await startStub(18912, [], url => url === '/api/tags'
    ? (ollamaUp ? { status: 200, body: { models: [{ name: 'stub-local' }] } } : { status: 503, body: {} })
    : undefined);
  const results: any[] = [];
  try {
    await withRig(async ({ cli, name }) => {
      for (const request of REQUESTS) {
        ollamaUp = request.ollama === 'up';
        await new Promise(done => setTimeout(done, 6000)); // longer than the 5 s health cache
        const before = stub.requests.length;
        // A held request ends the CLI with a nonzero exit; its output still carries the user-facing message.
        const reply = await cli(['agent', '--agent', 'main', '--message', request.text, '--json']).then(JSON.stringify, (error: any) => String(error.stdout ?? '') + String(error.stderr ?? ''));
        const models = stub.requests.slice(before).map(recorded => recorded.model);
        await new Promise(done => setTimeout(done, 1500)); // let agent_end write its line
        const lines = (await docker(['logs', name])).split('\n').filter(line => line.includes('"component":"a3-router"'));
        results.push({ ...request, reply_is_held_message: reply.includes(HELD_MESSAGE), models_called: models, log_line: lines.length ? JSON.parse(lines[lines.length - 1]) : null, log_lines_total: lines.length });
      }
    }, config => {
      config.models.providers.stub.models.push({ id: 'stub-local', name: 'Stub local', reasoning: false, input: ['text'], contextWindow: 32000, maxTokens: 4096 });
      config.agents.defaults.models = { 'stub/stub-1': {}, 'stub/stub-local': {} };
    }, { env: { A3_ROUTE_LOCAL: 'stub/stub-local', A3_ROUTE_CLOUD: 'stub/stub-1', A3_OLLAMA_URL: 'http://host.docker.internal:18912' } });
  } finally { await stub.close(); }

  const failures: string[] = [];
  for (const [index, request] of REQUESTS.entries()) {
    const got = results[index];
    const line = got?.log_line;
    const expectedModels = request.model ? [request.model] : [];
    if (!line) failures.push(`request ${request.n}: no a3-router log line`);
    else if (line.route !== request.route || line.rule !== request.rule) failures.push(`request ${request.n}: logged ${line.route}/${line.rule}`);
    else if (request.route !== 'held' && line.model !== request.model) failures.push(`request ${request.n}: logged model ${line.model}`);
    else if ((request.route === 'held') !== (line.ok === false)) failures.push(`request ${request.n}: ok=${line.ok}`);
    if (JSON.stringify(got?.models_called) !== JSON.stringify(expectedModels)) failures.push(`request ${request.n}: model calls ${JSON.stringify(got?.models_called)}`);
    if (request.route === 'held' && !got?.reply_is_held_message) failures.push('request 3: reply is not the held message');
    if (JSON.stringify(line ?? {}).includes('locker') || JSON.stringify(line ?? {}).includes('12 times')) failures.push(`request ${request.n}: log line holds message text`);
  }
  const status = failures.length ? 'FAIL' : 'PASS';
  await mkdir(join(root, 'evidence/routing'), { recursive: true });
  await writeFile(join(root, 'evidence/routing/agent-routing-local.json'), JSON.stringify({ environment: 'pinned-openclaw-local-docker', models: 'loopback stubs (stub-local plays Gemma, stub-1 plays the cloud model)', results, failures, status }, null, 2) + '\n');
  console.log(failures.length ? failures.join('\n') : 'Four routed requests through the pinned gateway: PASS');
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) routingCheck().catch(error => { console.error(error.message); process.exitCode = 1; });
