// Renews the test account's Google sign-in (PRODUCT_SPEC 12.2, AGENTS.md "Google sign-in").
//
//   node deploy/local/renew-google.ts pipeline [--apply]   sign in, store the token for the cloud, optionally restart
//   node deploy/local/renew-google.ts simulator            sign in the simulator client (laptop only)
//   node deploy/local/renew-google.ts age                  print each sign-in's age; exit 1 when one is 4 days or older
//
// The OAuth app stays in Testing status, where Google ends a sign-in 7 days after consent
// (invalid_grant; the poll then reports mail_auth_failure and calendar_source_failure).
// Renew at least every 4 days. The browser consent step needs the owner at the keyboard:
// sign in as the test account, choose Advanced, then "Go to ... (unsafe)", tick every box, Continue.
//
// `pipeline` adds a new version of the Secret Manager secret a3-google-pipeline. The instance
// reads it at boot, so the next restart (the 3-hour schedule, or --apply) uses it. No secret value is printed.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,resolve,sep } from 'node:path';
import { boundedProcess } from './bounded-process.ts';
import { gcloud } from './gcloud.ts';
import { plannedRestart } from './planned-restart.ts';

export const MAX_AGE_DAYS = 4;
const PROJECT = 'csci-599-hw3', SECRET = 'a3-google-pipeline';

// What each client was granted at its first sign-in; a renewal must request the same scopes.
const GRANTS = {
  pipeline: ['--services', 'gmail,calendar', '--gmail-scope', 'read-send', '--extra-scopes', 'https://www.googleapis.com/auth/gmail.compose'],
  simulator: ['--services', 'gmail,calendar', '--gmail-scope', 'readonly', '--extra-scopes', 'https://www.googleapis.com/auth/gmail.insert'],
} as const;
type Client = keyof typeof GRANTS;

const gog = (client: Client, ...args: string[]) => boundedProcess('gog', ['--client', client, ...args],60000);
// Each client has exactly one signed-in account: the test account.
const account = (client: Client) => JSON.parse(gog(client, 'auth', 'list', '--json')).accounts[0];

export function signInAges() {
  return (['pipeline', 'simulator'] as Client[]).map(client => {
    const row = account(client);
    return { client, created_at: row?.created_at as string | undefined, days: row ? (Date.now() - Date.parse(row.created_at)) / 86400000 : Infinity };
  });
}

function renew(client: Client, email: string) {
  const before = account(client);
  const result = spawnSync('gog', ['--client', client, 'auth', 'add', email, '--force-consent', '--timeout=15m', ...GRANTS[client]], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('gog sign-in failed or was cancelled');
  const after = account(client);
  if (!after || (before && JSON.stringify([...after.scopes].sort()) !== JSON.stringify([...before.scopes].sort()))) throw new Error('The renewed grant has different scopes; tick every box on the consent page');
  console.log(`${client} sign-in renewed at ${after.created_at}`);
}

function storeForCloud(email: string) {
  const directory = mkdtempSync(join(tmpdir(), 'a3-google-'));
  try {
    const tokenFile = join(directory, 'token.json'), payloadFile = join(directory, 'pipeline.json');
    gog('pipeline', 'auth', 'tokens', 'export', email, '--out', tokenFile, '--overwrite');
    // Keep the account, calendar and OAuth client from the current secret; only the token changes.
    const current = JSON.parse(gcloud('secrets', 'versions', 'access', 'latest', `--secret=${SECRET}`, `--project=${PROJECT}`));
    writeFileSync(payloadFile, JSON.stringify({ ...current, token: JSON.parse(readFileSync(tokenFile, 'utf8')) }), { mode: 0o600 });
    gcloud('secrets', 'versions', 'add', SECRET, `--data-file=${payloadFile}`, `--project=${PROJECT}`);
    console.log(`Stored a new version of ${SECRET}. The next boot uses it.`);
  } finally { if(!resolve(directory).startsWith(resolve(tmpdir())+sep))throw Error('Invalid token temporary directory');rmSync(directory, { recursive: true, force: true }); }
}

async function main() {
  const [command, ...flags] = process.argv.slice(2);
  if (command === 'age') {
    const ages = signInAges();
    for (const { client, created_at, days } of ages) console.log(`${client}: signed in ${created_at ?? 'never'} (${Number.isFinite(days) ? days.toFixed(1) : 'n/a'} days ago)`);
    if (ages.some(row => row.days >= MAX_AGE_DAYS)) { console.log(`Renew: a sign-in is ${MAX_AGE_DAYS} days old or older.`); process.exitCode = 1; }
    return;
  }
  if (command !== 'pipeline' && command !== 'simulator') throw new Error('Usage: renew-google.ts pipeline [--apply] | simulator | age');
  const email = account(command).email as string;
  renew(command, email);
  if (command === 'pipeline') {
    storeForCloud(email);
    if (flags.includes('--apply')) await plannedRestart('google-renewal');
    else console.log('Run `node deploy/local/planned-restart.ts --note google-renewal` to apply it now.');
  }
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) main().catch(error => { console.error(error.message); process.exitCode = 1; });
