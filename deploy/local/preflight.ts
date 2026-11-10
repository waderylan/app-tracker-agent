// Preflight before the 48-hour window (PRODUCT_SPEC 12.2, L52): read-only checks of the running
// system, each with a UTC time and PASS or FAIL. The window starts only when every line passes.
//
//   node deploy/local/preflight.ts [--out path]
//
// Evidence: evidence/48h-run/preflight.txt. It sends one short local inference through the
// tunnel and reads logs and settings; it changes nothing. No secret value is printed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gcloud } from './gcloud.ts';
import { MODEL, root, onInstance, ollamaListsModel, routingLog } from './live-agent.ts';
import { ownerEnv } from './owner-env.ts';
import { signInAges, MAX_AGE_DAYS } from './renew-google.ts';

const PROJECT = 'csci-599-hw3', INSTANCE = 'job-assistant', BUCKET = 'gs://csci-599-hw3-agent-state';
const ORIGIN = 'https://job-assistant-533271794884.us-west1.run.app';
const POLL_FLAGS = ['mail_auth_failure', 'mail_source_failure', 'calendar_source_failure', 'poll_failed'];

const token = () => gcloud('auth', 'print-access-token', `--project=${PROJECT}`).trim();
const events = (filter: string): any[] => JSON.parse(gcloud('logging', 'read', `resource.type="cloud_run_instance" AND resource.labels.instance_name="${INSTANCE}" AND jsonPayload.event:* AND ${filter}`, `--project=${PROJECT}`, '--order=asc', '--limit=500', '--format=json'));

type Check = { name: string; run: () => Promise<string> | string };

