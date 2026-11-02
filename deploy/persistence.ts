import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { clock } from '../pipeline/src/core/clock.ts';

type SnapshotOptions = { stateDir: string; bucketDir: string; bootId: string };
type RestoreOptions = { stateDir: string; bucketDir: string };
type FileEntry = { path: string; sha256: string; bytes: number };
type Manifest = { v: 1; boot_id: string; created_at: string; files: FileEntry[] };

// Adapted from https://github.com/openclaw/openclaw/blob/v2026.10.9/src/state/secret-state-tables.ts -- credential-bearing tables in the pinned runtime.
const secretTables = [
  'audit_identity_keys', 'apns_registrations', 'channel_ingress_events', 'channel_pairing_requests',
  'clawhub_promotion_claims', 'config_revision_keys', 'device_auth_tokens', 'device_bootstrap_tokens',
  'device_identities', 'device_pairing_join_codes', 'device_pairing_paired', 'gateway_origin_device_tokens',
  'mcp_oauth_pending_authorizations', 'mcp_oauth_stores', 'native_hook_relay_bridges',
  'secret_store_entries', 'web_push_subscriptions', 'worker_environment_credentials',
  'auth_profile_state', 'auth_profile_stores', 'session_suggestions',
];
const safeId = (value: string) => /^[a-zA-Z0-9_-]{1,100}$/.test(value);
const databasePath = (value: string) => value === 'state/openclaw.sqlite' || /^agents\/[a-z0-9][a-z0-9_-]*\/agent\/openclaw-agent\.sqlite$/.test(value);
const digest = (value: Buffer | string) => createHash('sha256').update(value).digest('hex');

async function noSymlinks(path: string): Promise<void> {
  const absolute = resolve(path);
  let current = parse(absolute).root;
  for (const component of relative(current, absolute).split(sep).filter(Boolean)) {
    current = join(current, component);
    try {
      if ((await lstat(current)).isSymbolicLink()) throw new Error('Persistence paths cannot contain symlinks');
    } catch (error: any) {
      if (error.code === 'ENOENT') return;
      throw error;
    }
  }
}

async function child(root: string, path: string): Promise<string> {
  if (!path || isAbsolute(path) || path.includes('\\') || path.includes(':') || path.split('/').some(part => part === '..' || part === '.' || !part)) throw new Error('Unsafe persistence path');
  const target = resolve(root, path);
  const within = relative(resolve(root), target);
  if (!within || within.startsWith(`..${sep}`) || isAbsolute(within)) throw new Error('Persistence path escapes root');
  await noSymlinks(target);
  return target;
}

function separate(stateDir: string, bucketDir: string) {
  const state = resolve(stateDir);
  const bucket = resolve(bucketDir);
  if (state === bucket || state.startsWith(bucket + sep) || bucket.startsWith(state + sep)) throw new Error('State and bucket paths must be separate');
}

function openAIStore(value: string): string | undefined {
  const store = JSON.parse(value);
  if (!store || typeof store !== 'object' || !store.profiles || typeof store.profiles !== 'object' || Array.isArray(store.profiles)) throw new Error('Unknown auth profile store shape');
  const profiles = Object.fromEntries(Object.entries(store.profiles).filter(([, profile]: [string, any]) => profile?.provider === 'openai' && profile?.type === 'oauth'));
  if (!Object.keys(profiles).length) return undefined;
  return JSON.stringify({ version: store.version ?? 1, profiles });
}

