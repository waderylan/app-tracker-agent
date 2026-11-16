import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { root, ollamaListsModel, startOllama, stopOllama, waitForOllama } from './live-agent.ts';
import { boundedProcess, commandDeadline } from './bounded-process.ts';
import { claimSupervisor } from './supervisor-lock.ts';
import { fixedBounds, operatingAuthorized, assertRecordedBounds } from './attempt-policy.ts';
import { plannedRestart, inspectCloudShutdown, MAX_RECOVERY_MS } from './planned-restart.ts';
import { verifyRecovery } from './recovery-verification.ts';
import { deployedHealth } from './attempt-health.ts';
import { signInAges, MAX_AGE_DAYS } from './renew-google.ts';
import { gcloud } from './gcloud.ts';
import { exportAttempt } from './attempt-export.ts';
import { runPreflight, waitForProductionPoll } from './attempt.ts';
import { windowPaths } from './seed-window.ts';
import { reclaimDeadSimulatorLock } from './attempt-process.ts';

const directory = join(root, 'evidence/48h-run/v2'), scratch = join(root, 'scratch/run-v2');
const manifest = join(directory, 'window.json');
const iso = () => new Date().toISOString();
const load = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const save = (file: string, value: any) => { const temp = file + '.' + process.pid + '.tmp'; writeFileSync(temp, JSON.stringify(value, null, 2) + '\n'); renameSync(temp, file); };
function incident(issue: string, fix: string, impact: string) {
  appendFileSync(join(directory, 'incidents.jsonl'), JSON.stringify({ ts: iso(), issue, fix, impact }) + '\n');
}
function command(script: string, args: string[], timeout: number) {
  const log = join(scratch, 'automation-' + Date.now() + '-' + randomUUID() + '.log');
  try { const output = boundedProcess(process.execPath, [script, ...args], timeout); writeFileSync(log, output); return output; }
  catch (error: any) { writeFileSync(log, (error.stdout ?? '') + '\n' + (error.stderr ?? '') + '\n' + error.stack); throw error; }
}
const powershell = (script: string) => boundedProcess('powershell', ['-NoProfile', '-NonInteractive', '-Command', script], 30000);
function taskRunning(name: string) {
  return powershell(`(Get-ScheduledTask -TaskName '${name}' -ErrorAction Stop).State`).trim() === 'Running';
}

async function nativeRecovery(window: any) {
  const at = iso(), id = randomUUID(), file = join(directory, 'native-recovery-' + id + '.json');
  const receipt: any = { attempt_id: id, requested_at: at, result: 'RUNNING', note: 'same-window-failed-state-repair' };
  const logs = (filter: string) => JSON.parse(gcloud('logging', 'read', `resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND ${filter}`, '--project=csci-599-hw3', '--order=asc', '--limit=500', '--format=json'));
  try {
    const old = logs('jsonPayload.event="state_restored"').at(-1);
    if (!old) throw Error('No prior restored boot');
    receipt.old_boot_id = old.jsonPayload.boot_id;
    // Never bypass snapshot validation after an unsuccessful stop/start.
    receipt.snapshot = await inspectCloudShutdown(receipt.old_boot_id, old.timestamp);
    save(file, receipt);
    gcloud('beta', 'run', 'instances', 'restart', 'job-assistant', '--project=csci-599-hw3', '--region=us-west1', '--async', '--quiet');
    const deadline = Date.now() + MAX_RECOVERY_MS;
    while (Date.now() < deadline) {
      const boot = logs(`timestamp>="${at}" AND jsonPayload.event="healthy"`).filter((r: any) => r.jsonPayload.boot_id !== receipt.old_boot_id).at(-1);
      if (boot && (await fetch('https://job-assistant-533271794884.us-west1.run.app/readyz', { signal: AbortSignal.timeout(15000) })).status === 200) {
        const restored = logs(`jsonPayload.boot_id="${boot.jsonPayload.boot_id}" AND jsonPayload.event="state_restored"`).at(-1);
        if (restored?.jsonPayload.restored !== true) throw Error('Native boot did not restore state');
        receipt.new_boot_id = boot.jsonPayload.boot_id; receipt.ready_at = iso(); receipt.result = 'PASS'; return receipt;
      }
      await new Promise(done => setTimeout(done, 15000));
    }
    throw Error('Native restart did not recover within twelve minutes');
  } catch (error: any) { receipt.result = 'FAIL'; receipt.error = { code: error.code ?? 'RECOVERY_FAILED', http_status: error.httpStatus ?? null }; throw error; }
  finally { receipt.completed_at = iso(); save(file, receipt); appendFileSync(join(directory, 'unplanned-restarts.jsonl'), JSON.stringify(receipt) + '\n'); }
}

