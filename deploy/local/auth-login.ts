import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const scratch = join(root, 'scratch/phase1');
const exec = promisify(execFile);
export const authContainer = 'a3-openai-cloud-login';
export const authVolume = 'a3-openai-cloud-auth';

export function authorizationUrl(log: string): string | undefined {
  const clean = log.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
  for (const candidate of clean.match(/https:\/\/auth\.openai\.com\/oauth\/authorize\?[^\s\x1b]+/g) ?? []) {
    const url = new URL(candidate);
    if (url.searchParams.get('response_type') === 'code' && url.searchParams.get('state') && url.searchParams.get('code_challenge') && url.searchParams.get('redirect_uri') === 'http://127.0.0.1:1455/auth/callback') return url.href;
  }
}

export const callbackBridge = `
import { createServer, createConnection } from 'node:net';
import { spawn } from 'node:child_process';
const sockets = new Set();
const bridge = createServer(client => {
  const upstream = createConnection({host:'127.0.0.1',port:1455});
  sockets.add(client); sockets.add(upstream);
  client.on('error',()=>upstream.destroy()); upstream.on('error',()=>client.destroy());
  client.on('close',()=>{sockets.delete(client);upstream.destroy();});
  upstream.on('close',()=>{sockets.delete(upstream);client.destroy();});
  client.pipe(upstream); upstream.pipe(client);
});
bridge.listen(1456,'0.0.0.0',()=>{
  const login=spawn('openclaw',['models','auth','login','--provider','openai','--method','oauth'],{stdio:'inherit'});
  login.on('error',()=>{process.exitCode=1;bridge.close();});
  login.on('exit',code=>{process.exitCode=code??1;for(const socket of sockets)socket.destroy();bridge.close();});
  process.on('SIGTERM',()=>login.kill('SIGTERM'));
});
`;

async function docker(args: string[]) {
  const result = await exec('docker', args, { timeout: 120000, maxBuffer: 4 * 1024 * 1024 });
  return result.stdout;
}

export async function startLogin() {
  await mkdir(scratch, { recursive: true });
  const entry = join(scratch, 'auth-entry.mjs');
  await writeFile(entry, callbackBridge);
  const existing = await docker(['inspect', authContainer]).then(s => JSON.parse(s)[0]).catch(() => undefined);
  if (existing && !existing.State.Running && existing.State.ExitCode === 0) return { status: 'complete', container: authContainer, volume: authVolume };
  if (!existing?.State.Running) {
    if (existing) await docker(['rm', authContainer]);
    await docker(['volume', 'create', authVolume]);
    await docker(['run', '--rm', '--user', 'root', '--entrypoint', 'sh', '-v', `${authVolume}:/s`, 'a3-phase1:local', '-c', 'chown node:node /s && chmod 700 /s']);
    await docker(['create', '-it', '--name', authContainer, '--entrypoint', 'node', '-e', 'BROWSER=/bin/true', '-e', 'OPENCLAW_OAUTH_CALLBACK_HOST=127.0.0.1', '-p', '127.0.0.1:1455:1456', '-v', `${authVolume}:/home/node/.openclaw`, 'a3-phase1:local', '/tmp/auth-entry.mjs']);
    await docker(['cp', entry, `${authContainer}:/tmp/auth-entry.mjs`]);
    await docker(['start', authContainer]);
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const url = authorizationUrl(await docker(['logs', authContainer]));
    if (url) {
      const manifest = { status: 'awaiting browser sign-in', container: authContainer, volume: authVolume, authorizeUrl: url };
      await writeFile(join(scratch, 'auth-login.json'), JSON.stringify(manifest, null, 2));
      return { status: manifest.status, container: authContainer, volume: authVolume, linkFile: 'scratch/phase1/auth-login.json' };
    }
    const state = JSON.parse(await docker(['inspect', authContainer]))[0].State;
    if (!state.Running) throw new Error('OpenAI login ended before generating a browser URL');
    await sleep(1000);
  }
  throw new Error('OpenAI login did not generate a URL within one minute');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] !== 'start') throw new Error('Usage: node deploy/local/auth-login.ts start');
  process.stdout.write(JSON.stringify(await startLogin()) + '\n');
}