const checks: Check[] = [
  { name: 'Instance running on a pinned image', run: async () => {
    const state: any = await (await fetch(`https://run.googleapis.com/v2/projects/${PROJECT}/locations/us-west1/instances/${INSTANCE}`, { headers: { Authorization: `Bearer ${token()}` } })).json();
    const digest = state.containerStatuses?.[0]?.imageDigest;
    if (state.terminalCondition?.state !== 'CONDITION_SUCCEEDED' || !/@sha256:[0-9a-f]{64}$/.test(digest ?? '')) throw new Error('not running on a digest-pinned image');
    return `generation ${state.generation}, ${digest.slice(digest.indexOf('@') + 1, digest.indexOf('@') + 20)}...`;
  } },
  { name: 'Public readiness (/startupz, /readyz)', run: async () => {
    const codes = await Promise.all(['/startupz', '/readyz'].map(async path => (await fetch(ORIGIN + path)).status));
    if (codes.some(code => code !== 200)) throw new Error(`status ${codes.join(', ')}`);
    return 'both 200';
  } },
  { name: 'Latest boot healthy; no failure events since it started', run: () => {
    const healthy = events(`timestamp>="${new Date(Date.now() - 48 * 3600000).toISOString()}" AND jsonPayload.event="healthy"`).at(-1);
    if (!healthy) throw new Error('no healthy boot in 48 hours');
    const boot = healthy.jsonPayload.boot_id;
    const bad = events(`jsonPayload.boot_id="${boot}" AND (jsonPayload.event="boot_failed" OR jsonPayload.event="gateway_unhealthy" OR jsonPayload.event="flush_failed" OR jsonPayload.event="network_repair_failed" OR jsonPayload.event="grader_access_failed")`);
    if (bad.length) throw new Error(`events: ${bad.map(row => row.jsonPayload.event).join(', ')}`);
    return `boot ${boot.slice(0, 8)}, healthy ${healthy.timestamp}`;
  } },
  { name: 'Grader access: Serve route live and tailnet URL answers', run: async () => {
    const out = onInstance('tailscale --socket=/home/node/.openclaw/tailscale/tailscaled.sock serve status --json');
    if (!out.includes('"Proxy": "http://127.0.0.1:')) throw new Error('no managed Serve route on the instance');
    const status = (await fetch('https://a3-agent.tail2e3666.ts.net/')).status;
    if (status !== 200) throw new Error(`tailnet URL status ${status}`);
    return 'route present, URL 200';
  } },
  { name: 'Grader access announced by the latest boot', run: () => {
    const healthy = events(`timestamp>="${new Date(Date.now() - 48 * 3600000).toISOString()}" AND jsonPayload.event="healthy"`).at(-1);
    const ready = events(`jsonPayload.boot_id="${healthy.jsonPayload.boot_id}" AND jsonPayload.event="grader_access_ready"`)[0];
    if (!ready) throw new Error('no grader_access_ready event (Serve not running)');
    return ready.jsonPayload.origin;
  } },
  { name: 'Cloud to laptop Gemma inference over the tunnel', run: () => {
    const out = onInstance(`curl -s -m 100 http://127.0.0.1:11435/api/chat -d '{"model":"${MODEL}","stream":false,"think":false,"messages":[{"role":"user","content":"Reply with the single word LOCAL_OK"}]}'`);
    if (!out.includes('LOCAL_OK')) throw new Error('no completed answer');
    return 'answer LOCAL_OK';
  } },
  { name: 'Laptop: Ollama lists the model and power is connected', run: async () => {
    if (!await ollamaListsModel()) throw new Error('Ollama does not list ' + MODEL);
    const battery = execFileSync('powershell', ['-NoProfile', '-Command', '(Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1).BatteryStatus'], { encoding: 'utf8' }).trim();
    if (battery && battery !== '2') throw new Error(`on battery (status ${battery})`);
    return battery ? 'on AC power' : 'no battery';
  } },
  { name: 'Tailscale: agent machine online, HTTPS enabled, tcp:443 grant present', run: async () => {
    const peers = Object.values<any>(JSON.parse(execFileSync('tailscale', ['status', '--json'], { encoding: 'utf8' })).Peer);
    const agent = peers.filter(peer => /^a3-agent/.test(peer.HostName) && peer.Online);
    if (agent.length !== 1) throw new Error(`online agent machines: ${agent.length}`);
    const headers = { Authorization: `Bearer ${ownerEnv('TAILSCALE_API_KEY')}` };
    const settings: any = await (await fetch('https://api.tailscale.com/api/v2/tailnet/-/settings', { headers })).json();
    const policy: any = await (await fetch('https://api.tailscale.com/api/v2/tailnet/-/acl', { headers: { ...headers, Accept: 'application/json' } })).json();
    if (settings.httpsEnabled !== true) throw new Error('HTTPS certificates are not enabled');
    if (!policy.grants.some((grant: any) => grant.ip?.includes('tcp:443') && grant.src.includes('autogroup:shared'))) throw new Error('no tcp:443 grant for shared users');
    return `machine ${agent[0].HostName}`;
  } },
  { name: 'Latest poll completed without source or auth failures', run: () => {
    // Journal files are named by Pacific date; read yesterday's too, for the hours after midnight.
    const pacific = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(ms);
    const rows = [Date.now() - 86400000, Date.now()].flatMap(ms => {
      try { return gcloud('storage', 'cat', `${BUCKET}/journal-${pacific(ms)}.jsonl`, `--project=${PROJECT}`).trim().split('\n').map(line => JSON.parse(line)); } catch { return []; }
    }).filter(row => row.type === 'poll_summary' && Date.parse(row.ts) <= Date.now()).sort((a, b) => a.ts.localeCompare(b.ts));
    const latest = rows.at(-1);
    if (!latest || Date.now() - Date.parse(latest.ts) > 25 * 60000) throw new Error('no poll summary in the last 25 minutes');
    const failing = (latest.active_flags as string[]).filter(flag => POLL_FLAGS.includes(flag));
    if (failing.length) throw new Error(`poll flags: ${failing.join(', ')}`);
    return `latest ${latest.ts}`;
  } },
  { name: `Google sign-ins younger than ${MAX_AGE_DAYS} days (pipeline and simulator)`, run: () => {
    const old = signInAges().filter(row => row.days >= MAX_AGE_DAYS);
    if (old.length) throw new Error(`renew: ${old.map(row => `${row.client} ${row.days.toFixed(1)} days`).join(', ')} (node deploy/local/renew-google.ts)`);
    return 'both fresh';
  } },
  { name: 'Routing log shows local, cloud and held routes in the last 24 hours', run: () => {
    const routes = new Set(routingLog(new Date(Date.now() - 24 * 3600000).toISOString()).map(line => line.route));
    for (const route of ['local', 'cloud', 'held']) if (!routes.has(route)) throw new Error('missing route ' + route);
    return [...routes].join(', ');
  } },
];

export async function preflight() {
  const lines: string[] = [`Preflight ${new Date().toISOString()}`];
  let failed = 0;
  for (const check of checks) {
    let line: string;
    try { line = `PASS  ${check.name}: ${await check.run()}`; } catch (error: any) { failed++; line = `FAIL  ${check.name}: ${String(error.message).slice(0, 200)}`; }
    console.log(line);
    lines.push(`${new Date().toISOString()}  ${line}`);
  }
  lines.push(failed ? `FAIL (${failed} of ${checks.length})` : 'PASS');
  const output = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : join(root, 'evidence/48h-run/preflight.txt');
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, lines.join('\n') + '\n');
  console.log(lines.at(-1));
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) preflight().catch(error => { console.error(error.message); process.exitCode = 1; });