async function repair(window: any) {
  const lease = claimSupervisor(join(scratch, 'operation.lock'));
  const id = randomUUID(), label = 'repair-' + id;
  let recovery: any;
  try {
    if (Date.now() >= fixedBounds(window).end) return;
    incident('Repeated cloud readiness or production-poll failure', 'Begin bounded recovery on the existing state', 'Run clock and delivery identity retained; outage remains counted');
    const ages = signInAges();
    if (ages.some(row => !Number.isFinite(row.days) || row.days >= MAX_AGE_DAYS)) incident('Google consent age requires owner participation', 'No interactive consent attempted; retain current grants', 'Freshness requirement unverified; continue independent monitoring');
    await verifyRecovery([
      { name: 'cloud_recovery', run: async () => {
        try { recovery = await plannedRestart('same-window-repair', undefined, undefined, join(directory, 'unplanned-restarts.jsonl')); }
        catch {
          const ready = await fetch('https://job-assistant-533271794884.us-west1.run.app/readyz', { signal: AbortSignal.timeout(15000) }).then(r => r.status === 200).catch(() => false);
          if (ready) { recovery = { ready_at: iso(), note: 'Original restart failed its deadline; readiness recovered later' }; }
          else recovery = await nativeRecovery(window);
        }
        return recovery;
      } },
      { name: 'production_poll', run: () => waitForProductionPoll(recovery.ready_at, false, 15 * 60000) },
      { name: 'preflight', run: () => { runPreflight(label); return { result: 'PASS' }; } },
      { name: 'restored_state', run: () => deployedHealth(label, readFileSync(join(scratch, 'memory-before.txt'), 'utf8').trim(), { privateDir: scratch, evidenceDir: directory, prefix: 'v2-health-' }) },
    ], receipt => save(join(directory, 'repair-followup-' + receipt.attempt_id + '.json'), receipt), undefined, 40 * 60000);
    incident('Cloud recovery verified', 'Production poll, preflight, memory, configuration, jobs and Telegram checked', 'Same window continues; failed attempts and coverage gaps retained');
  } finally { lease.release(); }
}

