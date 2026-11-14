import { mkdirSync, readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { root } from './live-agent.ts';
import { gcloud } from './gcloud.ts';
import { ownerSecrets } from './owner-env.ts';
import { windowDates } from './window-dates.ts';
import { windowPaths } from './seed-window.ts';
import { fixedBounds } from './attempt-policy.ts';
import { buildCoverage } from './coverage.ts';
import { compare } from '../../simulator/src/compare.ts';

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
  const write = (name: string, value: any, jsonl = false) => {
    const raw = jsonl ? value.map((row: any) => JSON.stringify(row)).join('\n') + (value.length ? '\n' : '') : JSON.stringify(value, null, 2) + '\n';
    const cleanValue = sanitizeEvidence(value, secrets);
    const clean = jsonl ? cleanValue.map((row: any) => JSON.stringify(row)).join('\n') + (value.length ? '\n' : '') : JSON.stringify(cleanValue, null, 2) + '\n';
    for (const [base, text] of [[originals, raw], [destination, clean]]) {
      mkdirSync(dirname(join(base, name)), { recursive: true }); writeFileSync(join(base, name), text, { mode: 0o600 });
    }
    files.push({ path: name, bytes: Buffer.byteLength(clean), sha256: createHash('sha256').update(clean).digest('hex') });
  };
  const token = gcloud('auth', 'print-access-token', '--project=csci-599-hw3').trim();
  async function request(url: string, init: any = {}) {
    const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw Object.assign(Error('Export cloud read failed'), { httpStatus: response.status });
    return response;
  }
  const bucket = 'https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state';
  const metadata: any = await (await request(bucket + '?fields=name,location')).json();
  if (metadata.name !== 'csci-599-hw3-agent-state') throw Error('Unexpected export bucket');
  write('bucket-target.json', metadata);
  const all: Record<string, any[]> = {};
  const days = windowDates(window.actual_start, window.planned_end);
  for (const prefix of ['journal', 'ledger', 'actions-gw', 'briefing', 'recap', 'routing-poll', 'routing-briefing', 'routing-recap', 'search-poll']) {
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
  async function logging(name: string, filter: string) {
    const rows: any[] = []; let pageToken: string | undefined;
    do {
      const result: any = await (await request('https://logging.googleapis.com/v2/entries:list', { method: 'POST', body: JSON.stringify({ resourceNames: ['projects/csci-599-hw3'], filter: `resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND timestamp>="${window.actual_start}" AND timestamp<="${window.planned_end}" AND (${filter})`, orderBy: 'timestamp asc', pageSize: 1000, ...(pageToken ? { pageToken } : {}) }) })).json();
      rows.push(...(result.entries ?? [])); pageToken = result.nextPageToken;
    } while (pageToken);
    write('logging/' + name + '.jsonl', rows, true); return rows;
  }
  const lifecycle = await logging('lifecycle', 'jsonPayload.event:*');
  const routes = await logging('routing', 'jsonPayload.component="a3-router"');
  await logging('platform-warnings', 'severity>=WARNING');
  const state: any = await (await request('https://run.googleapis.com/v2/projects/csci-599-hw3/locations/us-west1/instances/job-assistant')).json();
  write('deployed-instance.json', { observed_at: new Date().toISOString(), generation: state.generation, image: state.containerStatuses?.[0]?.imageDigest, resources: state.containers?.[0]?.resources, terminalCondition: state.terminalCondition });
  const paths = windowPaths(window.placement), read = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
  const lines = (file: string) => existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
  const deliveries = lines(join(paths.state, 'delivery.jsonl')), simulator = read(join(paths.state, 'state.json'));
  write('simulator-state.json', simulator); write('simulator-delivery.jsonl', deliveries, true);
  write('simulator-operations.jsonl', boundedRows(lines(join(paths.state, 'operations.jsonl')), window.actual_start, window.planned_end), true);
  const comparison = compare(deliveries, all.journal.filter(r => !r.type.startsWith('draft_') && !r.type.startsWith('calendar_') && r.type !== 'send_result'), [...all.journal, ...all['actions-gw']], simulator.cursor);
  write('comparison.json', comparison);
  const planned = lines(join(directory, 'planned-restarts.jsonl'));
  const coverage = buildCoverage(window.actual_start, window.planned_end, { journal: all.journal, reports: [...all.briefing, ...all.recap], lifecycle, routes, planned });
  write('coverage.json', coverage.summary);
  writeFileSync(join(destination, 'coverage.md'), coverage.markdown + '\n');
  const live = deliveries.filter(row => row.type === 'delivery' && row.gmail_message_id && Date.parse(row.planned_at) >= Date.parse(window.placement));
  const processed = new Set(all.journal.filter(row => row.type === 'email_processed').map(row => row.email_id));
  const checks = { elapsed_48h: Date.now() >= end, recorded_bounds: Date.parse(window.planned_end) - Date.parse(window.actual_start) === 172800000,
    expected_image: state.containerStatuses?.[0]?.imageDigest === window.expected_image,
    all_live_delivered: live.length === window.live_emails, all_live_processed: live.every(row => processed.has(row.email_id)),
    unique_live_ids: new Set(live.map(row => row.event_id)).size === live.length,
    polling_observed: coverage.summary.polls > 0,
    reports_delivered: coverage.summary.reports.every(row => row.delivered === row.expected),
    no_unapproved_sends: comparison.unapproved_sends.length === 0,
    canary_scan: comparison.canary_scan.hits === 0 };
  const receipt = { exported_at: new Date().toISOString(), from: window.actual_start, through: window.planned_end, directory: 'exports/' + stamp, checks, files, missing_optional_objects: missing, status: Object.values(checks).every(Boolean) ? 'PASS_WITH_LIMITATIONS' : 'REVIEW_REQUIRED', human_checks: 'UNVERIFIED', continuity: coverage.summary.gaps ? 'GAPS_RECORDED' : 'NO_GAPS_OVER_15_MINUTES', summary: coverage.summary };
  write('verification.json', receipt);
  writeFileSync(join(directory, 'export-latest.json'), JSON.stringify(receipt, null, 2) + '\n');
  appendFileSync(join(directory, 'exports.jsonl'), JSON.stringify(receipt) + '\n');
  return receipt;
}