function sanitize(path: string) {
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA secure_delete=ON; PRAGMA foreign_keys=OFF;');
    const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map(row => row.name));
    const recognizedSecretTables = new Set([...secretTables, 'auth_profile_store']);
    for (const table of tables) {
      if (/(?:auth|secret|credential|token)/i.test(table) && !recognizedSecretTables.has(table) && !['cron_job_runtime_authorities', 'worker_turn_tool_authorities'].includes(table)) throw new Error(`Unknown credential table: ${table}`);
    }
    const profiles = tables.has('auth_profile_store') ? db.prepare('SELECT store_key, store_json FROM auth_profile_store').all() as { store_key: string; store_json: string }[] : [];
    db.exec('BEGIN IMMEDIATE');
    for (const table of secretTables) if (tables.has(table)) db.exec(`DELETE FROM "${table}"`);
    if (tables.has('auth_profile_store')) {
      db.exec('DELETE FROM auth_profile_store');
      for (const row of profiles) {
        const store = openAIStore(row.store_json);
        if (store) db.prepare('INSERT INTO auth_profile_store (store_key, store_json, updated_at) VALUES (?, ?, ?)').run(row.store_key, store, Date.now());
      }
    }
    if (tables.has('config_machine_state')) {
      const rows = db.prepare("SELECT state_key, value_json FROM config_machine_state WHERE state_key LIKE 'authProfiles.%'").all() as { state_key: string; value_json: string }[];
      db.exec("DELETE FROM config_machine_state WHERE state_key LIKE 'authProfiles.%' OR state_key LIKE 'nodeHost.%' OR state_key LIKE 'webPush.vapidKeys%'");
      for (const row of rows) {
        if (row.state_key !== 'authProfiles.store') continue;
        const store = openAIStore(row.value_json);
        if (store) db.prepare('INSERT INTO config_machine_state (state_key, value_json, updated_at_ms) VALUES (?, ?, ?)').run(row.state_key, store, Date.now());
      }
    }
    db.exec('COMMIT; VACUUM;');
    const integrity = db.prepare('PRAGMA integrity_check').get() as any;
    if (integrity.integrity_check !== 'ok') throw new Error('Snapshot SQLite integrity check failed');
  } finally { db.close(); }
}

async function databaseFiles(stateDir: string): Promise<string[]> {
  await noSymlinks(stateDir);
  const files: string[] = [];
  const candidates = ['state/openclaw.sqlite'];
  const agents = await child(stateDir, 'agents');
  try {
    for (const entry of await readdir(agents, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) throw new Error('Agent directory cannot be a symlink');
      if (entry.isDirectory() && /^[a-z0-9][a-z0-9_-]*$/.test(entry.name)) candidates.push(`agents/${entry.name}/agent/openclaw-agent.sqlite`);
    }
  } catch (error: any) { if (error.code !== 'ENOENT') throw error; }
  for (const name of candidates) {
    const path = await child(stateDir, name);
    try { if ((await lstat(path)).isFile()) files.push(name); } catch (error: any) { if (error.code !== 'ENOENT') throw error; }
  }
  return files;
}

export async function snapshot({ stateDir, bucketDir, bootId }: SnapshotOptions): Promise<{ path: string; manifest: Manifest }> {
  if (!safeId(bootId)) throw new Error('Invalid boot ID');
  separate(stateDir, bucketDir);
  const createdAt = clock().now().toISOString();
  const name = `${createdAt.replace(/[:.]/g, '-')}-${bootId}-${randomUUID()}`;
  const target = await child(bucketDir, `snapshots/${name}`);
  const staging = await child(stateDir, `snapshot-staging/${randomUUID()}`);
  await mkdir(staging, { recursive: true, mode: 0o700 });
  const manifest: Manifest = { v: 1, boot_id: bootId, created_at: createdAt, files: [] };
  try {
    const files = await databaseFiles(stateDir);
    if (!files.length) throw new Error('No OpenClaw state databases to snapshot');
    for (const name of files) {
      const source = await child(stateDir, name);
      const staged = await child(staging, name);
      await mkdir(dirname(staged), { recursive: true, mode: 0o700 });
      const db = new DatabaseSync(source, { readOnly: true });
      try { await backup(db, staged); } finally { db.close(); }
      sanitize(staged);
      const body = await readFile(staged);
      const destination = await child(target, name);
      await mkdir(dirname(destination), { recursive: true, mode: 0o700 });
      await copyFile(staged, destination);
      manifest.files.push({ path: name, sha256: digest(body), bytes: body.length });
    }
    const serialized = JSON.stringify(manifest, null, 2) + '\n';
    await writeFile(await child(target, 'manifest.json'), serialized, { mode: 0o600, flag: 'wx' });
    await writeFile(await child(target, 'complete.json'), JSON.stringify({ manifest_sha256: digest(serialized) }) + '\n', { mode: 0o600, flag: 'wx' });
    return { path: target, manifest };
  } finally { await rm(staging, { recursive: true, force: true }); }
}