async function closeout(window: any) {
  const lease = claimSupervisor(join(scratch, 'operation.lock'));
  try {
    if (existsSync(join(directory, 'closeout.json')) && load(join(directory, 'closeout.json')).committed) {
      const dirty = boundedProcess('git', ['status', '--porcelain', '--', 'evidence/48h-run/v2/closeout.json'], 15000).trim();
      if (dirty) {
        boundedProcess('git', ['add', '--', 'evidence/48h-run/v2/closeout.json'], 15000);
        boundedProcess('git', ['commit', '-m', 'Record v2 closeout commit receipt', '-m', '- Confirm bounded export and closeout report were committed on the run branch'], 120000);
      }
      return;
    }
    const { end } = fixedBounds(window);
    if (Date.now() < end) throw Error('Scheduled end has not arrived');
    if (!window.actual_end) {
      window.actual_end = iso(); window.observation_cutoff = window.planned_end;
      window.status = 'OBSERVATION_COMPLETE'; window.result = 'REVIEW_REQUIRED'; save(manifest, window);
      incident('Scheduled 48-hour cutoff reached', 'Stop extending coverage; begin bounded export', 'All exported run timestamps are bounded by the original scheduled end');
    }
    // Leave the observer available to retry failed exports. No later run or account mutation is started.
    const receipt = await exportAttempt(window);
    window.status = 'CLOSED'; window.result = receipt.status; window.closeout_at = iso(); window.export_directory = receipt.directory; save(manifest, window);
    const deploymentFile = join(directory, 'deployments.jsonl');
    const deployments = existsSync(deploymentFile) ? readFileSync(deploymentFile, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
    const deploymentNotes = deployments.filter(row => row.type === 'requested').map(row => `- Owner-authorized same-window redeployment at ${row.requested_at}: ${row.reason} Target source ${row.source}; receipt ledger: [deployments](../evidence/48h-run/v2/deployments.jsonl).`);
    const graderVerificationFile=join(directory,'grader-redeployment-verification.json');
    const graderVerification=existsSync(graderVerificationFile)?JSON.parse(readFileSync(graderVerificationFile,'utf8')):null;
    const report = ['# V2 run closeout', '',
      `- Actual start: ${window.actual_start}. Scheduled end: ${window.planned_end}. Observation completion recorded: ${window.actual_end}.`,
      `- Existing scenario placement: ${window.placement}; no replacement window or clock reset.`,
      ...deploymentNotes,
      ...deployments.filter(row => row.type === 'verified').map(row => `- Deployment verified: ${row.verified_at}; new boot ${row.new_boot_id}; readiness recovered ${row.ready_at}. Original start and scheduled end retained; interruption remains in coverage.`),
      ...(graderVerification?[`- Deployed grader behavior verification: ${graderVerification.status}; [combined receipt](../evidence/48h-run/v2/grader-redeployment-verification.json). Original test-assertion failures and the corrected recipient-guard retest remain preserved. Authenticated owner approval was not repeated.`]:[]),
      `- Export: [verification](../evidence/48h-run/v2/${receipt.directory}/verification.json). Result: ${receipt.status}.`,
      `- Poll summaries: ${receipt.summary.polls}/${receipt.summary.expectedPolls} nominal slots; gaps over 15 minutes: ${receipt.summary.gaps}.`,
      ...receipt.summary.reports.map((r: any) => `- ${r.kind}: ${r.delivered} delivered / ${r.expected} due.`),
      `- Source comparison: ${receipt.accuracy.processed}/${receipt.accuracy.expected_emails} delivered sources processed, including seeded context; ${receipt.accuracy.mismatches} triage/label/stage/deadline mismatches.`,
      `- Live-only comparison at the cutoff: ${receipt.live_accuracy.processed}/${receipt.live_accuracy.expected_emails} sources processed; ${receipt.live_accuracy.mismatches.length} triage/label/stage/deadline mismatches.`,
      `- Rejected model-output attempts by task: ${Object.entries(receipt.model_output_rejections).map(([task, reasons]: [string, any]) => `${task} (${Object.entries(reasons).map(([reason, count]) => `${reason}=${count}`).join(', ')})`).join('; ') || 'none'}. Counted separately from pipeline outages under PRODUCT_SPEC L74; original attempts remain in the export.`,
      ...Object.entries(receipt.accuracy.fields).map(([name, counts]: any) => `- ${name}: ${counts.correct}/${counts.total} scored source fields correct.`),
      `- Verification: ${Object.entries(receipt.checks).map(([key, value]) => `${key}=${value}`).join('; ')}.`,
      '- Incident receipts: [incidents](../evidence/48h-run/v2/incidents.jsonl); all observations, failed restart attempts and recovery stages remain in the run directory.',
      '- Second Telegram identity, independent shared-user access and attended approval/write checks remain UNVERIFIED. Backup-model alias equivalence remains UNVERIFIED. No application approval was fabricated.',
      '- Repairs continue the same owner-authorized run. Export success does not establish uninterrupted continuity or complete the Phase 6 grading gate.',
      '- Runtime and grader access remain running. No merge, push, secret rotation, mailbox reset or PROCESS_LOG edit performed.', ''].join('\n');
    writeFileSync(join(root, 'reports/phase6-run-v2.md'), report);
    const close = { completed_at: iso(), status: receipt.status, export: receipt.directory, committed: false };
    save(join(directory, 'closeout.json'), close);
    appendFileSync(join(root, 'WORK.md'), `\n- V2-E closeout ${close.completed_at}: ${receipt.status}; bounded export ${receipt.directory}; ${receipt.summary.gaps} observed poll gaps. Human checks remain unverified. See reports/phase6-run-v2.md.\n`);
    // Stage only this run and the owner-authorized local controls; unrelated work is never committed.
    if (boundedProcess('git', ['branch', '--show-current'], 15000).trim() !== 'phase/6-run-v2-prepare') throw Error('Run branch changed; refuse closeout commit');
    const staged = boundedProcess('git', ['diff', '--cached', '--name-only'], 15000).trim().split('\n').filter(Boolean);
    if (staged.some(path => !path.startsWith('evidence/48h-run/v2/') && path !== 'WORK.md' && path !== 'reports/phase6-run-v2.md')) throw Error('Unrelated staged changes; preserve them and refuse mixed commit');
    boundedProcess('git', ['add', '--', 'evidence/48h-run/v2', 'reports/phase6-run-v2.md', 'WORK.md'], 60000);
    boundedProcess('git', ['commit', '-m', 'Record v2 48-hour run closeout', '-m', '- Preserve actual bounds, failures and recovery receipts\n- Export bounded evidence and report measured coverage and unverified checks'], 120000);
    close.committed = true; save(join(directory, 'closeout.json'), close);
    boundedProcess('git', ['add', '--', 'evidence/48h-run/v2/closeout.json'], 60000);
    boundedProcess('git', ['commit', '-m', 'Record v2 closeout commit receipt', '-m', '- Confirm bounded export and closeout report were committed on the run branch'], 120000);
  } finally { lease.release(); }
}

async function main() {
  mkdirSync(scratch, { recursive: true });
  const lease = claimSupervisor(join(scratch, 'automation.lock'));
  try {
    const window = load(manifest);
    if (!window.actual_start || !operatingAuthorized(window)) return;
    assertRecordedBounds(window, load(join(directory, 'run-baseline.json')));
    if (Date.now() >= fixedBounds(window).end) { await closeout(window); return; }
    const reclaimed = reclaimDeadSimulatorLock(windowPaths(window.placement).state, join(scratch, 'stale-locks'));
    if (reclaimed) incident('Interrupted simulator left a dead process lock', 'Archived lock after confirming its process is absent', `prior_pid=${reclaimed.prior_pid}; delivery receipts and cursor unchanged`);
    if (!await ollamaListsModel()) {
      incident('Local Ollama unavailable', 'Restart the installed Ollama application', 'Private work retains the existing queue policy');
      startOllama(); await waitForOllama();
    }
    try { command('deploy/local/attempt.ts', ['observe', '--run', 'v2'], 8 * 60000); }
    catch { incident('Observation command failed', 'Preserve transcript; next scheduled tick obtains fresh evidence', 'No passing health claim'); return; }
    const current = load(join(directory, 'latest.json'));
    const failed = current.checks.filter((row: any) => row.result === 'FAIL' && row.scope !== 'feature').map((row: any) => row.name);
    appendFileSync(join(directory, 'automation.jsonl'), JSON.stringify({ ts: iso(), pipeline_status: current.pipeline_status, status: current.status, failed, feature_warnings: current.feature_warnings }) + '\n');
    if (failed.includes('simulator_progress') && existsSync(join(scratch, 'live-process.json'))) {
      const state = load(join(windowPaths(window.placement).state, 'state.json'));
      const poll = current.checks.find((row: any) => row.name === 'production_poll' && row.result === 'PASS')?.detail;
      const scenarioEnd = Date.parse(window.placement) + 48 * 3600000;
      // Backlog throttling is deliberate. Only terminate a verified stale process tree with a healthy, drained source.
      if (Date.now() < scenarioEnd && Date.now() - Date.parse(state.cursor) > 15 * 60000 && poll && poll.pending_backlog < 100) {
        const worker = load(join(scratch, 'live-process.json'));
        const started = new Date(Date.parse(worker.ts) - 10000).toISOString();
        const result = powershell(`$all=@(Get-CimInstance Win32_Process);$parent=$all|Where-Object {$_.ProcessId -eq ${Number(worker.pid)}};$child=$all|Where-Object {$_.ProcessId -eq ${Number(worker.child_pid)}};if($parent -and $child -and $parent.Name -eq 'node.exe' -and $parent.CommandLine -like '*attempt.ts*live*--run v2*' -and $child.ParentProcessId -eq $parent.ProcessId -and $child.CommandLine -like '*run-window.ts*${window.placement}*' -and $child.CreationDate.ToUniversalTime() -ge [datetime]'${started}') {$ids=@([int]$parent.ProcessId);do{$new=@($all|Where-Object {$_.ParentProcessId -in $ids -and $_.ProcessId -notin $ids}|ForEach-Object {[int]$_.ProcessId});$ids+= $new}while($new.Count -gt 0);foreach($id in ($ids|Sort-Object -Descending)){Stop-Process -Id $id -Force -ErrorAction SilentlyContinue};'stopped'}else{'identity-mismatch-or-absent'}`);
        incident('Simulator cursor stalled with a drained production backlog', 'Checked process identity and creation time; ' + result.trim(), 'Existing placement, cursor and Message-ID receipts retained; repeating task resumes');
      }
    }
    // The live task repeats with IgnoreNew. A stopped worker resumes the same cursor and receipts.
    if (!taskRunning('A3-v2-live')) powershell("Start-ScheduledTask -TaskName 'A3-v2-live'");
    const failureFile = join(scratch, 'cloud-failures.json');
    const previous = existsSync(failureFile) ? load(failureFile) : { count: 0 };
    const cloudFailure = ['/readyz', '/startupz', 'production_poll'].some(name => failed.includes(name));
    const count = cloudFailure ? previous.count + 1 : 0;
    save(failureFile, { count, ts: iso() });
    // Planned restarts own the operation lease; do not repair during their startup/follow-up period.
    if (count >= 3 && !taskRunning('A3-v2-restart')) {
      if (failed.includes('production_poll')) {
        let localInference = false;
        try {
          const response = await fetch('http://127.0.0.1:11434/api/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'gemma4:e4b', prompt: 'Reply with OK.', stream: false, think: false, options: { num_predict: 8 } }), signal: AbortSignal.timeout(120000) });
          const result: any = await response.json(); localInference = response.ok && result.done === true && result.model === 'gemma4:e4b';
        } catch {}
        if (!localInference) {
          incident('Source health failure also fails direct local Gemma inference', 'Restart installed Ollama and verify model availability before cloud recovery', 'Private work remains queued; no privacy-policy or model binding change');
          stopOllama(); startOllama(); await waitForOllama();
        }
      }
      await repair(window); save(failureFile, { count: 0, ts: iso() });
    }
  } finally { lease.release(); }
}

const releaseDeadline = commandDeadline(Date.now() + 45 * 60000);
const watchdog = setTimeout(() => {
  incident('Unattended control exceeded its total deadline', 'Exit worker before Task Scheduler limit; next tick rechecks saved state', 'Partial receipts retained; original clock unchanged');
  process.exit(1);
}, 47 * 60000);
watchdog.unref();
main().catch((error: any) => {
  appendFileSync(join(scratch, 'automation-errors-private.log'), `${iso()} ${error.stack}\n`);
  incident('Unattended control failed', 'Preserve private diagnostic; next scheduled tick rechecks current state', `code=${error.code ?? 'CHECK_FAILED'}; HTTP=${error.httpStatus ?? 'unknown'}; no clock reset`);
  process.exitCode = 1;
}).finally(() => { clearTimeout(watchdog); releaseDeadline(); });
