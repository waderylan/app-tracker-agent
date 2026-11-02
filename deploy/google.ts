import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const execute = promisify(execFile);
export async function bootstrapGoogle(file: string, stateDir: string, env: NodeJS.ProcessEnv, run = execute) {
  let temporary: string | undefined;
  try {
    const data = JSON.parse(await readFile(file, 'utf8'));
    const credentials = data.credentials?.installed;
    if (typeof data.account !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.account) || typeof data.calendarId !== 'string' || !data.calendarId || data.calendarId.startsWith('-') || !credentials?.client_id || !credentials?.client_secret || data.token?.email !== data.account || data.token?.client !== 'pipeline' || !data.token?.refresh_token || !env.GOG_KEYRING_PASSWORD) throw new Error('Invalid Google bootstrap');
    await mkdir(stateDir, { recursive: true, mode: 0o700 });
    temporary = await mkdtemp(join(stateDir, 'google-bootstrap-'));
    const credentialFile = join(temporary, 'credentials.json'), tokenFile = join(temporary, 'token.json');
    await writeFile(credentialFile, JSON.stringify(data.credentials), { mode: 0o600 });
    await writeFile(tokenFile, JSON.stringify(data.token), { mode: 0o600 });
    const options = { env: { ...env, GOG_KEYRING_BACKEND: 'file' }, timeout: 30000, maxBuffer: 1024 * 1024, windowsHide: true };
    await run('gog', ['--client', 'pipeline', '--no-input', 'auth', 'credentials', 'set', credentialFile], options);
    await run('gog', ['--client', 'pipeline', '--no-input', 'auth', 'tokens', 'import', tokenFile], options);
    return { TEST_GMAIL: data.account as string, TEST_CALENDAR_ID: data.calendarId as string };
  } catch {
    throw new Error('Google credential bootstrap failed; details suppressed');
  } finally {
    if (temporary) await rm(temporary, { recursive: true, force: true });
  }
}
