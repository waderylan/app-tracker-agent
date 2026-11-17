// Preflight before the 48-hour window (PRODUCT_SPEC 12.2, L52): checks of the running
// system, each with a UTC time and PASS or FAIL. The window starts only when every line passes.
//
//   node deploy/local/preflight.ts [--out path]
//
// Evidence: evidence/48h-run/preflight.txt. It sends local inference through the tunnel and
// a primary-model agent turn, and reads logs/settings. It does not start the window. No secret value is printed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { boundedProcess } from './bounded-process.ts';
import { gcloud } from './gcloud.ts';
import { MODEL, root, onInstance, ollamaListsModel, tailscaleExecutable } from './live-agent.ts';
import { gatewayAgentTurn as sendAgentTurn } from './gateway-turn.ts';
import { ownerEnv } from './owner-env.ts';
import { signInAges, MAX_AGE_DAYS } from './renew-google.ts';

const PROJECT = 'csci-599-hw3', INSTANCE = 'job-assistant', BUCKET = 'gs://csci-599-hw3-agent-state';
const ORIGIN = 'https://job-assistant-533271794884.us-west1.run.app';
const POLL_FLAGS = ['mail_auth_failure', 'mail_source_failure', 'calendar_source_failure', 'poll_failed'];

export function verifyPrimaryTurn(turn: any) {
  const body = turn.result?.result ?? turn.result;
  const meta = body?.meta, actual = meta?.agentMeta, trace = meta?.executionTrace;
  if (turn.result?.status !== 'ok' || actual?.provider !== 'openai' || actual?.model !== 'gpt-5.6-sol' || trace?.fallbackUsed !== false || !trace.attempts?.length || trace.attempts.some((attempt:any)=>attempt.result!=='success') || meta.aborted === true || !(body.payloads ?? []).some((p:any)=>typeof p.text==='string'&&p.text.trim())) throw Error('No successful primary-model turn without fallback');
  return `session ${turn.sessionKey}, request ${turn.result.runId}, ${actual.provider}/${actual.model}, no fallback`;
}

export function verifyLatestPoll(rows: any[], now = Date.now()) {
  const latest = rows.filter(row=>row.type==='poll_summary'&&Number.isFinite(Date.parse(row.ts))&&Date.parse(row.ts)<=now).sort((a,b)=>a.ts.localeCompare(b.ts)).at(-1);
  if (!latest || now-Date.parse(latest.ts)>25*60000) throw Error('No poll summary in the last 25 minutes');
  const failing = (latest.active_flags ?? []).filter((flag:string)=>POLL_FLAGS.includes(flag));
  if (failing.length) throw Error(`Poll flags: ${failing.join(', ')}`);
  return `latest ${latest.ts}`;
}

const token = () => gcloud('auth', 'print-access-token', `--project=${PROJECT}`).trim();
const events = (filter: string): any[] => JSON.parse(gcloud('logging', 'read', `resource.type="cloud_run_instance" AND resource.labels.instance_name="${INSTANCE}" AND jsonPayload.event:* AND ${filter}`, `--project=${PROJECT}`, '--order=asc', '--limit=500', '--format=json'));

type Check = { name: string; run: () => Promise<string> | string };

