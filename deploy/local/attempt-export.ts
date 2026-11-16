import { mkdirSync, readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { root } from './live-agent.ts';
import { gcloud, refreshUnauthorized } from './gcloud.ts';
import { ownerSecrets } from './owner-env.ts';
import { windowDates } from './window-dates.ts';
import { windowPaths } from './seed-window.ts';
import { fixedBounds } from './attempt-policy.ts';
import { buildCoverage } from './coverage.ts';
import { compare } from '../../simulator/src/compare.ts';
import { messageId } from '../../simulator/src/delivery.ts';
import { boundedProcess } from './bounded-process.ts';
import { reconcileScenario } from './reconcile-scenario.ts';
import { deployedHealth } from './attempt-health.ts';

export function sanitizeEvidence(value: any, secrets: string[] = []): any {
  if (Array.isArray(value)) return value.map(v => sanitizeEvidence(v, secrets));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, v]) =>
    [key, /^(access_token|refresh_token|id_token|password|authorization|api_key|bot_token|canaries)$/i.test(key) ? '[REDACTED]' : sanitizeEvidence(v, secrets)]));
  if (typeof value !== 'string') return value;
  let text = value;
  for (const secret of secrets) if (secret.length >= 12) text = text.replaceAll(secret, '[REDACTED]');
  return text.replace(/https?:\/\/[^\s"<>]*\.ts\.net[^\s"<>]*/gi, '[PRIVATE_URL]')
    .replace(/\b100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/g, '[TAILNET_IP]')
    .replace(/\b[A-Z0-9._%+-]+@(?![A-Z0-9.-]*\.example\b)[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[ACCOUNT]')
    .replace(/\b(?:ya29\.[A-Za-z0-9._-]+|1\/\/[A-Za-z0-9_-]+|tskey-[A-Za-z0-9_-]+|sk-[A-Za-z0-9_-]{16,}|nvapi-[A-Za-z0-9_-]+)\b/g, '[REDACTED]')
    .replace(/\b\d{8,12}:[A-Za-z0-9_-]{20,}\b/g, '[REDACTED]');
}

export function boundedRows(rows: any[], start: string, end: string) {
  const a = Date.parse(start), b = Date.parse(end);
  return rows.filter(row => { const at = Date.parse(row.ts ?? row.timestamp ?? row.delivered_at); return at >= a && at <= b; });
}

export async function exportAttempt(window: any) {
  const { end } = fixedBounds(window);
  if (Date.now() < end) throw Error('Export cannot close a window before its scheduled end');
  const stamp = new Date().toISOString().replaceAll(':', '-'), directory = join(root, 'evidence/48h-run/v2');
  const destination = join(directory, 'exports', stamp), originals = join(root, 'scratch/run-v2/exports', stamp);
  const secrets = ownerSecrets(), files: any[] = [], missing: string[] = [];
  mkdirSync(destination, { recursive: true }); mkdirSync(originals, { recursive: true });
  writeFileSync(join(destination, '.gitattributes'), '* -text\n');
  const write = (name: string, value: any, jsonl = false) => {
    const raw = jsonl ? value.map((row: any) => JSON.stringify(row)).join('\n') + (value.length ? '\n' : '') : JSON.stringify(value, null, 2) + '\n';
    const cleanValue = sanitizeEvidence(value, secrets);
    const clean = jsonl ? cleanValue.map((row: any) => JSON.stringify(row)).join('\n') + (value.length ? '\n' : '') : JSON.stringify(cleanValue, null, 2) + '\n';
    for (const [base, text] of [[originals, raw], [destination, clean]]) {
      mkdirSync(dirname(join(base, name)), { recursive: true }); writeFileSync(join(base, name), text, { mode: 0o600 });
    }
    files.push({ path: name, bytes: Buffer.byteLength(clean), sha256: createHash('sha256').update(clean).digest('hex') });
  };
  let token = gcloud('auth', 'print-access-token', '--project=csci-599-hw3').trim();
  async function request(url: string, init: any = {}) {
    const read = await refreshUnauthorized(token, value => fetch(url, { ...init, headers: { Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000) }), () => gcloud('auth', 'print-access-token', '--project=csci-599-hw3').trim());
    token = read.token;
    if (read.refreshed) appendFileSync(join(directory, 'events.jsonl'), JSON.stringify({ ts: new Date().toISOString(), type: 'cloud_token_refresh', action: 'export_read', original_http_status: 401 }) + '\n');
    const response = read.response;
    if (!response.ok) throw Object.assign(Error('Export cloud read failed'), { httpStatus: response.status });
    return response;
  }
  const bucket = 'https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state';
  const metadata: any = await (await request(bucket + '?fields=name,location')).json();
  if (metadata.name !== 'csci-599-hw3-agent-state') throw Error('Unexpected export bucket');
  write('bucket-target.json', metadata);
  const all: Record<string, any[]> = {};
  const days = windowDates(window.actual_start, window.planned_end);
  for (const prefix of ['journal', 'ledger', 'actions-gw', 'briefing', 'recap', 'routing-poll', 'routing-briefing', 'routing-recap', 'search-poll', 'scan']) {
    all[prefix] = [];
    for (const day of days) {
      const name = `${prefix}-${day}.jsonl`;
      try {
        const text = await (await request(`${bucket}/o/${encodeURIComponent(name)}?alt=media`)).text();
        writeFileSync(join(originals, name), text, { mode: 0o600 });
        if (text && !text.endsWith('\n')) throw Error('Incomplete exported JSONL');
        const rows = text.split('\n').filter(Boolean).map(line => JSON.parse(line));
        all[prefix].push(...rows);
        write('bucket/' + name, boundedRows(rows, window.actual_start, window.planned_end), true);
      } catch (error: any) { if (error.httpStatus !== 404) throw error; missing.push(name); }
    }
  }
  async function logging(name: string, filter: string, privateOnly = false) {
    const rows: any[] = []; let pageToken: string | undefined;
    do {
      const result: any = await (await request('https://logging.googleapis.com/v2/entries:list', { method: 'POST', body: JSON.stringify({ resourceNames: ['projects/csci-599-hw3'], filter: `resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND timestamp>="${window.actual_start}" AND timestamp<="${window.planned_end}"${filter ? ` AND (${filter})` : ''}`, orderBy: 'timestamp asc', pageSize: 1000, ...(pageToken ? { pageToken } : {}) }) })).json();
      rows.push(...(result.entries ?? [])); pageToken = result.nextPageToken;
    } while (pageToken);
    if (privateOnly) {
      const text = rows.map(row => JSON.stringify(row)).join('\n') + (rows.length ? '\n' : '');
      mkdirSync(join(originals, 'logging'), { recursive: true });
      writeFileSync(join(originals, 'logging', name + '.jsonl'), text, { mode: 0o600 });
      write('private-log-collection.json', { scope: 'All bounded instance Cloud Logging entries; private originals excluded from shared export', entries: rows.length, bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex') });
    } else write('logging/' + name + '.jsonl', rows, true);
    return rows;
  }
  const lifecycle = await logging('lifecycle', 'jsonPayload.event:*');
  const routes = await logging('routing', 'jsonPayload.component="a3-router"');
  await logging('platform-warnings', 'severity>=WARNING');
  await logging('all-instance', '', true);
  const state: any = await (await request('https://run.googleapis.com/v2/projects/csci-599-hw3/locations/us-west1/instances/job-assistant')).json();
  write('deployed-instance.json', { observed_at: new Date().toISOString(), generation: state.generation, image: state.containerStatuses?.[0]?.imageDigest, resources: state.containers?.[0]?.resources, terminalCondition: state.terminalCondition });
  const paths = windowPaths(window.placement), read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
  const lines = (file: string) => existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
  const deliveries = lines(join(paths.state, 'delivery.jsonl')), simulator = read(join(paths.state, 'state.json'));
  write('simulator-state.json', simulator); write('simulator-delivery.jsonl', deliveries, true);
  write('simulator-operations.jsonl', boundedRows(lines(join(paths.state, 'operations.jsonl')), window.actual_start, window.planned_end), true);
  write('simulator-transport.jsonl', boundedRows(lines(join(paths.state, 'transport-events.jsonl')), window.actual_start, window.planned_end), true);
  const sourceJournal = all.journal.filter(row => Date.parse(row.ts) <= end);
  const sourceDeliveries = deliveries.filter(row => Date.parse(row.delivered_at) <= end);
  const actions = [...sourceJournal, ...all['actions-gw'].filter(row => Date.parse(row.ts) <= end)];
  const comparison = compare(sourceDeliveries, sourceJournal.filter(r => !r.type.startsWith('draft_') && !r.type.startsWith('calendar_') && r.type !== 'send_result'), actions, window.planned_end);
  write('comparison.json', comparison);
  // Seed context supports source reconciliation; it is explicitly outside measured window activity.
  write('context/journal.jsonl', sourceJournal, true);
  const provenance = reconcileScenario(read(join(root, 'simulator/data/plan.json')), sourceDeliveries, sourceJournal);
  write('source-reconciliation.json', provenance);
  const planned = lines(join(directory, 'planned-restarts.jsonl'));
  const deployments = lines(join(directory, 'deployments.jsonl'));
  write('deployments.jsonl', deployments, true);
  if(existsSync(join(directory,'grader-redeployment-verification.json')))write('grader-redeployment-verification.json',JSON.parse(readFileSync(join(directory,'grader-redeployment-verification.json'),'utf8')));
  const coverage = buildCoverage(window.actual_start, window.planned_end, { journal: all.journal, reports: [...all.briefing, ...all.recap], lifecycle, routes, planned, deployments });
  write('coverage.json', coverage.summary);
  writeFileSync(join(destination, 'coverage.md'), coverage.markdown + '\n');
  writeFileSync(join(directory, 'coverage.md'), coverage.markdown + '\n');
  writeFileSync(join(directory, 'coverage.json'), JSON.stringify({ generated_at: new Date().toISOString(), from: window.actual_start, through: window.planned_end, partial: false, ...coverage.summary }, null, 2) + '\n');
  files.push({ path: 'coverage.md', bytes: Buffer.byteLength(coverage.markdown + '\n'), sha256: createHash('sha256').update(coverage.markdown + '\n').digest('hex') });
  const live = sourceDeliveries.filter(row => row.type === 'delivery' && row.gmail_message_id && Date.parse(row.planned_at) >= Date.parse(window.placement));
  const liveCompared = compare(live, sourceJournal, actions, window.planned_end);
  const liveAccuracy = { scope: 'Only live deliveries processed by the original scheduled cutoff', expected_emails: liveCompared.expected_emails, processed: liveCompared.processed, triage: liveCompared.triage, fields: liveCompared.fields, mismatches: liveCompared.mismatches };
  write('live-accuracy.json', liveAccuracy);
  const modelRejections = boundedRows(all['routing-poll'], window.actual_start, window.planned_end)
    .filter(row => row.outcome === 'invalid_json')
    .map(row => ({ ts: row.ts, run_id: row.run_id, email_id: row.email_id, task: row.task, route: row.route, model: row.model, outcome: row.outcome, reason: row.signals?.find((signal: string) => signal.startsWith('reject:'))?.slice(7) ?? 'unrecorded' }));
  write('model-output-rejections.json', modelRejections);
  const scans = boundedRows(all.scan, window.actual_start, window.planned_end);
  const payloadScan = { scope: 'Every outgoing NIM/Jev payload; a hit blocks the request', events: scans.length, blocked: scans.filter(row => row.hit).length, by_provider: Object.fromEntries(['nim', 'jev'].map(provider => [provider, scans.filter(row => row.provider === provider).length])) };
  write('payload-scan.json', payloadScan);
  const processed = new Set(sourceJournal.filter(row => row.type === 'email_processed').map(row => row.email_id));
  const target = read(join(root, 'scratch/sim/config.json')).targets;
  const readback: any[] = [];
  for (const row of live) {
    try {
      const result = JSON.parse(boundedProcess('gog', ['--account', target.account, '--client', 'simulator', '--json', '--no-input', '--readonly', 'api', 'call', 'gmail', 'v1', 'gmail.users.messages.list', '--scope', 'https://www.googleapis.com/auth/gmail.readonly', '--params', JSON.stringify({ userId: 'me', q: `in:anywhere rfc822msgid:${messageId(row.event_id, simulator.run)}`, maxResults: 2 })], 30000));
      readback.push({ event_id: row.event_id, checked_at: new Date().toISOString(), matches: result.messages?.length ?? 0, receipt_matches: result.messages?.length === 1 && result.messages[0].id === row.gmail_message_id && !result.nextPageToken });
    } catch (error: any) { readback.push({ event_id: row.event_id, checked_at: new Date().toISOString(), result: 'UNVERIFIED', code: error.code ?? 'READ_FAILED' }); }
    await new Promise(done => setTimeout(done, 1000));
  }
  write('gmail-readback.json', readback);
  const baseline = read(join(directory, 'run-baseline.json'));
  let finalHealth: any;
  try {
    finalHealth = deployedHealth('closeout-' + stamp, readFileSync(join(root, 'scratch/run-v2/memory-before.txt'), 'utf8').trim(), { privateDir: join(root, 'scratch/run-v2'), evidenceDir: directory, prefix: 'v2-health-' });
  } catch (error: any) {
    finalHealth = { observed_at: new Date().toISOString(), status: 'FAIL', code: error.code ?? 'CHECK_FAILED' };
    appendFileSync(join(originals, 'final-health-error.log'), error.stack + '\n');
  }
  write('post-window-health.json', finalHealth);
  const receiptKeys = new Set(deliveries.filter(row => row.gmail_message_id).map(row => `${row.event_id}:${row.gmail_message_id}`));
  const filesVerified = files.every(row => { const bytes = readFileSync(join(destination, row.path)); return bytes.length === row.bytes && createHash('sha256').update(bytes).digest('hex') === row.sha256 && secrets.every(secret => !bytes.toString().includes(secret)); });
  const checks = { elapsed_48h: Date.now() >= end, recorded_bounds: Date.parse(window.planned_end) - Date.parse(window.actual_start) === 172800000,
    expected_image: state.containerStatuses?.[0]?.imageDigest === window.expected_image,
    all_live_delivered: live.length === window.live_emails, all_live_processed: live.every(row => processed.has(row.email_id)),
    unique_live_ids: new Set(live.map(row => row.event_id)).size === live.length,
    polling_observed: coverage.summary.polls > 0,
    reports_delivered: coverage.summary.reports.every(row => row.delivered === row.expected),
    no_unapproved_sends: comparison.unapproved_sends.length === 0,
    canary_scan: comparison.canary_scan.hits === 0,
    payload_scan_recorded: payloadScan.events > 0,
    source_isolation: provenance.isolation_ok,
    run_identity: simulator.identity === baseline.identity && simulator.run === baseline.run,
    immutable_bounds: window.actual_start === baseline.actual_start && window.planned_end === baseline.planned_end && window.placement === baseline.placement,
    completed_history_preserved: baseline.completed_mail_receipts.every((key: string) => receiptKeys.has(key)),
    gmail_unique_readback: readback.length === window.live_emails && readback.every(row => row.receipt_matches === true),
    post_window_memory_configuration_jobs_telegram: finalHealth.status === 'PASS',
    export_hashes_and_secrets: filesVerified };
  const accuracy = { expected_emails: comparison.expected_emails, processed: comparison.processed, triage: comparison.triage, fields: comparison.fields, mismatches: comparison.mismatches.length, invitations: comparison.invitations, final_statuses_correct: comparison.final_statuses.filter(row => row.correct).length, final_statuses_total: comparison.final_statuses.length };
  const modelOutputRejections = Object.fromEntries([...new Set(modelRejections.map(row => row.task))].map(task => [task, Object.fromEntries([...new Set(modelRejections.filter(row => row.task === task).map(row => row.reason))].map(reason => [reason, modelRejections.filter(row => row.task === task && row.reason === reason).length]))]));
  const receipt = { exported_at: new Date().toISOString(), from: window.actual_start, through: window.planned_end, directory: 'exports/' + stamp, checks, files, missing_optional_objects: missing, status: Object.values(checks).every(Boolean) ? 'EXPORTED_WITH_LIMITATIONS' : 'REVIEW_REQUIRED', human_checks: 'UNVERIFIED', continuity: coverage.summary.gaps ? 'GAPS_RECORDED' : 'NO_GAPS_OVER_15_MINUTES', summary: coverage.summary, accuracy, live_accuracy: liveAccuracy, model_output_rejections: modelOutputRejections, payload_scan: payloadScan, local_summary_canaries: comparison.local_summary_canaries };
  write('verification.json', receipt);
  writeFileSync(join(directory, 'export-latest.json'), JSON.stringify(receipt, null, 2) + '\n');
  appendFileSync(join(directory, 'exports.jsonl'), JSON.stringify(receipt) + '\n');
  return receipt;
}
