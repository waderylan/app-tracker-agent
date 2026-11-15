// Laptop tasks for the owner-authorized operating attempt (PRODUCT_SPEC 12.2-12.4, L67).
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, appendFileSync, mkdirSync, existsSync, openSync, closeSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { root, ollamaListsModel } from './live-agent.ts';
import { gcloud, refreshUnauthorized } from './gcloud.ts';
import { signInAges, MAX_AGE_DAYS } from './renew-google.ts';
import { plannedRestart } from './planned-restart.ts';
import { windowPaths } from './seed-window.ts';
import { verifyLatestPoll } from './preflight.ts';
import { coverage } from './coverage.ts';
import { boundedProcess } from './bounded-process.ts';
import { reconcileScenario,assertScenarioIsolation } from './reconcile-scenario.ts';
import { windowDates } from './window-dates.ts';
import { verifyRecovery } from './recovery-verification.ts';
import { deployedHealth, currentLearnedHash } from './attempt-health.ts';
import { operatingAuthorized, nimObservation, summarizeHealth } from './attempt-policy.ts';
import { claimSupervisor } from './supervisor-lock.ts';

export function attemptPaths(name:string,base=root) {
 if(!/^v[1-9][0-9]*$/.test(name))throw Error('Run name must be v1, v2, ...');
 const directory=join(base,'evidence/48h-run',name==='v1'?'':name),prefix=name==='v1'?'v1-':'';
 return {directory,prefix,manifest:join(directory,prefix+'window.json'),scratch:join(base,'scratch/run-'+name)};
}
const runIndex=process.argv.indexOf('--run'),runName=runIndex<0?'v1':process.argv[runIndex+1];
const paths=attemptPaths(runName),directory=paths.directory,manifestFile=paths.manifest,scratch=paths.scratch;
process.env.A3_PROCESS_LOG_DIR ??= join(scratch, 'process-failures');
const artifact=(name:string)=>join(directory,paths.prefix+name);
const seedReceipt=runName==='v1'?join(root,'evidence/checks/phase6-run-v1-seed.json'):artifact('seed.json');
const health=(label:string,memory?:string)=>deployedHealth(label,memory,{privateDir:scratch,evidenceDir:directory,prefix:runName+'-health-'});
const project = 'csci-599-hw3';
const origin = 'https://job-assistant-533271794884.us-west1.run.app';
const iso = () => new Date().toISOString();
const load = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
function save(file: string, row: any) {
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, JSON.stringify(row, null, 2) + '\n'); renameSync(temp, file);
}
function event(type: string, fields: any = {}) {
  appendFileSync(artifact('events.jsonl'), JSON.stringify({ ts: iso(), type, ...fields }) + '\n');
}
const pacific = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(ms);
function lines(file: string): any[] {
  if (!existsSync(file)) return [];
  const text = readFileSync(file, 'utf8');
  return text.slice(0, text.lastIndexOf('\n') + 1).split('\n').filter(Boolean).map(line => JSON.parse(line));
}
export function canRestart(window: any, now = Date.now()) {
  return operatingAuthorized(window) && window.status === 'RUNNING' && Number.isFinite(Date.parse(window.actual_start)) &&
    Number.isFinite(Date.parse(window.planned_end)) && now >= Date.parse(window.actual_start) && now < Date.parse(window.planned_end);
}
export function startBounds(window: any, now = Date.now()) {
  if(!operatingAuthorized(window))throw Error('Full admission checks remain unverified');
  if (window.actual_start) throw Error('The actual start is already recorded; resume without resetting it');
  if (window.status !== 'READY' || !Number.isFinite(Date.parse(window.placement)) || now < Date.parse(window.placement)) throw Error('Attempt is not ready or placement is not due');
  return { ...window, status: 'RUNNING', actual_start: new Date(now).toISOString(), planned_end: new Date(now + 48 * 3600000).toISOString() };
}
export function runPreflight(label: string) {
  label += '-' + Date.now();
  const output = artifact(`preflight-${label}.txt`);
  const log = openSync(join(scratch, `preflight-${label}.log`), 'a');
  try {
    try {
      const transcript=boundedProcess(process.execPath,['deploy/local/preflight.ts','--out',output],5*60000);
      writeFileSync(log,transcript);event('preflight',{label,result:'PASS',native_exit:0});
    } catch(error: any) {writeFileSync(log, (error.stdout ?? '') + (error.stderr ?? '') + '\n' + error.message);event('preflight',{label,result:'FAIL'});throw error;}
  } finally { closeSync(log); }
}

