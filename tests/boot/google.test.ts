import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bootstrapGoogle } from '../../deploy/google.ts';

test('Google bootstrap imports only the pipeline grant into local keyring and removes plaintext import files', async () => {
  const root = await mkdtemp(join(tmpdir(), 'a3-google-'));
  try {
    const file = join(root, 'mounted.json'), state = join(root, 'state');
    const data = { account: 'student@example.com', calendarId: 'calendar-id', credentials: { installed: { client_id: 'synthetic-id', client_secret: 'synthetic-secret' } }, token: { client: 'pipeline', email: 'student@example.com', refresh_token: 'synthetic-refresh' } };
    await writeFile(file, JSON.stringify(data));
    const seen: string[][] = [];
    const run: any = async (command: string, args: string[], options: any) => {
      assert.equal(command, 'gog'); assert.equal(options.env.GOG_KEYRING_BACKEND, 'file');
      assert.equal(options.env.XDG_CONFIG_HOME, join(state, 'config'));
      seen.push(args.slice(0, -1));
      const contents = JSON.parse(await readFile(args.at(-1)!, 'utf8'));
      assert.deepEqual(contents, args.includes('credentials') ? data.credentials : data.token);
    };
    assert.deepEqual(await bootstrapGoogle(file, state, { GOG_KEYRING_PASSWORD: 'synthetic-password', XDG_CONFIG_HOME: join(state, 'config') }, run), { TEST_GMAIL: data.account, TEST_CALENDAR_ID: data.calendarId });
    assert.equal(seen.length, 2); assert.deepEqual(await readdir(state), []);
    data.token.client = 'simulator'; await writeFile(file, JSON.stringify(data));
    await assert.rejects(bootstrapGoogle(file, state, { GOG_KEYRING_PASSWORD: 'synthetic' }, run), /details suppressed/);
    assert.equal(seen.length, 2);
    data.token.client = 'pipeline'; await writeFile(file, JSON.stringify(data));
    await assert.rejects(bootstrapGoogle(file, state, { GOG_KEYRING_PASSWORD: 'synthetic' }, (async () => { throw new Error('synthetic-refresh'); }) as any), error => !String(error).includes('synthetic-refresh'));
    assert.deepEqual(await readdir(state), []);
  } finally { await rm(root, { recursive: true, force: true }); }
});
