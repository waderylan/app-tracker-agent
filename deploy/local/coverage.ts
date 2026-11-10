// Coverage report for an operating window (PRODUCT_SPEC 12.3, 12.4; assignment: "timestamp
// coverage should show the full 48-hour window, not just the start and end").
//
//   node deploy/local/coverage.ts --start 2026-11-12T02:00:00Z --end 2026-11-14T02:00:00Z --out evidence/48h-run/coverage.md
//   node deploy/local/coverage.ts --start ISO --out scratch/mini-soak/coverage.md     (end defaults to now)
//
// Sources: poll summaries and report sent-markers in the bucket journal, lifecycle events and
// router lines in Cloud Logging, and the planned-restart record. It reads and prints only
// timestamps, counts and event names, never message content.
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gcloud } from './gcloud.ts';
import { root } from './live-agent.ts';

const PROJECT = 'csci-599-hw3', BUCKET = 'gs://csci-599-hw3-agent-state';
const POLL_MS = 600000, GAP_MS = 900000;
const arg = (name: string) => process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : undefined;
const iso = (ms: number) => new Date(ms).toISOString().replace('.000Z', 'Z');
const pacificDate = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(ms);

function journal(day: string, prefix: string): any[] {
  try { return gcloud('storage', 'cat', `${BUCKET}/${prefix}-${day}.jsonl`, `--project=${PROJECT}`).trim().split('\n').filter(Boolean).map(line => JSON.parse(line)); } catch { return []; }
}
const logging = (filter: string): any[] => JSON.parse(gcloud('logging', 'read', `resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND ${filter}`, `--project=${PROJECT}`, '--order=asc', '--limit=5000', '--format=json'));

