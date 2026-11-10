// Seeds the test inbox and the assistant's history before an operating window (P6-3; PRODUCT_SPEC 12.2, SIMULATOR_SPEC 11).
//
//   node deploy/local/seed-window.ts --showcase-start 2026-11-10T06:30:00Z
//
// While the cloud instance is stopped (a planned restart, recorded like any other):
//   1. the simulator imports the history into the test inbox and calendar, and the local pipeline processes it in seeding mode
//   2. the bucket's journal, ledger and routing files move to archive/<stamp>/
//   3. the seeding run's journal, ledger and routing files are uploaded to the bucket root
// The instance then starts, restores the uploaded files and does not reprocess the history.
//
// Needs the simulator sign-in (renew-google.ts age), the private config scratch/sim/config.json,
// and the owner's authorization for the inbox inserts, which cannot be deleted. Run output goes to scratch/sim/.
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';
import { ENV_FILE } from './owner-env.ts';
import { plannedRestart } from './planned-restart.ts';

const PROJECT = 'csci-599-hw3', BUCKET = 'gs://csci-599-hw3-agent-state';
export const SIM_STATE = join(root, 'scratch/sim/window-run');
export const SIM_CONFIG = join(root, 'scratch/sim/config.json');

export function simulatorArguments(showcaseStart: string) {
  const config = JSON.parse(readFileSync(SIM_CONFIG, 'utf8'));
  return ['--state', SIM_STATE, '--showcase-start', showcaseStart, '--config', SIM_CONFIG, '--execute', '--confirm-account', config.targets.account, '--confirm-calendar', config.targets.calendar];
}

function seed(showcaseStart: string) {
  const args = ['simulator/src/cli.ts', 'seed', ...simulatorArguments(showcaseStart), '--pipeline-adapter', 'phase2', '--clock-file', join(root, 'scratch/sim/seed-clock.txt'), '--env-file', ENV_FILE];
  const result = spawnSync('node', args, { cwd: root, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
  console.log(result.stdout);
  const summary = JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1)!);
  if (result.status !== 0 || summary.seed_complete !== true) throw new Error('The seed run did not complete; the instance stays stopped');
}

function upload() {
  const journal = join(SIM_STATE, 'assistant/journal');
  const files = readdirSync(journal).filter(name => name.endsWith('.jsonl'));
  if (!files.some(name => name.startsWith('ledger-')) || !files.some(name => name.startsWith('journal-'))) throw new Error('The seeding run produced no journal or ledger');
  // A failed poll reports an empty backlog, so the simulator can call an unprocessed seed complete.
  const polls = files.filter(name => name.startsWith('journal-')).flatMap(name => readFileSync(join(journal, name), 'utf8').trim().split('\n').map(line => JSON.parse(line))).filter(row => row.type === 'poll_summary').sort((a, b) => a.ts.localeCompare(b.ts));
  if (polls.at(-1)?.active_flags.some((flag: string) => /^(poll_failed|mail_source_failure|calendar_source_failure)$/.test(flag)) || !polls.some(row => Object.values<number>(row.counts).some(count => count > 0))) throw new Error('The last seeding poll failed or processed no email; run the seed again');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  // Nothing to archive when an earlier attempt already moved the files.
  try { gcloud('storage', 'mv', `${BUCKET}/*.jsonl`, `${BUCKET}/archive/${stamp}/`, `--project=${PROJECT}`); } catch (error: any) { if (!/matched no objects/.test(String(error.stderr))) throw error; }
  gcloud('storage', 'cp', ...files.map(name => join(journal, name)), `${BUCKET}/`, `--project=${PROJECT}`);
  console.log(`archived to archive/${stamp}/, uploaded ${files.length} files`);
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  const showcaseStart = process.argv[process.argv.indexOf('--showcase-start') + 1];
  if (!showcaseStart || !Number.isFinite(Date.parse(showcaseStart))) throw new Error('Usage: seed-window.ts --showcase-start ISO');
  plannedRestart('seed-window', () => { seed(showcaseStart); upload(); }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
