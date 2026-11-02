import { readFile } from 'node:fs/promises';
import { clock } from '../pipeline/src/core/clock.ts';
import { TOOL_NAMES, validateOpenClaw } from './config.ts';

export function assertEffectiveTools(effective: any): string[] {
  const tools = effective?.toolAccess?.tools;
  if (!Array.isArray(tools)) throw new Error('Missing effective tool inventory');
  const actual = tools.filter((tool: any) => tool.status === 'available').map((tool: any) => tool.id).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...TOOL_NAMES].sort())) throw new Error(`Effective tool inventory mismatch: ${actual.join(',')}`);
  return actual;
}
export function assertNoBackgroundJobs(result: any): void {
  const jobs = Array.isArray(result) ? result : result?.jobs;
  if (!Array.isArray(jobs)) throw new Error('Missing automation inventory');
  for (const job of jobs) if (job.enabled !== false && /heartbeat|dreaming|proactive check/i.test(JSON.stringify({ name: job.name, kind: job.kind, payload: job.payload }))) throw new Error('Unexpected background model job');
}
export function assertOpenAIProbe(result: any): void {
  if (result?.provider !== 'openai' || result?.status !== 'ok' || !result.results?.some((row: any) => row.status === 'ok')) throw new Error('OpenAI inference probe failed');
}
export async function isolationReport({ effective, config, runtime, bootId }: { effective: any; config: any; runtime: any; bootId: string }) {
  validateOpenClaw(config, runtime, config.plugins.load.paths[0]);
  const tools = assertEffectiveTools(effective);
  const status = await readFile('/proc/self/status', 'utf8');
  const caps = Object.fromEntries(status.split('\n').filter(line => /^Cap(Inh|Prm|Eff|Bnd|Amb):/.test(line)).map(line => line.trim().split(/:\s*/)));
  const uid = process.getuid?.();
  if (uid === undefined || uid === 0) throw new Error('Runtime must be non-root');
  if (caps.CapEff !== '0000000000000000') throw new Error('Runtime has effective Linux capabilities');
  const readLimit = (file: string) => readFile(file, 'utf8').then(v => v.trim()).catch(() => 'unavailable');
  return { v: 1, ts: clock().now().toISOString(), boot_id: bootId, runtime: { uid, gid: process.getgid?.(), node: process.version, capabilities: caps }, limits: { memory: await readLimit('/sys/fs/cgroup/memory.max'), cpu: await readLimit('/sys/fs/cgroup/cpu.max') }, state_dir: runtime.paths.stateDir, bucket_dir: runtime.paths.bucketDir, effective_tools: tools, policy: { profile: config.tools.profile, tool_search: false, terminal: false, background_writers: false }, passed: true };
}