const checks: Check[] = [
  { name: 'Instance running on a pinned image', run: async () => {
    const state: any = await (await fetch(`https://run.googleapis.com/v2/projects/${PROJECT}/locations/us-west1/instances/${INSTANCE}`, { headers: { Authorization: `Bearer ${token()}` },signal:AbortSignal.timeout(30000) })).json();
    const digest = state.containerStatuses?.[0]?.imageDigest;
    if (state.terminalCondition?.state !== 'CONDITION_SUCCEEDED' || !/@sha256:[0-9a-f]{64}$/.test(digest ?? '')) throw new Error('not running on a digest-pinned image');
    return `generation ${state.generation}, ${digest.slice(digest.indexOf('@') + 1, digest.indexOf('@') + 20)}...`;
  } },
  { name: 'Public readiness (/startupz, /readyz)', run: async () => {
    const codes = await Promise.all(['/startupz', '/readyz'].map(async path => (await fetch(ORIGIN + path,{signal:AbortSignal.timeout(15000)})).status));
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
    const status = (await fetch(`${ownerEnv('GRADER_ORIGIN')}/`,{signal:AbortSignal.timeout(15000)})).status;
    if (status !== 200) throw new Error(`tailnet URL status ${status}`);
    return 'route present, URL 200';
  } },
  { name: 'Grader access announced by the latest boot', run: () => {
    const healthy = events(`timestamp>="${new Date(Date.now() - 48 * 3600000).toISOString()}" AND jsonPayload.event="healthy"`).at(-1);
    const ready = events(`jsonPayload.boot_id="${healthy.jsonPayload.boot_id}" AND jsonPayload.event="grader_access_ready"`)[0];
    if (!ready) throw new Error('no grader_access_ready event (Serve not running)');
    if (ready.jsonPayload.origin !== ownerEnv('GRADER_ORIGIN')) throw new Error('announced origin differs from GRADER_ORIGIN');
    return 'origin matches GRADER_ORIGIN';
  } },
  { name: 'Cloud to laptop Gemma inference over the tunnel', run: () => {
    const out = onInstance(`node --input-type=module <<'A3_PROBE'\nimport {probeGemma} from '/opt/a3/deploy/cloud-probes.ts'; console.log('A3_GEMMA='+JSON.stringify(await probeGemma({baseUrl:'http://127.0.0.1:11435',model:'${MODEL}'})));\nA3_PROBE`);
    const line = out.split(/\r?\n/).find(line=>line.startsWith('A3_GEMMA='));
    if (!line) throw Error('No completed model-verified inference');
    const probe = JSON.parse(line.slice('A3_GEMMA='.length));
    if (probe.outcome!=='ok'||probe.model!==MODEL) throw Error('Wrong local model');
    return `${probe.model}, completed inference, ${probe.latency_ms} ms`;
  } },
  { name: 'Laptop: Ollama lists the model and power is connected', run: async () => {
    if (!await ollamaListsModel()) throw new Error('Ollama does not list ' + MODEL);
    const power = boundedProcess('powershell', ['-NoProfile', '-Command', '(Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus -ErrorAction Stop | Select-Object -First 1).PowerOnline'],15000).trim();
    if (power && power !== 'True') throw new Error('Laptop is on battery power');
    return power ? 'on AC power' : 'no battery reported';
  } },
  { name: 'Tailscale: agent machine online, HTTPS enabled, tcp:443 grant present', run: async () => {
    const peers = Object.values<any>(JSON.parse(boundedProcess(tailscaleExecutable(), ['status', '--json'],15000)).Peer);
    const agent = peers.filter(peer => /^a3-agent/.test(peer.HostName) && peer.Online);
    if (agent.length !== 1) throw new Error(`online agent machines: ${agent.length}`);
    const headers = { Authorization: `Bearer ${ownerEnv('TAILSCALE_API_KEY')}` };
    const settings: any = await (await fetch('https://api.tailscale.com/api/v2/tailnet/-/settings', { headers,signal:AbortSignal.timeout(15000) })).json();
    const policy: any = await (await fetch('https://api.tailscale.com/api/v2/tailnet/-/acl', { headers: { ...headers, Accept: 'application/json' },signal:AbortSignal.timeout(15000) })).json();
    if (settings.httpsEnabled !== true) throw new Error('HTTPS certificates are not enabled');
    if (!policy.grants.some((grant: any) => grant.ip?.includes('tcp:443') && grant.src.includes('autogroup:shared') && grant.dst?.includes('tag:hw3-agent'))) throw new Error('no tcp:443 grant to the agent for shared users');
    return `machine ${agent[0].HostName}`;
  } },
  { name: 'Latest poll completed without source or auth failures', run: () => {
    // Journal files are named by Pacific date; read yesterday's too, for the hours after midnight.
    const pacific = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(ms);
    const rows = [Date.now() - 86400000, Date.now()].flatMap(ms => {
      try { return gcloud('storage', 'cat', `${BUCKET}/journal-${pacific(ms)}.jsonl`, `--project=${PROJECT}`).trim().split('\n').map(line => JSON.parse(line)); } catch { return []; }
    });
    return verifyLatestPoll(rows);
  } },
  { name: `Google sign-ins younger than ${MAX_AGE_DAYS} days (pipeline and simulator)`, run: () => {
    const old = signInAges().filter(row => row.days >= MAX_AGE_DAYS);
    if (old.length) throw new Error(`renew: ${old.map(row => `${row.client} ${row.days.toFixed(1)} days`).join(', ')} (node deploy/local/renew-google.ts)`);
    return 'both fresh';
  } },
  { name: 'Current primary-model inference succeeds without fallback', run: () => {
    return verifyPrimaryTurn(sendAgentTurn('Explain why two plus two equals four. Reply in one sentence.'));
  } },
];

export async function preflight() {
  const lines: string[] = [`Preflight ${new Date().toISOString()}`];
  const ages=signInAges();
  if(ages.some(row=>!Number.isFinite(row.days)||row.days>=MAX_AGE_DAYS)) {
    const output=process.argv.includes('--out')?process.argv[process.argv.indexOf('--out')+1]:join(root,'evidence/48h-run/preflight.txt');
    mkdirSync(dirname(output),{recursive:true});writeFileSync(output,lines.join('\n')+'\nFAIL Google consent renewal required before live checks\n');
    console.log('FAIL Google consent renewal required before live checks');process.exitCode=1;return;
  }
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
