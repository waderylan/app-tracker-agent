// One planned clean restart of the cloud instance, with its record (PRODUCT_SPEC 12.3, A29).
//
//   node deploy/local/planned-restart.ts [--note TEXT]
//
// Steps, each recorded with its UTC time:
//   1. request the stop and wait for the instance to report stopped
//   2. read the shutdown receipt and the completed snapshot named in it
//   3. start through the v2 API (the SDK's start command does not resume the instance)
//   4. wait for a new boot that restored state and reports healthy
//
// The record is appended to evidence/48h-run/planned-restarts.jsonl. The 3-hour schedule
// (deploy/local/restart-schedule.ps1) runs this script; the restart test (P6-3) runs it once.
import { appendFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gcloud } from './gcloud.ts';

const root = resolve(import.meta.dirname, '../..');
const PROJECT = 'csci-599-hw3', REGION = 'us-west1', INSTANCE = 'job-assistant', BUCKET = 'gs://csci-599-hw3-agent-state';
const INSTANCE_URL = `https://run.googleapis.com/v2/projects/${PROJECT}/locations/${REGION}/instances/${INSTANCE}`;
const sleep = (ms: number) => new Promise<void>(done => setTimeout(done, ms));
const token = () => gcloud('auth', 'print-access-token', `--project=${PROJECT}`).trim();
const events = (filter: string): any[] => JSON.parse(gcloud('logging', 'read', `resource.type="cloud_run_instance" AND resource.labels.instance_name="${INSTANCE}" AND jsonPayload.event:* AND ${filter}`, `--project=${PROJECT}`, '--order=asc', '--limit=200', '--format=json'));

async function instanceState(): Promise<any> {
  return (await fetch(INSTANCE_URL, { headers: { Authorization: `Bearer ${token()}` } })).json();
}

async function waitFor<T>(what: string, timeoutMs: number, probe: () => Promise<T | undefined> | T | undefined): Promise<T> {
  for (const started = Date.now(); Date.now() - started < timeoutMs; await sleep(15000)) {
    const value = await probe();
    if (value !== undefined) return value;
  }
  throw new Error(`Timed out waiting for ${what}`);
}

// `whileStopped` runs after the shutdown receipt is verified and before the start, for changes that must be made while the instance is stopped.
export async function plannedRestart(note = 'planned', whileStopped?: () => Promise<void> | void) {
  const record: any = { v: 1, note, requested_at: new Date().toISOString() };
  const before = events(`timestamp>="${new Date(Date.now() - 6 * 3600000).toISOString()}" AND jsonPayload.event="healthy"`).at(-1);
  record.old_boot_id = before?.jsonPayload.boot_id ?? null;

  const stopped = async () => JSON.stringify(await instanceState()).includes('INSTANCE_STOPPED') || undefined;
  // An instance left stopped by an earlier run of `whileStopped` is not stopped again.
  if (!await stopped()) gcloud('beta', 'run', 'instances', 'stop', INSTANCE, `--project=${PROJECT}`, `--region=${REGION}`, '--quiet');
  await waitFor('the instance to stop', 600000, stopped);
  record.stopped_at = new Date().toISOString();

  const receipt = JSON.parse(gcloud('storage', 'cat', `${BUCKET}/logs/${record.old_boot_id}/shutdown.json`, `--project=${PROJECT}`));
  gcloud('storage', 'cat', `${BUCKET}/${receipt.snapshot_path}/complete.json`, `--project=${PROJECT}`);
  record.shutdown_receipt = { ts: receipt.ts, snapshot_path: receipt.snapshot_path, snapshot_complete: true };

  await whileStopped?.();

  // The v2 start request can return 200 and still leave the instance stopped,
  // so the request is repeated until the instance logs a boot of its own.
  record.start_attempts = 0;
  for (let attempt = 1; attempt <= 4; attempt++) {
    record.start_requested_at = new Date().toISOString();
    record.start_attempts = attempt;
    const response = await fetch(`${INSTANCE_URL}:start`, { method: 'POST', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: '{}' });
    if (!response.ok) { await sleep(20000); continue; }
    const booting = await waitFor('a boot to begin', 360000, () => events(`timestamp>="${record.start_requested_at}" AND jsonPayload.event="state_restored"`)[0]).catch(() => undefined);
    if (booting) break;
  }
  if (!events(`timestamp>="${record.start_requested_at}" AND jsonPayload.event="state_restored"`)[0]) throw new Error('The instance did not start after four attempts');

  const healthy = await waitFor('a new healthy boot', 1200000, () => events(`timestamp>="${record.start_requested_at}" AND jsonPayload.event="healthy"`).at(-1));
  record.new_boot_id = healthy.jsonPayload.boot_id;
  record.healthy_at = healthy.timestamp;
  const restored = events(`jsonPayload.boot_id="${record.new_boot_id}" AND jsonPayload.event="state_restored"`)[0];
  record.state_restored = restored?.jsonPayload.restored === true;
  record.new_boot_differs = record.new_boot_id !== record.old_boot_id;
  record.result = record.state_restored && record.new_boot_differs ? 'PASS' : 'FAIL';

  mkdirSync(join(root, 'evidence/48h-run'), { recursive: true });
  appendFileSync(join(root, 'evidence/48h-run/planned-restarts.jsonl'), JSON.stringify(record) + '\n');
  console.log(JSON.stringify(record));
  if (record.result !== 'PASS') process.exitCode = 1;
  return record;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  const note = process.argv.includes('--note') ? process.argv[process.argv.indexOf('--note') + 1] : 'planned';
  plannedRestart(note).catch(error => { console.error(error.message); process.exitCode = 1; });
}
