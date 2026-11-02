import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { snapshot, restoreLatest, exportLogs } from '../../deploy/persistence.ts';

async function rig() {
  const root = await mkdtemp(join(tmpdir(), 'hw3-persistence-'));
  const stateDir = join(root, 'state');
  const bucketDir = join(root, 'bucket');
  const database = join(stateDir, 'agents/main/agent/openclaw-agent.sqlite');
  await mkdir(dirname(database), { recursive: true });
  const db = new DatabaseSync(database);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE memory (value TEXT); CREATE TABLE auth_profile_store (store_key TEXT PRIMARY KEY, store_json TEXT, updated_at INTEGER); CREATE TABLE auth_profile_state (state_key TEXT PRIMARY KEY, state_json TEXT, updated_at INTEGER);');
  db.prepare('INSERT INTO memory VALUES (?)').run('synthetic learned preference');
  db.prepare('INSERT INTO auth_profile_store VALUES (?, ?, ?)').run('primary', JSON.stringify({ version: 1, profiles: { 'openai:default': { type: 'oauth', provider: 'openai', access: 'SYNTHETIC_OPENAI_ACCESS', refresh: 'SYNTHETIC_OPENAI_REFRESH', expires: 2000000000000 }, 'nim:default': { type: 'api_key', provider: 'nvidia', key: 'SYNTHETIC_NIM_SECRET' } } }), 1);
  db.prepare('INSERT INTO auth_profile_state VALUES (?, ?, ?)').run('primary', JSON.stringify({ secret: 'SYNTHETIC_OTHER_AUTH' }), 1);
  await writeFile(join(stateDir, 'gog-keyring'), 'SYNTHETIC_GOOGLE_SECRET');
  await writeFile(join(stateDir, 'auth-profiles.json'), 'SYNTHETIC_OLD_AUTH');
  return { root, stateDir, bucketDir, database, db };
}

test('online backup captures committed WAL data, removes other credentials, and restores after loss', async () => {
  const rigged = await rig();
  const { root, stateDir, bucketDir, database, db } = rigged;
  try {
    const taken = await snapshot({ stateDir, bucketDir, bootId: 'boot-one' });
    assert.equal(taken.manifest.files.length, 1);
    const saved = await readFile(join(taken.path, taken.manifest.files[0].path));
    assert.ok(saved.includes(Buffer.from('SYNTHETIC_OPENAI_REFRESH')));
    assert.ok(!saved.includes(Buffer.from('SYNTHETIC_NIM_SECRET')));
    assert.ok(!saved.includes(Buffer.from('SYNTHETIC_OTHER_AUTH')));
    assert.ok(!saved.includes(Buffer.from('SYNTHETIC_GOOGLE_SECRET')));
    db.prepare('UPDATE memory SET value=?').run('changed after snapshot');
    db.close();
    await rm(stateDir, { recursive: true });
    const restored = await restoreLatest({ stateDir, bucketDir });
    assert.equal(restored.restored, true);
    const resumed = new DatabaseSync(database);
    try {
      assert.equal(resumed.prepare('SELECT value FROM memory').get()!.value, 'synthetic learned preference');
      const profiles = JSON.parse(resumed.prepare('SELECT store_json FROM auth_profile_store').get()!.store_json as string).profiles;
      assert.deepEqual(Object.keys(profiles), ['openai:default']);
      assert.equal(resumed.prepare('SELECT COUNT(*) AS n FROM auth_profile_state').get()!.n, 0);
    } finally { resumed.close(); }
    assert.deepEqual((await readdir(stateDir)).sort(), ['agents']);
  } finally {
    if (db.isOpen) db.close();
    await rm(root, { recursive: true, force: true });
  }
});

test('global state is backed up with its secret-table and machine-state exclusions', async () => {
  const { root, stateDir, bucketDir, db } = await rig();
  let global: DatabaseSync | undefined;
  try {
    await mkdir(join(stateDir, 'state'));
    global = new DatabaseSync(join(stateDir, 'state/openclaw.sqlite'));
    global.exec('CREATE TABLE cron_jobs (id TEXT); INSERT INTO cron_jobs VALUES (\'job-one\'); CREATE TABLE secret_store_entries (name TEXT, value TEXT); CREATE TABLE config_machine_state (state_key TEXT PRIMARY KEY, value_json TEXT, updated_at_ms INTEGER);');
    global.prepare('INSERT INTO secret_store_entries VALUES (?, ?)').run('google', 'SYNTHETIC_GLOBAL_GOOGLE');
    global.prepare('INSERT INTO config_machine_state VALUES (?, ?, ?)').run('nodeHost.secret', 'SYNTHETIC_NODE_SECRET', 1);
    global.prepare('INSERT INTO config_machine_state VALUES (?, ?, ?)').run('authProfiles.store', JSON.stringify({ version: 1, profiles: { 'openai:default': { type: 'oauth', provider: 'openai', access: 'SYNTHETIC_SHARED_OPENAI_ACCESS', refresh: 'SYNTHETIC_SHARED_OPENAI_REFRESH', expires: 2000000000000 }, 'nvidia:default': { type: 'api_key', provider: 'nvidia', key: 'SYNTHETIC_SHARED_NVIDIA_SECRET' } } }), 1);
    const taken = await snapshot({ stateDir, bucketDir, bootId: 'boot-global' });
    const raw = await readFile(join(taken.path, 'state/openclaw.sqlite'));
    assert.ok(!raw.includes(Buffer.from('SYNTHETIC_GLOBAL_GOOGLE')));
    assert.ok(!raw.includes(Buffer.from('SYNTHETIC_NODE_SECRET')));
    assert.ok(!raw.includes(Buffer.from('SYNTHETIC_SHARED_NVIDIA_SECRET')));
    assert.ok(raw.includes(Buffer.from('SYNTHETIC_SHARED_OPENAI_REFRESH')));
    const saved = new DatabaseSync(join(taken.path, 'state/openclaw.sqlite'), { readOnly: true });
    try { assert.equal(saved.prepare('SELECT id FROM cron_jobs').get()!.id, 'job-one'); } finally { saved.close(); }
  } finally {
    global?.close();
    db.close();
    await rm(root, { recursive: true, force: true });
  }
});

