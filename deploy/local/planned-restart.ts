// A clean restart verifies saved state before starting and records every outcome.
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { commandDeadline,commandTimeout } from './bounded-process.ts';
import { randomUUID } from 'node:crypto';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';
import { inspectShutdown } from '../cloud-probes.ts';

const PROJECT = 'csci-599-hw3', REGION = 'us-west1', INSTANCE = 'job-assistant';
const INSTANCE_URL = `https://run.googleapis.com/v2/projects/${PROJECT}/locations/${REGION}/instances/${INSTANCE}`;
export const MAX_RECOVERY_MS = 15 * 60000;
const stopped = (state: any) => state.terminalCondition?.reason === 'INSTANCE_STOPPED' || JSON.stringify(state.terminalCondition ?? {}).includes('INSTANCE_STOPPED');

type RestartIO = {
  now(): number; sleep(ms: number): Promise<void>;
  state(): Promise<any>; stop(): void | Promise<void>; start(): Promise<number | {status:number;stopped:boolean;retryImmediately:boolean}>;
  events(filter: string): any[];
  inspect(boot: string, since: string): Promise<any>;
  ready(): Promise<boolean>;
  record(row: any): void;
};
const token = () => gcloud('auth', 'print-access-token', `--project=${PROJECT}`).trim();

