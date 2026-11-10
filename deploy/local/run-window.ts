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
import { spawn } from 'node:child_process';
import { closeSync, mkdirSync, openSync } from 'node:fs';
import { join } from 'node:path';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';
import { simulatorArguments } from './seed-window.ts';

const PROJECT = 'csci-599-hw3', BUCKET = 'gs://csci-599-hw3-agent-state';
const MIRROR = join(root, 'scratch/sim/journal-mirror');
const pacificDate = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(ms);

function mirror() {
  // Journal files are named by Pacific date; the day before covers the hours after midnight.
  for (const ms of [Date.now() - 86400000, Date.now()]) {
    const name = `journal-${pacificDate(ms)}.jsonl`;
    try { gcloud('storage', 'cp', `${BUCKET}/${name}`, join(MIRROR, name), `--project=${PROJECT}`); } catch { /* the day's file does not exist yet */ }
  }
}

const showcaseStart = process.argv[process.argv.indexOf('--showcase-start') + 1];
if (!showcaseStart || !Number.isFinite(Date.parse(showcaseStart))) throw new Error('Usage: run-window.ts --showcase-start ISO');
mkdirSync(MIRROR, { recursive: true });
mirror();
const timer = setInterval(mirror, 60000);
const log = openSync(join(root, 'scratch/sim/live.log'), 'a');
const child = spawn('node', ['simulator/src/cli.ts', 'live', ...simulatorArguments(showcaseStart), '--journal-dir', MIRROR], { cwd: root, stdio: ['ignore', log, log] });
child.on('exit', code => { clearInterval(timer); closeSync(log); console.log(`simulator live exited with code ${code}`); process.exitCode = code ?? 1; });
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal));