async function observe() {
  const window = load(manifestFile);
  if (window.actual_end) return;
  if (!window.actual_start) {
    const paths = windowPaths(window.placement);
    const deliveries = lines(join(paths.state, 'delivery.jsonl'));
    const { readdirSync } = await import('node:fs');
    const journal = join(paths.state, 'assistant/journal');
    const rows = existsSync(journal) ? readdirSync(journal).filter(name => /^journal-.*\.jsonl$/.test(name)).flatMap(name => lines(join(journal, name))) : [];
    const poll = rows.filter(row => row.type === 'poll_summary').at(-1);
    const processed = rows.filter(row => row.type === 'email_processed');
    const pending = { ts: iso(), status: window.status, imported_history_emails: deliveries.filter(row => row.type === 'delivery' && row.gmail_message_id).length,
      expected_history_emails: window.history_emails, processed_emails: new Set(processed.map(row => row.email_id)).size, processed_versions: processed.length,
      seed_health: poll ? { replay_ts: poll.ts, pending_backlog: poll.pending_backlog, gemma_ok: poll.gemma_ok, nim_ok: poll.nim_ok, active_flags: poll.active_flags } : null,
      note: 'Setup/placement pending; operating clock has not started' };
    appendFileSync(artifact('observations.jsonl'), JSON.stringify(pending) + '\n');
    save(artifact('latest.json'), pending); event('monitor_pending', { status: window.status }); return;
  }
  const checks: any[] = [];
  const check = async (name: string, fn: () => any) => {
    try { checks.push({ name, result: 'PASS', detail: await fn() }); }
    catch (error: any) {
      checks.push({ name, result: 'FAIL', detail: { code: error.code ?? 'CHECK_FAILED', http_status: error.httpStatus ?? null, error_name: error.name } });
      appendFileSync(join(scratch, 'observation-errors-private.log'), `${iso()} ${name} ${error.stack ?? error}\n`);
    }
  };
  // Credential ages are checked before any live operation. Monitoring never runs consent.
  const ages = signInAges();
  const fresh = ages.every(row => Number.isFinite(row.days) && row.days < MAX_AGE_DAYS);
  checks.push({ name: 'google_age', result: fresh ? 'PASS' : 'FAIL', detail: ages });
  if (!fresh) { event('google_renewal_required'); }
  let token: string | undefined;
  await check('cloud_credentials', () => { token = gcloud('auth', 'print-access-token', `--project=${project}`).trim(); if (!token) throw Error(); return 'available'; });
  async function request(url: string, optional = false) {
    if (!token) throw Error('No cloud credential');
    const read = await refreshUnauthorized(token, value => fetch(url, { headers: { Authorization: `Bearer ${value}` }, signal: AbortSignal.timeout(30000) }), () => gcloud('auth', 'print-access-token', `--project=${project}`).trim());
    token = read.token;
    if (read.refreshed) event('cloud_token_refresh', { action: 'observe', original_http_status: 401 });
    const response = read.response;
    if (optional && response.status === 404) return null;
    if (!response.ok) throw Object.assign(Error('Cloud read failed'), { httpStatus: response.status });
    return response;
  }
  await check('running_image', async () => {
    const state: any = await (await request(`https://run.googleapis.com/v2/projects/${project}/locations/us-west1/instances/job-assistant`))!.json();
    const image = state.containerStatuses?.[0]?.imageDigest;
    if (state.terminalCondition?.state !== 'CONDITION_SUCCEEDED' || image !== window.expected_image) throw Error();
    return { image, generation: state.generation };
  });
  for (const path of ['/startupz', '/readyz']) await check(path, async () => {
    const status = (await fetch(origin + path, { signal: AbortSignal.timeout(15000) })).status;
    if (status !== 200) throw Error(); return status;
  });
  await check('local_model', async () => { if (!await ollamaListsModel()) throw Error(); return 'gemma4:e4b installed'; });
  await check('ac_power', () => {
    const result = spawnSync('powershell', ['-NoProfile', '-Command', '(Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus -ErrorAction Stop | Select-Object -First 1).PowerOnline'], { encoding: 'utf8', timeout: 15000, windowsHide: true });
    if (result.status !== 0 || result.stdout.trim() !== 'True') throw Error(); return 'connected';
  });
  const paths = windowPaths(window.placement);
  let rows: any[] = [];
  await check('production_poll', async () => {
    for (const date of windowDates(window.actual_start,new Date(Math.min(Date.now(),Date.parse(window.actual_end ?? window.planned_end))).toISOString())) {
      const response = await request(`https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state/o/${encodeURIComponent(`journal-${date}.jsonl`)}?alt=media`, true);
      if (response) rows.push(...(await response.text()).trim().split('\n').filter(Boolean).map(line => JSON.parse(line)));
    }
    verifyLatestPoll(rows);
    const latest = rows.filter(row => row.type === 'poll_summary' && Date.parse(row.ts) <= Date.now()).sort((a, b) => a.ts.localeCompare(b.ts)).at(-1);
    if (latest.gemma_ok !== true || (latest.active_flags ?? []).includes('gemma_unreachable')) throw Error('Local pipeline inference unavailable');
    let routing: any[] = [];
    if (latest.nim_ok !== true || (latest.active_flags ?? []).includes('prep_pending')) {
      try {
        const object = `routing-poll-${pacific(Date.parse(latest.ts))}.jsonl`;
        const response = await request(`https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state/o/${encodeURIComponent(object)}?alt=media`, true);
        if (response) routing = (await response.text()).split('\n').filter(Boolean).map(line => JSON.parse(line));
      } catch (error: any) { appendFileSync(join(scratch, 'observation-errors-private.log'), `${iso()} model_attribution ${error.stack}\n`); }
    }
    checks.push(nimObservation(latest, routing));
    const prepFlags = (latest.active_flags ?? []).filter((flag: string) => flag.startsWith('prep_'));
    if (prepFlags.length) checks.push({ name: 'interview_prep', result: 'WARN', scope: 'feature', detail: { observed_in_poll: latest.ts, flags: prepFlags } });
    return { ts: latest.ts, pending_backlog: latest.pending_backlog, gemma_ok: latest.gemma_ok, nim_ok: latest.nim_ok, active_flags: latest.active_flags };
  });
  const beforeEnd = Date.now() < Date.parse(window.planned_end);
  await check('simulator_progress', () => {
    const state = load(join(paths.state, 'state.json'));
    const receipts = readFileSync(join(paths.state, 'delivery.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
    const live = receipts.filter(row => row.type === 'delivery' && row.gmail_message_id && Date.parse(row.planned_at) >= Date.parse(window.placement));
    // The simulator's showcase can end seconds before the independently measured observation window.
    const expectedCursor = Math.min(Date.now(), Date.parse(window.placement) + 48 * 3600000 - 1000);
    if (beforeEnd && expectedCursor - Date.parse(state.cursor) > 5 * 60000) throw Error();
    return { cursor: state.cursor, delivered_live: live.length, expected_live: window.live_emails,
      processed_live: live.filter(row => rows.some(item => item.type === 'email_processed' && item.email_id === row.email_id)).length };
  });
  const latest = { ts: iso(), ...summarizeHealth(checks), checks };
  appendFileSync(artifact('observations.jsonl'), JSON.stringify(latest) + '\n');
  save(artifact('latest.json'), latest);
  console.log(JSON.stringify(latest));
  if (!beforeEnd && !window.actual_end) {
    window.actual_end = iso(); window.observation_cutoff = window.planned_end; window.status = 'OBSERVATION_COMPLETE';
    window.result = 'REVIEW_REQUIRED'; save(manifestFile, window); event('observation_complete');
  }
  const previous = existsSync(join(scratch, 'coverage-at.txt')) ? Number(readFileSync(join(scratch, 'coverage-at.txt'), 'utf8')) : 0;
  if (Date.now() - previous >= 3600000 || !beforeEnd) {
    const end = new Date(Math.min(Date.now(), Date.parse(window.planned_end))).toISOString();
    try {
      const result = coverage(window.actual_start, end,join(directory,'planned-restarts.jsonl'));
      writeFileSync(artifact('coverage.md'), result.markdown + '\n');
      save(artifact('coverage.json'), { generated_at: iso(), from: window.actual_start, through: end, partial: beforeEnd, ...result.summary });
      writeFileSync(join(scratch, 'coverage-at.txt'), String(Date.now()));
    } catch (error: any) { appendFileSync(join(scratch, 'coverage-errors-private.log'), `${iso()} ${error.stack ?? error}\n`); event('coverage_failed'); }
  }
}

async function live() {
  const lease = claimSupervisor(join(scratch, 'live-task.lock'));
  process.once('exit', () => lease.release());
  let window = load(manifestFile);
  if (window.actual_end || (window.planned_end && Date.now() >= Date.parse(window.planned_end))) return;
  if (!window.actual_start) {
    // A task can be exercised before admission without launching a simulator or writing a clock.
    if (window.status !== 'READY' || Date.now() < Date.parse(window.placement)) { event('live_pending', { status: window.status }); return; }
    if (load(seedReceipt).status !== 'PASS') throw Error('No successful seed receipt');
    const readyAt = Date.parse(window.ready_at);
    if (!Number.isFinite(readyAt) || Date.now() - readyAt > 2 * 3600000) throw Error('Setup verification is stale');
    runPreflight('start');
    health('start',readFileSync(join(scratch,'memory-before.txt'),'utf8').trim());
    window = startBounds(window); save(manifestFile, window); event('attempt_started', { actual_start: window.actual_start, planned_end: window.planned_end });
  } else if (!canRestart(window)) { throw Error('Attempt is not running'); }
  const log = openSync(join(scratch, 'live-supervisor.log'), 'a');
  const child = spawn(process.execPath, ['deploy/local/run-window.ts', '--showcase-start', window.placement], { cwd: root, stdio: ['ignore', log, log], windowsHide: true });
  save(join(scratch, 'live-process.json'), { pid: process.pid, parent_started_at: new Date(performance.timeOrigin).toISOString(), child_pid: child.pid, ts: iso() });
  event('simulator_launched');
  try {
    const code = await new Promise<number | null>((resolve, reject) => { child.once('error', reject); child.once('exit', resolve); });
    event('simulator_exit', { native_exit: code });
    if (code !== 0) process.exitCode = 1;
  } finally { closeSync(log); }
}

async function restart() {
  const lease = claimSupervisor(join(scratch, 'operation.lock'));
  try { await restartLocked(); } finally { lease.release(); }
}
async function restartLocked() {
  const window = load(manifestFile);
  if (!canRestart(window)) { event('restart_skipped', { status: window.status }); return; }
  const ages = signInAges();
  if (ages.some(row => !Number.isFinite(row.days) || row.days >= MAX_AGE_DAYS)) throw Error('Google consent renewal is required');
  let memory:string|undefined,recovery:any;
  const label='restart-'+Date.now();
  await verifyRecovery([
    {name:'memory_before',run:()=>{memory=currentLearnedHash();return {sha256:memory};}},
    {name:'cloud_recovery',run:async()=>{event('planned_restart_started');recovery=await plannedRestart('scheduled',undefined,undefined,join(directory,'planned-restarts.jsonl'));return recovery;}},
    {name:'production_poll',run:()=>waitForProductionPoll(recovery.ready_at,false,15*60000)},
    {name:'preflight',run:()=>{runPreflight(label);return {label,boot_id:recovery.new_boot_id};}},
    {name:'restored_state',run:()=>health(label,memory)},
  ],receipt=>{save(join(directory,`recovery-followup-${receipt.attempt_id}.json`),receipt);save(join(directory,'recovery-followup-latest.json'),receipt);});
  event('planned_restart_verified',{boot_id:recovery.new_boot_id});
  await observe();
}

export async function waitForProductionPoll(after: string, empty: boolean, timeoutMs: number) {
  const deadline = Date.now() + timeoutMs;
  let token = gcloud('auth', 'print-access-token', `--project=${project}`).trim();
  while (Date.now() < deadline) {
    const object = encodeURIComponent(`journal-${pacific(Date.now())}.jsonl`);
    const read = await refreshUnauthorized(token, value => fetch(`https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state/o/${object}?alt=media`, { headers: { Authorization: `Bearer ${value}` }, signal: AbortSignal.timeout(30000) }), () => gcloud('auth', 'print-access-token', `--project=${project}`).trim());
    token = read.token;
    if (read.refreshed) event('cloud_token_refresh', { action: 'post_restore_poll', after, original_http_status: 401 });
    const response = read.response;
    if (response.ok) {
      const rows = (await response.text()).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
      const poll = rows.filter(row => row.type === 'poll_summary' && Date.parse(row.ts) >= Date.parse(after) && Date.parse(row.ts) <= Date.now()).at(-1);
      if (poll) {
        verifyLatestPoll([poll]);
        if (empty && poll.pending_backlog !== 0) throw Error('Post-seed cloud poll has a backlog');
        event('post_restore_poll', { after, poll_at: poll.ts, pending_backlog: poll.pending_backlog });
        return poll;
      }
    } else if (response.status !== 404) {const error:any=Error('Post-restore journal read failed');error.httpStatus=response.status;throw error;}
    await new Promise(done => setTimeout(done, 30000));
  }
  throw Error('No completed post-restore production poll within the observation deadline');
}

async function prepare() {
  const receipt = seedReceipt;
  const until = Date.now() + 10 * 3600000;
  while (!existsSync(receipt)) {
    if (Date.now() >= until) throw Error('Seed completion receipt unavailable after ten hours');
    const processFile = join(scratch, 'seed-process.json');
    if (!existsSync(processFile)) throw Error('Seed process identity unavailable');
    const seed = load(processFile);
    try { process.kill(seed.pid, 0); } catch { throw Error('Seed supervisor exited without a completion receipt'); }
    await new Promise(done => setTimeout(done, 30000));
  }
  if (load(receipt).status !== 'PASS') throw Error('Seed failed; no automatic retry or admission');
  if(runName!=='v1') {
    const seed=windowPaths(load(manifestFile).placement).state,journal=join(seed,'assistant/journal');
    const rows=readdirSync(journal).filter(name=>/^journal-.*\.jsonl$/.test(name)).flatMap(name=>lines(join(journal,name)));
    const provenance=reconcileScenario(load(join(root,'simulator/data/plan.json')),lines(join(seed,'delivery.jsonl')),rows);
    save(artifact('scenario-provenance.json'),provenance);assertScenarioIsolation(provenance);
  }
  const window = load(manifestFile);
  if (window.actual_start) return;
  // Wait for a real post-restore production poll, not the replay summaries.
  await waitForProductionPoll(load(receipt).finished_at, true, 30 * 60000);
  runPreflight('setup');
  const memory=currentLearnedHash();
  const expected=readFileSync(join(scratch,'memory-before.txt'),'utf8').trim();if(memory!==expected)throw Error('Seed changed learned memory');
  health('setup-'+Date.now(),expected);
  if(!operatingAuthorized(window)){window.status='TECHNICALLY_READY';window.technical_ready_at=iso();save(manifestFile,window);event('admission_blocked');console.log('TECHNICALLY_READY; full admission proof remains required before live operation');return;}
  window.status = 'READY'; window.ready_at = iso(); save(manifestFile, window); event('setup_verified');
  // A late seed keeps its real start time; it never backdates the operating clock.
  if (Date.now() >= Date.parse(window.placement)) {
    const result = spawnSync('powershell', ['-NoProfile', '-Command', `Start-ScheduledTask -TaskName 'A3-${runName}-live'`], { encoding: 'utf8', timeout: 30000, windowsHide: true });
    if (result.status !== 0) throw Error('Live task launch failed');
  }
}

async function main() {
  mkdirSync(directory, { recursive: true }); mkdirSync(scratch, { recursive: true });
  switch (process.argv[2]) {
    case 'init': {
      if(existsSync(manifestFile))throw Error('Run manifest already exists; resume without resetting it');
      const arg=(name:string)=>process.argv[process.argv.indexOf('--'+name)+1];
      const placement=arg('placement'),image=arg('image'),source=arg('source');
      if(!Number.isFinite(Date.parse(placement))||Date.parse(placement)<=Date.now()||!/@sha256:[0-9a-f]{64}$/.test(image)||!source)throw Error('Use future --placement UTC, --image immutable digest and --source revision');
      const ages=signInAges();if(ages.some(row=>row.days>=MAX_AGE_DAYS))throw Error('Google renewal required');
      const plan=load(join(root,'simulator/data/plan.json'));
      writeFileSync(join(scratch,'memory-before.txt'),currentLearnedHash()+'\n');
      const emails=plan.events.filter(row=>row.kind==='email');
      save(manifestFile,{version:1,status:'SETUP',admission_verified:false,placement:new Date(placement).toISOString(),expected_image:image,expected_source:source,history_emails:emails.filter(row=>row.at<plan.showcase.start).length,live_emails:emails.filter(row=>row.at>=plan.showcase.start&&row.at<plan.showcase.end).length});
      console.log('SETUP only; seed, verify and admit before live operation');break;
    }
    case 'live': await live(); break;
    case 'observe': await observe(); break;
    case 'restart': await restart(); break;
    case 'prepare': await prepare(); break;
    default: throw Error('Usage: attempt.ts init|prepare|live|observe|restart [--run v2]');
  }
}
if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) main().catch(error => {
  appendFileSync(join(scratch, 'task-errors-private.log'), `${iso()} ${process.argv[2]} ${error.stack ?? error}\n`);
  event('operator_task_failed', { action: process.argv[2] }); console.error('Attempt task failed; inspect saved evidence and private logs'); process.exitCode = 1;
});
