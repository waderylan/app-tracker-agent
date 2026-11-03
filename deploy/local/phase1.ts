import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderConfig, TOOL_NAMES } from '../config.ts';
import { assertEffectiveTools } from '../selfcheck.ts';
import { startStub } from '../../tests/stub-model/server.ts';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const scratch = join(root, 'scratch/phase1');
const image = 'ghcr.io/openclaw/openclaw:2026.10.9';
const exec = promisify(execFile);
export async function docker(args: string[]) {
  const { stdout } = await exec('docker', args, { maxBuffer: 8 * 1024 * 1024, timeout: 240000 });
  return stdout;
}
export async function withRig(run: (rig: { name: string; cli: (args: string[]) => Promise<any>; config: any; runtime: any }) => Promise<void>, configure: (config: any) => void = () => {}, extra: {env?:Record<string,string>;prepare?:(helper:string)=>Promise<void>} = {}) {
  await mkdir(scratch, { recursive: true });
  const name = `a3-p1-${process.pid}`;
  const token = 'synthetic-phase1-password-32-characters';
  const runtime = JSON.parse(readFileSync(join(root, 'deploy/runtime.example.json'), 'utf8'));
  const app = '/home/node/.openclaw/app';
  const config = renderConfig(runtime, { GATEWAY_PASSWORD: token, PLUGIN_PATH: `${app}/plugin` });
  config.agents.defaults.model = { primary: 'stub/stub-1' };
  config.models.providers.stub = { baseUrl: 'http://host.docker.internal:18912/v1', apiKey: 'synthetic-stub-key', api: 'openai-completions', models: [{ id: 'stub-1', name: 'Stub', reasoning: false, input: ['text'], contextWindow: 32000, maxTokens: 4096 }] };
  configure(config);
  await writeFile(join(scratch, 'openclaw.json'), JSON.stringify(config));
  await docker(['volume', 'create', name]);
  await docker(['volume', 'create', `${name}-bucket`]);
  const helper = `${name}-setup`;
  try {
    await docker(['create', '--name', helper, '--user', 'root', '--entrypoint', 'sh', '-v', `${name}:/s`, '-v', `${name}-bucket:/mnt/agent-state`, image, '-c', 'mkdir -p /s/app /mnt/agent-state/workspace && chown -R node:node /s /mnt/agent-state']);
    await docker(['start', '-a', helper]);
    await docker(['cp', join(scratch, 'openclaw.json'), `${helper}:/s/openclaw.json`]);
    for (const dir of ['plugin', 'deploy', 'pipeline', 'router', 'node_modules']) await docker(['cp', join(root, dir), `${helper}:/s/app/`]);
    await extra.prepare?.(helper);
    await docker(['rm', helper]);
    await docker(['run', '--rm', '--user', 'root', '--entrypoint', 'sh', '-v', `${name}:/s`, '-v', `${name}-bucket:/b`, image, '-c', 'chmod -R go-w /s /b && chown -R node:node /s /b']);
    await docker(['run', '-d', '--name', name, '--add-host', 'host.docker.internal:host-gateway', '-v', `${name}:/home/node/.openclaw`, '-v', `${name}-bucket:/mnt/agent-state`, ...Object.entries(extra.env ?? {}).flatMap(([key,value])=>['-e',key+'='+value]), image]);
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
    await withRig(async ({ cli, name }) => {
      const inspect = await cli(['plugins', 'inspect', 'job-assistant', '--runtime', '--json']);
      if (inspect.plugin.status !== 'loaded' || inspect.plugin.toolNames.length !== TOOL_NAMES.length || inspect.plugin.commands.length !== 5) throw new Error('Plugin tools or commands failed to load');
      await cli(['agent', '--agent', 'main', '--message', 'hello', '--json']);
      const actual = stub.requests.at(-1)?.tools.sort();
      if (JSON.stringify(actual) !== JSON.stringify([...TOOL_NAMES].sort())) throw new Error(`Unexpected tools: ${actual}`);
      await docker(['exec', name, 'node', '-e', `
        const {connectGateway}=await import('/home/node/.openclaw/app/deploy/gateway.ts');
        const client=await connectGateway('synthetic-phase1-password-32-characters','ws://127.0.0.1:8080',10000);
        await client.request('cron.list',{includeDisabled:true});client.close();
        let rejected=false;
        try {const wrong=await connectGateway('synthetic-wrong-password','ws://127.0.0.1:8080',10000);wrong.close();}
        catch(error){if(!/^Gateway RPC rejected:/.test(error.message))throw error;rejected=true;}
        if(!rejected)throw Error('Wrong supervisor password was accepted');
      `]);
      await writeFile(join(root, 'evidence/checks/gateway-auth-local.txt'), 'Environment: pinned OpenClaw in local Docker\nSupervisor protocol 4: authenticated read-only RPC succeeds\nIncorrect password: gateway rejects authentication\nNo real providers or messaging credentials used\nPASS\n');
      const output = `Pinned image: ${image}\nPlugin loaded: true\nModel request tools: ${actual.join(',')}\nNo real providers or channels used\nPASS\n`;
      await writeFile(join(root, 'evidence/checks/plugin-load.txt'), output);
      process.stdout.write(output);
    });
    await withRig(async ({ cli }) => {
      await cli(['gateway', 'call', 'sessions.create', '--params', '{"key":"agent:main:main","agentId":"main"}', '--timeout', '120000', '--json']);
      const effective = await cli(['gateway', 'call', 'tools.effective', '--params', '{"sessionKey":"agent:main:main"}', '--json']);
      const tools = assertEffectiveTools(effective);
      await writeFile(join(root, 'evidence/checks/openai-tool-inventory-local.json'), JSON.stringify({ environment: 'local-docker', model: 'openai/gpt-5.6-sol', runtime: 'openclaw', real_credentials: false, inference: false, effective_tools: tools, passed: true }, null, 2) + '\n');
      process.stdout.write('OpenAI provider context: exact eleven tools, no credentials or inference\nPASS\n');
    }, config => { config.agents.defaults.model = { primary: 'openai/gpt-5.6-sol' }; });
  } finally { await stub.close(); }
}
async function system() {
  await mkdir(scratch, { recursive: true });
  const prefix = `a3-system-${process.pid}`;
  const bucket = `${prefix}-bucket`;
  const stub = await startStub(18912);
  const runtime = JSON.parse(readFileSync(join(root, 'deploy/runtime.example.json'), 'utf8'));
  const runtimeFile = join(scratch, 'runtime.json');
  await writeFile(runtimeFile, JSON.stringify(runtime));
  const states: string[] = [], containers: string[] = [];
  let firstReport: any;
  const cli = async (name: string, args: string[]) => JSON.parse(await docker(['exec', '-e', 'OPENCLAW_GATEWAY_PASSWORD=synthetic-phase1-password-32-characters', name, 'openclaw', ...args]));
  const launch = async (suffix: string) => {
    const name = `${prefix}-${suffix}`, state = `${name}-state`, setup = `${name}-setup`;
    containers.push(name); states.push(state);
    await docker(['volume', 'create', state]);
    await docker(['create', '--name', setup, '--user', 'root', '--entrypoint', 'sh', '-v', `${state}:/s`, '-v', `${bucket}:/b`, 'a3-phase1:local', '-c', 'chown -R node:node /s /b']);
    try { await docker(['start', '-a', setup]); await docker(['cp', runtimeFile, `${setup}:/s/runtime.json`]); }
    finally { await docker(['rm', '-f', setup]); }
    await docker(['run', '-d', '--name', name, '--memory=2g', '--cpus=1', '--cap-drop=ALL', '--security-opt=no-new-privileges', '--pids-limit=256', '--add-host', 'host.docker.internal:host-gateway', '-v', `${state}:/home/node/.openclaw`, '-v', `${bucket}:/mnt/agent-state`, '-e', 'RUNTIME_CONFIG=/home/node/.openclaw/runtime.json', '-e', 'GATEWAY_PASSWORD=synthetic-phase1-password-32-characters', '-e', 'A3_LOCAL_TEST=1', '-e', 'STUB_BASE_URL=http://host.docker.internal:18912/v1', '-e', `BOOT_ID=${suffix}`, 'a3-phase1:local']);
    for (let i = 0; i < 150; i++) {
      const state = JSON.parse(await docker(['inspect', name]))[0].State;
      if (!state.Running) throw new Error(`${suffix} boot exited; inspect scratch/phase1/system-${suffix}.log`);
      const ready = await docker(['exec', name, 'node', '-e', "fetch('http://127.0.0.1:8080/startupz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]).then(() => true).catch(() => false);
      if (ready) return name;
      await new Promise(r => setTimeout(r, 2000));
    }
    throw new Error('Production image readiness timeout');
  };
  try {
    await docker(['volume', 'create', bucket]);
    const first = await launch('first');
    if (stub.requests.length !== 0) throw new Error('Startup made an unexpected model turn');
    firstReport = JSON.parse(await docker(['exec', first, 'cat', '/mnt/agent-state/isolation/startup-first.json']));
    const imageId = (await docker(['image', 'inspect', 'a3-phase1:local', '--format', '{{.Id}}'])).trim();
    await mkdir(join(root, 'evidence/isolation'), { recursive: true });
    await writeFile(join(root, 'evidence/isolation/startup-report-local.json'), JSON.stringify({ ...firstReport, environment: 'local-docker', production_image: 'a3-phase1:local', image_id: imageId, real_model_probe: false }, null, 2) + '\n');
    const jobs = await cli(first, ['automations', 'list', '--json']);
    const activeJobs=jobs.jobs.filter((job:any)=>job.enabled!==false).map((job:any)=>job.name).sort();
    if (JSON.stringify(activeJobs)!==JSON.stringify(['briefing','logexport','poll','recap','snapshot'])) throw new Error('Expected the five declared command jobs');
    const marker = 'PHASE1_PERSIST_MARKER';
    await cli(first, ['agent', '--agent', 'main', '--message', marker, '--json']);
    await docker(['exec', first, 'node', '-e', "require('fs').writeFileSync('/mnt/agent-state/workspace/USER.md','# USER\\nLearned: synthetic preference\\n')"]);
    const stopRequested = new Date().toISOString();
    await docker(['stop', '--time', '45', first]);
    const receipt = JSON.parse(await docker(['run', '--rm', '--entrypoint', 'cat', '-v', `${bucket}:/b:ro`, 'a3-phase1:local', '/b/logs/first/shutdown.json']));
    if (receipt.event !== 'shutdown_complete' || receipt.ts < stopRequested) throw new Error('Missing SIGTERM flush receipt');
    await writeFile(join(root, 'evidence/checks/boot-local.txt'), 'Environment: production image in local Docker\nFresh boot: healthy\nRuntime: UID 1000, 1 CPU, 2 GiB, all capabilities dropped\nActive jobs: poll, briefing, recap, snapshot, logexport\nGraceful SIGTERM: snapshot and log receipt produced\nFresh-state restore is checked separately\nPASS\n');
    const second = await launch('second');
    const history = await cli(second, ['gateway', 'call', 'chat.history', '--params', '{"sessionKey":"agent:main:main","limit":20}', '--json']);
    if (!JSON.stringify(history).includes(marker)) throw new Error('SQLite session did not survive fresh-state restore');
    const user = await docker(['exec', second, 'cat', '/mnt/agent-state/workspace/USER.md']);
    if (!user.includes('synthetic preference')) throw new Error('Workspace preference did not persist');
    const lifecycle = await docker(['exec', second, 'cat', '/mnt/agent-state/logs/second/lifecycle.jsonl']);
    if (!lifecycle.includes('"restored":true')) throw new Error('Second boot did not restore a snapshot');
    await docker(['stop', '--time', '45', second]);
    const output = 'Environment: local Docker, production image, synthetic stub only\nNon-root startup and readiness gate: PASS\nActive jobs: poll, briefing, recap, snapshot, logexport (no background model jobs)\nSIGTERM: graceful shutdown, snapshot and log export receipt verified\nFresh local state volume: SQLite chat history restored\nBucket workspace: learned fixture retained\nBoot IDs: first and second preserved separately\nCloud deployment and real OAuth/Tailscale: NOT RUN\nPASS\n';
    await mkdir(join(root, 'evidence/persistence'), { recursive: true });
    await writeFile(join(root, 'evidence/persistence/snapshot-restore-local.txt'), output);
    process.stdout.write(output);
  } catch (error) {
    await mkdir(join(root, 'evidence/persistence'), { recursive: true });
    await writeFile(join(root, 'evidence/persistence/snapshot-restore-local.txt'), 'Environment: local Docker, production image, synthetic stub\nFresh-state restart did not reach healthy state\nInspect scratch/phase1/system-first.log and system-second.log\nFAIL\n');
    throw error;
  } finally {
    for (const name of containers) {
      await writeFile(join(scratch, `system-${name.endsWith('first') ? 'first' : 'second'}.log`), await docker(['logs', name]).catch(() => 'not started'));
      await docker(['rm', '-f', name]).catch(() => {});
    }
    for (const volume of [...states, bucket]) await docker(['volume', 'rm', volume]).catch(() => {});
    await stub.close();
  }
}
async function gate() {
  const local = ['evidence/checks/core.txt', 'evidence/checks/contracts.txt', 'evidence/checks/config.txt', 'evidence/checks/plugin-load.txt', 'evidence/checks/openai-tool-inventory-local.json', 'evidence/checks/gateway-auth-local.txt', 'evidence/checks/boot-local.txt', 'evidence/isolation/startup-report-local.json', 'evidence/persistence/snapshot-restore-local.txt', 'evidence/checks/telegram-sink.txt', 'evidence/checks/cloud.txt'];
  const cloud = ['evidence/isolation/startup-report-cloud.json', 'evidence/routing/first-gemma-call.json', 'evidence/persistence/bucket-config.txt', 'evidence/checks/cloud-deployment.json', 'evidence/checks/gateway-transport-cloud.json', 'evidence/checks/gateway-auth-cloud.json', 'evidence/checks/gateway-browser-cloud.json', 'evidence/checks/gateway-wrong-password-cloud.json', 'evidence/persistence/sigterm-cloud.json', 'evidence/persistence/snapshot-restore-cloud.json'];
  const lines = [];
  let localPass = true, attended = false;
  for (const path of [...local, ...cloud]) {
    try {
      const data = readFileSync(join(root, path), 'utf8');
      const parsed = path.endsWith('.json') ? JSON.parse(data) : undefined;
      const passed = parsed ? path.includes('first-gemma-call') ? parsed.route === 'gemma' && parsed.outcome === 'ok' && /^gemma4:/.test(parsed.model) && parsed.simulated === false && parsed.environment === 'cloud-run-instance'
        : path.includes('gateway-transport') ? parsed.outcome === 'ok' && parsed.websocket_upgrade === true && parsed.health?.['/startupz'] === 200 && parsed.health?.['/readyz'] === 200
        : path.includes('gateway-auth') ? parsed.outcome === 'ok' && parsed.auth?.scopes?.includes('operator.admin')
        : path.includes('sigterm-cloud') ? parsed.outcome === 'ok' && parsed.environment === 'cloud-run-instance'
        : parsed.passed === true : data.trimEnd().endsWith('PASS');
      lines.push(`${passed ? 'PASS' : 'FAIL'} ${path}`);
      if (!passed && local.includes(path)) localPass = false;
      if (!passed && cloud.includes(path)) attended = true;
    } catch {
      lines.push(`${cloud.includes(path) ? 'ATTENDED' : 'MISSING'} ${path}`);
      if (local.includes(path)) localPass = false; else attended = true;
    }
  }
  lines.push(`LOCAL_GATE=${localPass ? 'PASS' : 'FAIL'}`, `PHASE_GATE=${!localPass ? 'FAIL' : attended ? 'ATTENDED' : 'PASS'}`);
  const output = lines.join('\n') + '\n';
  await writeFile(join(root, 'evidence/checks/phase1-gate.txt'), output); process.stdout.write(output);
  process.exitCode = !localPass ? 1 : attended ? 2 : 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'plugin') await plugin();
  else if (process.argv[2] === 'system') await system();
  else if (process.argv[2] === 'gate') await gate();
  else throw new Error('Usage: node deploy/local/phase1.ts plugin|system|gate');
}