test('incomplete snapshots are ignored, completed corruption and unsafe paths are refused', async () => {
  const { root, stateDir, bucketDir, db } = await rig();
  try {
    const taken = await snapshot({ stateDir, bucketDir, bootId: 'boot-valid' });
    await mkdir(join(bucketDir, 'snapshots/zzz-partial'));
    await writeFile(join(bucketDir, 'snapshots/zzz-partial/manifest.json'), '{}');
    db.close();
    assert.equal((await restoreLatest({ stateDir, bucketDir })).path, taken.path);
    await writeFile(join(taken.path, taken.manifest.files[0].path), 'corrupt');
    await assert.rejects(restoreLatest({ stateDir, bucketDir }), /checksum/);
    await assert.rejects(snapshot({ stateDir, bucketDir, bootId: '../escape' }), /boot ID/);
    await assert.rejects(snapshot({ stateDir, bucketDir: join(stateDir, 'bucket'), bootId: 'boot' }), /separate/);
  } finally { if (db.isOpen) db.close(); await rm(root, { recursive: true, force: true }); }
});

test('unknown credential storage fails before any complete snapshot is published', async () => {
  const { root, stateDir, bucketDir, db } = await rig();
  try {
    db.exec('CREATE TABLE future_auth_tokens (value TEXT)');
    await assert.rejects(snapshot({ stateDir, bucketDir, bootId: 'boot-unknown' }), /Unknown credential table/);
    assert.equal((await restoreLatest({ stateDir, bucketDir })).restored, false);
  } finally { db.close(); await rm(root, { recursive: true, force: true }); }
});

test('complete markers cannot hide missing files or unrecognized auth stores', async () => {
  const { root, stateDir, bucketDir, db } = await rig();
  try {
    const taken = await snapshot({ stateDir, bucketDir, bootId: 'boot-complete' });
    await rm(join(taken.path, taken.manifest.files[0].path));
    await assert.rejects(restoreLatest({ stateDir, bucketDir }), /ENOENT/);
    db.prepare('UPDATE auth_profile_store SET store_json=?').run('{"unknown_credentials":"SYNTHETIC_SECRET"}');
    await assert.rejects(snapshot({ stateDir, bucketDir, bootId: 'boot-badshape' }), /Unknown auth profile store shape/);
  } finally { db.close(); await rm(root, { recursive: true, force: true }); }
});

test('snapshot refuses directory junctions rather than following another state tree', async () => {
  const { root, stateDir, bucketDir, db } = await rig();
  try {
    const outside = join(root, 'outside');
    await mkdir(outside);
    await symlink(outside, join(stateDir, 'agents/escape'), process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(snapshot({ stateDir, bucketDir, bootId: 'boot-link' }), /symlink/);
  } finally { db.close(); await rm(root, { recursive: true, force: true }); }
});

test('restore refuses a destination junction before replacing state', async () => {
  const { root, stateDir, bucketDir, db } = await rig();
  try {
    await snapshot({ stateDir, bucketDir, bootId: 'boot-restore-link' });
    db.close();
    const outside = join(root, 'outside');
    await mkdir(outside);
    await rm(join(stateDir, 'agents/main'), { recursive: true });
    await symlink(outside, join(stateDir, 'agents/main'), process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(restoreLatest({ stateDir, bucketDir }), /symlink/);
    assert.deepEqual(await readdir(outside), []);
  } finally { if (db.isOpen) db.close(); await rm(root, { recursive: true, force: true }); }
});

test('log exports are boot-scoped and never overwrite previous exports', async () => {
  const root = await mkdtemp(join(tmpdir(), 'hw3-logexport-'));
  try {
    const logDir = join(root, 'logs');
    const bucketDir = join(root, 'bucket');
    await mkdir(logDir);
    await writeFile(join(logDir, 'openclaw-2026-11-01.log'), 'first boot evidence');
    await writeFile(join(logDir, 'keyring'), 'do not export');
    const one = await exportLogs({ logDir, bucketDir, bootId: 'boot-one' });
    await writeFile(join(logDir, 'openclaw-2026-11-01.log'), 'second boot evidence');
    const two = await exportLogs({ logDir, bucketDir, bootId: 'boot-two' });
    assert.notEqual(one.path, two.path);
    assert.equal(await readFile(join(one.path, one.files[0]), 'utf8'), 'first boot evidence');
    assert.equal(await readFile(join(two.path, two.files[0]), 'utf8'), 'second boot evidence');
    assert.deepEqual(one.files, ['openclaw-2026-11-01.log']);
  } finally { await rm(root, { recursive: true, force: true }); }
});