async function verifiedSnapshot(path: string): Promise<Manifest> {
  const raw = await readFile(await child(path, 'manifest.json'), 'utf8');
  const complete = JSON.parse(await readFile(await child(path, 'complete.json'), 'utf8'));
  if (complete.manifest_sha256 !== digest(raw)) throw new Error('Snapshot manifest checksum mismatch');
  const manifest = JSON.parse(raw) as Manifest;
  if (manifest.v !== 1 || !safeId(manifest.boot_id) || !Number.isFinite(Date.parse(manifest.created_at)) || !Array.isArray(manifest.files) || !manifest.files.length) throw new Error('Invalid snapshot manifest');
  const seen = new Set<string>();
  for (const file of manifest.files) {
    if (!databasePath(file.path) || seen.has(file.path)) throw new Error('Unsafe snapshot database path');
    seen.add(file.path);
    const body = await readFile(await child(path, file.path));
    if (body.length !== file.bytes || digest(body) !== file.sha256) throw new Error('Snapshot database checksum mismatch');
  }
  return manifest;
}

export async function restoreLatest({ stateDir, bucketDir }: RestoreOptions): Promise<{ restored: boolean; path?: string; files?: string[] }> {
  separate(stateDir, bucketDir);
  await noSymlinks(stateDir);
  const snapshots = await child(bucketDir, 'snapshots');
  let entries;
  try { entries = await readdir(snapshots, { withFileTypes: true }); } catch (error: any) { if (error.code === 'ENOENT') return { restored: false }; throw error; }
  const completed: { path: string; manifest: Manifest }[] = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error('Snapshot directory cannot be a symlink');
    if (!entry.isDirectory()) continue;
    const path = await child(snapshots, entry.name);
    try {
      await lstat(await child(path, 'complete.json'));
    } catch (error: any) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    const manifest = await verifiedSnapshot(path);
    completed.push({ path, manifest });
  }
  const latest = completed.sort((a, b) => b.manifest.created_at.localeCompare(a.manifest.created_at) || b.path.localeCompare(a.path))[0];
  if (!latest) return { restored: false };
  for (const file of latest.manifest.files) {
    await child(stateDir, file.path);
    await child(stateDir, file.path + '-wal');
    await child(stateDir, file.path + '-shm');
  }
  for (const file of latest.manifest.files) {
    const destination = await child(stateDir, file.path);
    await mkdir(dirname(destination), { recursive: true, mode: 0o700 });
    for (const suffix of ['-wal', '-shm']) {
      const sidecar = await child(stateDir, file.path + suffix);
      await rm(sidecar, { force: true });
    }
    await copyFile(await child(latest.path, file.path), destination);
  }
  return { restored: true, path: latest.path, files: latest.manifest.files.map(file => file.path) };
}

export async function exportLogs({ logDir, bucketDir, bootId }: { logDir: string; bucketDir: string; bootId: string }): Promise<{ path: string; files: string[] }> {
  if (!safeId(bootId)) throw new Error('Invalid boot ID');
  await noSymlinks(logDir);
  const path = await child(bucketDir, `logs/${bootId}/${clock().now().toISOString().replace(/[:.]/g, '-')}-${randomUUID()}`);
  let entries;
  try { entries = await readdir(logDir, { withFileTypes: true }); } catch (error: any) { if (error.code === 'ENOENT') return { path, files: [] }; throw error; }
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error('Log export cannot follow symlinks');
    if (!entry.isFile() || !/^openclaw-\d{4}-\d{2}-\d{2}\.log(?:\.\d+)?$/.test(entry.name)) continue;
    await mkdir(path, { recursive: true, mode: 0o700 });
    await copyFile(await child(logDir, entry.name), await child(path, entry.name));
    files.push(entry.name);
  }
  return { path, files };
}