type SnapshotReader = { read(path: string): Promise<Uint8Array>; list(prefix: string): Promise<string[]> };
function cloudSnapshotReader(): SnapshotReader {
  const headers = { Authorization: `Bearer ${token()}` };
  const base = 'https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state/o';
  const request = async (url: string) => {
    const response = await fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(commandTimeout(30000)) });
    if (!response.ok) throw Object.assign(Error('Snapshot read failed'),{httpStatus:response.status,code:'HTTP_ERROR'});
    return response;
  };
  return {
    async read(path) { return new Uint8Array(await (await request(`${base}/${encodeURIComponent(path)}?alt=media`)).arrayBuffer()); },
    async list(prefix) {
      const names: string[] = []; let page = '';
      do {
        const query = new URLSearchParams({ prefix, fields: 'items(name),nextPageToken', maxResults: '1000', ...(page ? { pageToken: page } : {}) });
        const result: any = await (await request(`${base}?${query}`)).json();
        names.push(...(result.items ?? []).map((row: any) => row.name)); page = result.nextPageToken ?? '';
      } while (page);
      return names;
    },
  };
}
export async function inspectCloudShutdown(boot: string, since: string, reader?: SnapshotReader) {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(boot)) throw Error('Invalid boot ID');
  const source = reader ?? cloudSnapshotReader();
  const directory = mkdtempSync(join(tmpdir(), 'a3-restart-'));
  const download = async (path: string) => {
    if (!path || path.includes('\\') || path.split('/').some(part => !part || part === '.' || part === '..')) throw Error('Invalid shutdown artifact path');
    const target = resolve(directory, path);
    if (!target.startsWith(resolve(directory) + sep)) throw Error('Invalid shutdown artifact path');
    mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
    writeFileSync(target, await source.read(path), { mode: 0o600 });
    return target;
  };
  try {
    const receipt = JSON.parse(readFileSync(await download(`logs/${boot}/shutdown.json`), 'utf8'));
    if (!/^snapshots\/[a-zA-Z0-9_-]+$/.test(receipt.snapshot_path ?? '') || !new RegExp(`^logs/${boot}/[a-zA-Z0-9_-]+$`).test(receipt.logs_path ?? '')) throw Error('Invalid shutdown artifact locations');
    const manifest = JSON.parse(readFileSync(await download(`${receipt.snapshot_path}/manifest.json`), 'utf8'));
    await download(`${receipt.snapshot_path}/complete.json`);
    if (!Array.isArray(manifest.files) || !manifest.files.length) throw Error('Missing snapshot files');
    for (const file of manifest.files) {
      if (!/^(?:state\/openclaw\.sqlite|agents\/[a-z0-9][a-z0-9_-]*\/agent\/openclaw-agent\.sqlite)$/.test(file.path)) throw Error('Invalid database path');
      await download(`${receipt.snapshot_path}/${file.path}`);
    }
    const logs = await source.list(`${receipt.logs_path}/`);
    const log = logs.find(path => path.startsWith(`${receipt.logs_path}/`) && /\/openclaw-\d{4}-\d{2}-\d{2}\.log(?:\.\d+)?$/.test(path));
    if (!log) throw Error('Missing shutdown log export');
    await download(log);
    return await inspectShutdown({ bucketDir: directory, bootId: boot, stopRequestedAt: since });
  } finally {
    if (!resolve(directory).startsWith(resolve(tmpdir()) + sep)) throw Error('Invalid temporary directory');
    rmSync(directory, { recursive: true, force: true });
  }
}
const io: RestartIO = {
  now: Date.now, sleep: ms => new Promise(done => setTimeout(done, ms)),
  async state() {
    const response = await fetch(INSTANCE_URL, { headers: { Authorization: `Bearer ${token()}` }, signal: AbortSignal.timeout(commandTimeout(30000)) });
    if (!response.ok) throw Object.assign(Error('Instance read failed'),{httpStatus:response.status,code:'HTTP_ERROR'});
    return response.json();
  },
  stop() { gcloud('beta', 'run', 'instances', 'stop', INSTANCE, `--project=${PROJECT}`, `--region=${REGION}`, '--quiet'); },
  async start() {
    const response=await fetch(`${INSTANCE_URL}:start`,{method:'POST',headers:{Authorization:`Bearer ${token()}`,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(commandTimeout(30000))});
    if(!response.ok){await response.body?.cancel();return {status:response.status,stopped:false,retryImmediately:false};}
    const payload=await response.json(),state=payload.response ?? payload;
    return {status:response.status,stopped:stopped(state),retryImmediately:(state.conditions ?? []).some((condition:any)=>condition.type==='Retry'&&condition.reason==='IMMEDIATE_RETRY')};
  },
  events(filter) {
    return JSON.parse(gcloud('logging', 'read', `resource.type="cloud_run_instance" AND resource.labels.instance_name="${INSTANCE}" AND jsonPayload.event:* AND ${filter}`, `--project=${PROJECT}`, '--order=asc', '--limit=500', '--format=json'));
  },
  inspect: inspectCloudShutdown,
  async ready() {
    try { return (await fetch('https://job-assistant-533271794884.us-west1.run.app/readyz', { signal: AbortSignal.timeout(commandTimeout(10000)) })).status === 200; }
    catch { return false; }
  },
  record(row) {
    mkdirSync(join(root, 'evidence/48h-run'), { recursive: true });
    appendFileSync(join(root, 'evidence/48h-run/planned-restarts.jsonl'), JSON.stringify(row) + '\n');
    console.log(JSON.stringify(row));
  },
};

export async function plannedRestart(note = 'planned', whileStopped?: () => Promise<void> | void, operations: RestartIO = io,receiptFile?:string) {
  const began = operations.now(), iso = () => new Date(operations.now()).toISOString();
  const record: any = { v: 1, attempt_id:randomUUID(), note, requested_at: iso(), start_attempts: 0 };
  let stage = 'inspect_current_boot', maintenance = 0;
  let releaseDeadline=commandDeadline(Date.now()+MAX_RECOVERY_MS);
  const probeTimes:any[]=[];
  async function wait<T>(name: string, probe: () => Promise<T | undefined> | T | undefined, until: number): Promise<T> {
    while (operations.now() < until) {
      const remaining=until-operations.now(),at=operations.now();
      let timer:ReturnType<typeof setTimeout>|undefined;
      let value:T|undefined;
      try {value=await Promise.race([Promise.resolve().then(probe),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error(name+' timeout')),remaining);})]);}
      finally {if(timer)clearTimeout(timer);probeTimes.push({stage:name,elapsed_ms:operations.now()-at});}
      if(operations.now()>until)throw Error(name+' deadline exceeded');
      if (value !== undefined) return value;
      await operations.sleep(Math.max(0,Math.min(10000,until-operations.now())));
    }
    throw Error(name + ' timeout');
  }
  try {
    const before = operations.events('jsonPayload.event="state_restored"').at(-1);
    const boot = before?.jsonPayload.boot_id;
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(boot ?? '')) throw Error('No current boot');
    record.old_boot_id = boot;
    record.resumed_stopped = stopped(await operations.state());
    stage = 'stop';
    if (!record.resumed_stopped) await operations.stop();
    await wait('stop', async () => stopped(await operations.state()) ? true : undefined, began + MAX_RECOVERY_MS);
    record.stopped_at = iso(); stage = 'snapshot_verification';
    const check = await operations.inspect(boot, record.resumed_stopped ? before.timestamp : record.requested_at);
    if (check.outcome !== 'ok' || check.boot_id !== boot) throw Error('Snapshot verification failed');
    record.shutdown_receipt = { ts: check.shutdown_completed_at, snapshot_path: check.snapshot_path, snapshot_complete: true };
    if (whileStopped) { releaseDeadline();stage = 'maintenance'; const at = operations.now(); await whileStopped(); maintenance = operations.now() - at; }
    record.maintenance_ms = maintenance;
    const deadline = began + maintenance + MAX_RECOVERY_MS;
    releaseDeadline();releaseDeadline=commandDeadline(Date.now()+Math.max(1,deadline-operations.now()));
    stage = 'start'; let newBoot: any;
    for (let attempt = 1; attempt <= 4 && !newBoot && operations.now() < deadline; attempt++) {
      record.start_attempts = attempt; record.start_requested_at = iso();
      const response=await operations.start();
      const status=typeof response==='number'?response:response.status;
      record.start_responses ??= [];record.start_responses.push({at:iso(),http_status:status,...(typeof response==='number'?{}:{stopped:response.stopped,retry_immediately:response.retryImmediately})});
      if(typeof response!=='number'&&status>=200&&status<300&&response.stopped&&response.retryImmediately)continue;
      if (status < 200 || status >= 300) { record.last_start_http = status; await operations.sleep(10000); continue; }
      const probe = () => operations.events(`timestamp>="${record.start_requested_at}" AND jsonPayload.event="state_restored"`).find(row => row.jsonPayload.boot_id !== boot);
      newBoot = await wait('boot', probe, Math.min(deadline, operations.now() + 30000)).catch(() => undefined);
      if (!newBoot && !stopped(await operations.state())) newBoot = await wait('boot', probe, deadline);
    }
    if (!newBoot) throw Error('No new boot');
    record.new_boot_id = newBoot.jsonPayload.boot_id; record.state_restored = newBoot.jsonPayload.restored === true;
    if (!record.state_restored) throw Error('State not restored');
    stage = 'healthy';
    const healthy = await wait('healthy', () => operations.events(`timestamp>="${newBoot.timestamp}" AND jsonPayload.boot_id="${record.new_boot_id}" AND jsonPayload.event="healthy"`).at(-1), deadline);
    record.healthy_at = healthy.timestamp;
    stage = 'public_readiness';
    await wait('public readiness', async () => await operations.ready() ? true : undefined, deadline);
    record.ready_at = iso(); record.new_boot_differs = true;
    record.total_elapsed_ms = operations.now() - began; record.recovery_elapsed_ms = record.total_elapsed_ms - maintenance;
    record.final_start_to_ready_ms = operations.now() - Date.parse(record.start_requested_at);
    if (record.recovery_elapsed_ms > MAX_RECOVERY_MS) throw Error('Recovery limit exceeded');
    record.result = 'PASS';
    return record;
  } catch(error:any) {
    record.http_status=error.httpStatus ?? null;record.error_name=error.name;
    record.error_code=error.code ?? (error.name==='TimeoutError'?'HTTP_TIMEOUT':'RECOVERY_FAILED');
    record.result = 'FAIL'; record.failure_stage = stage; record.total_elapsed_ms = operations.now() - began;
    throw Error(`Restart failed during ${stage}; inspect the recorded attempt`);
  } finally { releaseDeadline();record.probe_timings=probeTimes;record.completed_at = iso(); if(receiptFile){mkdirSync(dirname(receiptFile),{recursive:true});appendFileSync(receiptFile,JSON.stringify(record)+'\n');}else operations.record(record); }
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  const at = process.argv.indexOf('--note');
  plannedRestart(at >= 0 ? process.argv[at + 1] : 'planned').catch(error => { console.error(error.message); process.exitCode = 1; });
}