export function coverage(startIso: string, endIso: string) {
  const start = Date.parse(startIso), end = Date.parse(endIso);
  // Journal files are named by Pacific date, so a UTC window can touch an extra file at either end.
  const days = [...new Set(Array.from({ length: Math.ceil((end - start) / 3600000) + 2 }, (_, hour) => pacificDate(start + hour * 3600000)))];
  const inWindow = (ts: string) => Date.parse(ts) >= start && Date.parse(ts) <= end;

  // Polls: one summary per 10 minutes; report each gap longer than 15 minutes.
  const polls = days.flatMap(day => journal(day, 'journal')).filter(row => row.type === 'poll_summary' && inWindow(row.ts)).sort((a, b) => a.ts.localeCompare(b.ts));
  const gaps: { from: string; to: string; minutes: number }[] = [];
  let previous = start;
  for (const row of [...polls, { ts: iso(end) }]) {
    const time = Date.parse(row.ts);
    if (time - previous > GAP_MS) gaps.push({ from: iso(previous), to: iso(time), minutes: Math.round((time - previous) / 60000) });
    previous = time;
  }
  const hourly = new Map<string, { polls: number; flags: Set<string> }>();
  for (const row of polls) {
    const hour = row.ts.slice(0, 13) + ':00Z';
    const slot = hourly.get(hour) ?? { polls: 0, flags: new Set<string>() };
    slot.polls++;
    for (const flag of row.active_flags ?? []) slot.flags.add(flag);
    hourly.set(hour, slot);
  }

  // Reports: one briefing and one recap per Pacific day that lies inside the window.
  const reports = ['briefing', 'recap'].map(kind => {
    const sent = days.flatMap(day => journal(day, kind)).filter(row => row.type === `${kind}_sent` && inWindow(row.ts));
    const expectedDays = new Set<string>();
    for (let t = start; t <= end; t += 3600000) expectedDays.add(pacificDate(t));
    return { kind, sent: sent.map(row => `${row.date} at ${row.ts}`), days: [...expectedDays] };
  });

  // Lifecycle: boots, planned restarts, network incidents.
  const lifecycle = logging(`jsonPayload.event:* AND timestamp>="${iso(start)}" AND timestamp<="${iso(end)}"`);
  const events = (name: string) => lifecycle.filter(row => row.jsonPayload.event === name);
  const boots = events('state_restored').map(row => ({ boot: String(row.jsonPayload.boot_id).slice(0, 8), at: row.timestamp }));
  const healthy = events('healthy').length, shutdowns = events('shutdown_complete').map(row => row.timestamp);
  const planned = existsSync(join(root, 'evidence/48h-run/planned-restarts.jsonl')) ? readFileSync(join(root, 'evidence/48h-run/planned-restarts.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line)).filter(row => inWindow(row.requested_at)) : [];
  const incidents = ['boot_failed', 'gateway_unhealthy', 'flush_failed', 'network_repair_started', 'network_repair_failed', 'network_repair_complete', 'network_repair_verification_failed', 'local_peer_offline', 'grader_access_failed'].map(name => [name, events(name).length] as const).filter(([, count]) => count > 0);
  const routes = new Map<string, number>();
  for (const row of logging(`jsonPayload.component="a3-router" AND timestamp>="${iso(start)}" AND timestamp<="${iso(end)}"`)) routes.set(row.jsonPayload.route, (routes.get(row.jsonPayload.route) ?? 0) + 1);

  const hours = Math.round((end - start) / 3600000 * 10) / 10;
  const expectedPolls = Math.floor((end - start) / POLL_MS);
  const out: string[] = [
    '# Coverage', '',
    `Window: ${iso(start)} to ${iso(end)} (${hours} hours). Generated ${iso(Date.now())}.`, '',
    '| Measure | Value |', '| --- | --- |',
    `| Poll summaries | ${polls.length} of about ${expectedPolls} expected (one per 10 minutes) |`,
    `| Poll gaps over 15 minutes | ${gaps.length}${gaps.length ? `, longest ${Math.max(...gaps.map(gap => gap.minutes))} minutes` : ''} |`,
    ...reports.map(report => `| ${report.kind} delivered | ${report.sent.length} (Pacific days in window: ${report.days.join(', ')}) |`),
    `| Boots (state restored) | ${boots.length}, healthy ${healthy} |`,
    `| Shutdowns with receipt | ${shutdowns.length} |`,
    `| Planned restarts recorded | ${planned.length} (${planned.filter(row => row.result === 'PASS').length} passed) |`,
    `| Unplanned boots | ${Math.max(0, boots.length - planned.length)} (boots minus planned restarts; the first boot of a deployment counts) |`,
    `| Router lines | ${[...routes].map(([route, count]) => `${route} ${count}`).join(', ') || 'none'} |`,
    `| Incident events | ${incidents.map(([name, count]) => `${name} ${count}`).join(', ') || 'none'} |`, '',
    '## Boots', '', '| UTC | Boot |', '| --- | --- |', ...boots.map(boot => `| ${boot.at} | ${boot.boot} |`), '',
    '## Poll gaps', '', gaps.length ? '| From | To | Minutes |\n| --- | --- | --- |\n' + gaps.map(gap => `| ${gap.from} | ${gap.to} | ${gap.minutes} |`).join('\n') : 'None.', '',
    '## Hourly polls', '', '| Hour (UTC) | Polls (6 expected) | Flags raised |', '| --- | --- | --- |',
    ...[...hourly].map(([hour, slot]) => `| ${hour} | ${slot.polls} | ${[...slot.flags].join(', ') || '-'} |`), '',
  ];
  return { markdown: out.join('\n'), summary: { polls: polls.length, expectedPolls, gaps: gaps.length, boots: boots.length, planned: planned.length, incidents } };
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  const start = arg('start');
  if (!start) throw new Error('Usage: coverage.ts --start ISO [--end ISO] [--out path]');
  const result = coverage(start, arg('end') ?? new Date().toISOString());
  const output = arg('out');
  if (output) { mkdirSync(dirname(output), { recursive: true }); writeFileSync(output, result.markdown + '\n'); }
  console.log(JSON.stringify(result.summary));
}
