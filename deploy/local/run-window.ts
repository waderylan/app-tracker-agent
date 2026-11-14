// Delivers the simulator's live drip for an operating window (PRODUCT_SPEC 12.2, SIMULATOR_SPEC 11).
//
//   node deploy/local/run-window.ts --showcase-start 2026-11-10T06:30:00Z
//
// Runs `simulator live` at 1x against the test inbox and calendar until the showcase window ends.
// The simulator pauses delivery while the cloud pipeline's backlog is high, so this copies the
// bucket's latest journal files to scratch/sim/journal-mirror every minute for it to read.
// Start it after seed-window.ts finishes and the instance has written a poll summary.
// Keep the laptop awake. Stop it with Ctrl+C; running it again with the same arguments resumes.
// The simulator's per-second output goes to scratch/sim/live.log.
import { spawn, type ChildProcess } from 'node:child_process';
import { closeSync, mkdirSync, openSync, renameSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';
import { simulatorArguments, prepareWindow } from './seed-window.ts';
import { claimSupervisor } from './supervisor-lock.ts';

const PROJECT = 'csci-599-hw3', BUCKET = 'gs://csci-599-hw3-agent-state';
let MIRROR: string, STAGING: string, STATE: string;
function transportEvent(type: string, fields: object) {
  appendFileSync(join(STATE, 'transport-events.jsonl'), JSON.stringify({ ts: new Date().toISOString(), type, ...fields }) + '\n');
}
const pacificDate = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(ms);

function mirror() {
  // Journal files are named by Pacific date; the day before covers the hours after midnight.
  // Each copy lands in a staging folder and is renamed into place, so the simulator never sees the file missing.
  for (const ms of [Date.now() - 86400000, Date.now()]) {
    const name = `journal-${pacificDate(ms)}.jsonl`;
    try { gcloud('storage', 'cp', `${BUCKET}/${name}`, join(STAGING, name), `--project=${PROJECT}`); renameSync(join(STAGING, name), join(MIRROR, name)); }
    catch (error: any) {
      appendFileSync(join(STAGING, 'mirror-errors-private.log'), `${new Date().toISOString()} ${name} ${error.stack}\n${error.stdout ?? ''}\n${error.stderr ?? ''}\n`);
      transportEvent('journal_mirror_failed', { object: name, code: error.code ?? 'COPY_FAILED', next_retry_seconds: 60 });
    }
  }
}

async function main() {
  const showcaseStart = process.argv[process.argv.indexOf('--showcase-start') + 1];
  if (!showcaseStart || !Number.isFinite(Date.parse(showcaseStart))) throw new Error('Usage: run-window.ts --showcase-start ISO');
  const paths = await prepareWindow(showcaseStart);
  const lease=claimSupervisor(join(paths.state,'live-supervisor.lock'));
  process.once('exit',()=>lease.release());
  MIRROR = paths.mirror; STAGING = paths.staging; STATE = paths.state;
  mkdirSync(MIRROR, { recursive: true });
  mkdirSync(STAGING, { recursive: true });
  mirror();
  const timer = setInterval(mirror, 60000);
  const log = openSync(paths.log, 'a');
  let child: ChildProcess, stopping = false;
  // The simulator exits when it cannot read a poll summary; it resumes from its state, so start it again.
  function start() {
    child = spawn('node', ['simulator/src/cli.ts', 'live', ...simulatorArguments(showcaseStart), '--journal-dir', MIRROR], { cwd: root, stdio: ['ignore', log, log], windowsHide: true });
    child.on('exit', code => {
      transportEvent('simulator_process_exit', { native_exit: code, retry: code !== 0 && !stopping });
      if (code !== 0 && !stopping) { setTimeout(start, 30000); return; }
      clearInterval(timer); closeSync(log); console.log(`simulator live exited with code ${code}`); process.exitCode = code ?? 1;
    });
  }
  start();
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => { stopping = true; child.kill(signal); });

}
if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) main().catch(error => { console.error(error.message); process.exitCode = 1; });
