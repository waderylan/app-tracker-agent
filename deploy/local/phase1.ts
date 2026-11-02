import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderConfig, TOOL_NAMES } from '../config.ts';
import { startStub } from '../../tests/stub-model/server.ts';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const scratch = join(root, 'scratch/phase1');
const image = 'ghcr.io/openclaw/openclaw:2026.10.9';
const exec = promisify(execFile);
export async function docker(args: string[]) {
  const { stdout } = await exec('docker', args, { maxBuffer: 8 * 1024 * 1024, timeout: 240000 });
  return stdout;
}
export async function withRig(run: (rig: { name: string; cli: (args: string[]) => Promise<any>; config: any; runtime: any }) => Promise<void>) {
  await mkdir(scratch, { recursive: true });
  const name = `a3-p1-${process.pid}`;
  const token = 'synthetic-phase1-password-32-characters';
  const runtime = JSON.parse(readFileSync(join(root, 'deploy/runtime.example.json'), 'utf8'));
  const app = '/home/node/.openclaw/app';
  const config = renderConfig(runtime, { GATEWAY_PASSWORD: token, PLUGIN_PATH: `${app}/plugin` });
  config.agents.defaults.model = { primary: 'stub/stub-1' };
  config.models.providers.stub = { baseUrl: 'http://host.docker.internal:18912/v1', apiKey: 'synthetic-stub-key', api: 'openai-completions', models: [{ id: 'stub-1', name: 'Stub', reasoning: false, input: ['text'], contextWindow: 32000, maxTokens: 4096 }] };
  await writeFile(join(scratch, 'openclaw.json'), JSON.stringify(config));
  await docker(['volume', 'create', name]);
  await docker(['volume', 'create', `${name}-bucket`]);
  const helper = `${name}-setup`;
  try {
    await docker(['create', '--name', helper, '--user', 'root', '--entrypoint', 'sh', '-v', `${name}:/s`, '-v', `${name}-bucket:/mnt/agent-state`, image, '-c', 'mkdir -p /s/app /mnt/agent-state/workspace && chown -R node:node /s /mnt/agent-state']);
    await docker(['start', '-a', helper]);
    await docker(['cp', join(scratch, 'openclaw.json'), `${helper}:/s/openclaw.json`]);
    for (const dir of ['plugin', 'deploy', 'pipeline', 'node_modules']) await docker(['cp', join(root, dir), `${helper}:/s/app/`]);
    await docker(['rm', helper]);
    await docker(['run', '--rm', '--user', 'root', '--entrypoint', 'sh', '-v', `${name}:/s`, image, '-c', 'chmod -R go-w /s && chown -R node:node /s']);
    await docker(['run', '-d', '--name', name, '--add-host', 'host.docker.internal:host-gateway', '-v', `${name}:/home/node/.openclaw`, '-v', `${name}-bucket:/mnt/agent-state`, image]);
    let ready = false;
    for (let i = 0; i < 90; i++) {
      const logs = await docker(['logs', name]);
      if (logs.includes('[gateway] ready') || logs.includes('"message":"gateway ready"')) { ready = true; break; }
      await new Promise(r => setTimeout(r, 2000));
    }
    if (!ready) throw new Error('Gateway failed to start; inspect scratch/phase1/gateway.log');
    const cli = async (args: string[]) => {
      const out = await docker(['exec', '-e', `OPENCLAW_GATEWAY_PASSWORD=${token}`, name, 'openclaw', ...args]);
      return JSON.parse(out);
    };
    await run({ name, cli, config, runtime });
  } finally {
    await writeFile(join(scratch, 'gateway.log'), await docker(['logs', name]).catch(() => 'not started'));
    await docker(['rm', '-f', name]).catch(() => {});
    await docker(['rm', '-f', helper]).catch(() => {});
    await docker(['volume', 'rm', name, `${name}-bucket`]).catch(() => {});
  }
}
async function plugin() {
  const stub = await startStub(18912);
  try {
    await withRig(async ({ cli }) => {
      const inspect = await cli(['plugins', 'inspect', 'job-assistant', '--runtime', '--json']);
      if (inspect.plugin.status !== 'loaded' || inspect.plugin.toolNames.length !== TOOL_NAMES.length || inspect.plugin.commands.length !== 5) throw new Error('Plugin tools or commands failed to load');
      await cli(['agent', '--agent', 'main', '--message', 'hello', '--json']);
      const actual = stub.requests.at(-1)?.tools.sort();
      if (JSON.stringify(actual) !== JSON.stringify([...TOOL_NAMES].sort())) throw new Error(`Unexpected tools: ${actual}`);
      const output = `Pinned image: ${image}\nPlugin loaded: true\nModel request tools: ${actual.join(',')}\nNo real providers or channels used\nPASS\n`;
      await writeFile(join(root, 'evidence/checks/plugin-load.txt'), output);
      process.stdout.write(output);
    });
  } finally { await stub.close(); }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] !== 'plugin') throw new Error('Usage: node deploy/local/phase1.ts plugin');
  await plugin();
}
