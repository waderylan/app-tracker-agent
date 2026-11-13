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
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join,dirname } from 'node:path';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';
import { ENV_FILE } from './owner-env.ts';
import { plannedRestart } from './planned-restart.ts';
import { runtime } from '../../simulator/src/runtime.ts';
import { preserveSeedMemory } from './seed-memory.ts';

const PROJECT = 'csci-599-hw3', BUCKET = 'gs://csci-599-hw3-agent-state';
export function windowPaths(showcaseStart: string, base = root) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(showcaseStart) || !Number.isFinite(Date.parse(showcaseStart))) throw new Error('Use a UTC showcase start');
  const start = new Date(showcaseStart).toISOString();
  const state = join(base, 'scratch/sim/windows', start.replace(/[:.]/g, '-'));
  return { start, state, mirror: join(state, 'journal-mirror'), staging: join(state, 'journal-staging'), clock: join(state, 'seed-clock.txt'), log: join(state, 'live.log') };
}
export const SIM_CONFIG = join(root, 'scratch/sim/config.json');

export function simulatorArguments(showcaseStart: string) {
  const config = JSON.parse(readFileSync(SIM_CONFIG, 'utf8')), paths = windowPaths(showcaseStart);
  return ['--state', paths.state, '--showcase-start', paths.start, '--config', SIM_CONFIG, '--execute', '--confirm-account', config.targets.account, '--confirm-calendar', config.targets.calendar];
}

export async function prepareWindow(showcaseStart: string, args = simulatorArguments(showcaseStart)) {
  const options: Record<string, any> = {};
  for (let i = 0; i < args.length; i++) options[args[i].slice(2)] = args[i] === '--execute' ? true : args[++i];
  options['journal-dir'] = windowPaths(showcaseStart).mirror;
  const app = await runtime(options);
  await app.core.state();
  return windowPaths(showcaseStart);
}

function seed(showcaseStart: string) {
  const args = ['simulator/src/cli.ts', 'seed', ...simulatorArguments(showcaseStart), '--pipeline-adapter', 'phase2', '--clock-file', windowPaths(showcaseStart).clock, '--env-file', ENV_FILE];
  const result = spawnSync('node', args, { cwd: root, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
  console.log(result.stdout);
  if (result.status !== 0 || result.error) throw new Error('The seed process failed; the instance stays stopped');
  const summary = JSON.parse(result.stdout.trim().split(/\r?\n/).at(-1)!);
  if (summary.seed_complete !== true) throw new Error('The seed run did not complete; the instance stays stopped');
}

function upload(showcaseStart: string) {
  const journal = join(windowPaths(showcaseStart).state, 'assistant/journal');
  const files = readdirSync(journal).filter(name => name.endsWith('.jsonl'));
  if (!files.some(name => name.startsWith('ledger-')) || !files.some(name => name.startsWith('journal-'))) throw new Error('The seeding run produced no journal or ledger');
  // A failed poll reports an empty backlog, so the simulator can call an unprocessed seed complete.
  const rows = files.filter(name => name.startsWith('journal-')).flatMap(name => readFileSync(join(journal, name), 'utf8').trim().split('\n').map(line => JSON.parse(line)));
  const polls = rows.filter(row => row.type === 'poll_summary').sort((a, b) => a.ts.localeCompare(b.ts));
  if (!polls.length || polls.at(-1).pending_backlog !== 0 || polls.at(-1).active_flags.some((flag: string) => /^(poll_failed|mail_auth_failure|mail_source_failure|calendar_source_failure)$/.test(flag)) || !rows.some(row => row.type === 'email_processed')) throw new Error('The last seeding poll failed or processed no email; run the seed again');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  // Nothing to archive when an earlier attempt already moved the files.
  try { gcloud('storage', 'mv', `${BUCKET}/*.jsonl`, `${BUCKET}/archive/${stamp}/`, `--project=${PROJECT}`); } catch (error: any) { if (!/matched no objects/.test(String(error.stderr))) throw error; }
  gcloud('storage', 'cp', ...files.map(name => join(journal, name)), `${BUCKET}/`, `--project=${PROJECT}`);
  console.log(`archived to archive/${stamp}/, uploaded ${files.length} files`);
}

export async function seedWindow(showcaseStart: string, dependencies: { prepare: typeof prepareWindow; restart: typeof plannedRestart; seed: typeof seed; upload: typeof upload; memory?: typeof preserveSeedMemory } = { prepare: prepareWindow, restart: plannedRestart, seed, upload, memory: preserveSeedMemory },receiptFile?:string) {
  await dependencies.prepare(showcaseStart);
  return dependencies.restart('seed-window', async () => { await dependencies.memory?.(join(windowPaths(showcaseStart).state, 'assistant/journal')); dependencies.seed(showcaseStart); dependencies.upload(showcaseStart); },undefined,receiptFile);
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  const showcaseStart = process.argv[process.argv.indexOf('--showcase-start') + 1];
  if (!showcaseStart || !Number.isFinite(Date.parse(showcaseStart))) throw new Error('Usage: seed-window.ts --showcase-start ISO');
  const outIndex=process.argv.indexOf('--out'),output=outIndex>=0?process.argv[outIndex+1]:undefined;
  if(output&&existsSync(output))throw Error('Seed receipt exists; inspect or resume instead of repeating inserts');
  seedWindow(showcaseStart,undefined,output?join(dirname(output),'planned-restarts.jsonl'):undefined).then(result=>{const at=process.argv.indexOf('--out');if(at>=0){const output=process.argv[at+1];mkdirSync(dirname(output),{recursive:true});writeFileSync(output,JSON.stringify({status:'PASS',scope:'Seed import/upload and cloud restart only; post-restore poll, memory comparison and preflight remain required',finished_at:new Date().toISOString(),recovery:result},null,2)+'\n');}}).catch(error => { console.error(error.message); process.exitCode = 1; });
}
