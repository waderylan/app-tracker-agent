import { GemmaProbeError } from './cloud-probes.ts';
import { setTimeout as sleep } from 'node:timers/promises';

export type LocalHealth = 'ok' | 'transport' | 'application';

export async function inspectOllama(baseUrl: string, model: string, signal?: AbortSignal): Promise<LocalHealth> {
  let response: Response;
  try { response = await fetch(new URL('/api/tags', baseUrl), { redirect: 'error', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5000)]) : AbortSignal.timeout(5000) }); }
  catch { return 'transport'; }
  if (!response.ok) { await response.body?.cancel(); return 'application'; }
  try {
    const body = await response.json();
    return Array.isArray(body.models) && body.models.some((row: any) => (row.name ?? row.model) === model) ? 'ok' : 'application';
  } catch { return 'application'; }
}

export function createNetworkRecovery(options: {
  inspect: () => Promise<LocalHealth>;
  peerOnline: () => Promise<boolean | undefined>;
  repair: () => Promise<void>;
  verifyInference: () => Promise<void>;
  restart: () => void;
  event: (name: string, detail?: { reason?: string; status?: number }) => Promise<void>;
  now?: () => number;
  signal?: AbortSignal;
  pause?: () => Promise<void>;
}) {
  let failures = 0, lastRepair = -Infinity, busy = false, failed = false;
  return async function check() {
    if (busy || failed || options.signal?.aborted) return;
    busy = true;
    try {
      const health = await options.inspect();
      if (health !== 'transport') { failures = 0; return; }
      if (++failures < 3 || options.signal?.aborted) return;
      const fresh = await options.inspect();
      if (fresh !== 'transport') { failures = 0; return; }
      if (await options.peerOnline() === false) { await options.event('local_peer_offline'); return; }
      if (options.signal?.aborted) return;
      const now = (options.now ?? Date.now)();
      if (now - lastRepair < 3 * 3600000) return;
      lastRepair = now;
      await options.event('network_repair_started');
      let stage: 'repair' | 'readiness' | 'inference' = 'repair';
      try {
        await options.repair();
        if (options.signal?.aborted) return;
        stage = 'readiness';
        let repaired: LocalHealth = 'transport';
        for (let attempt = 0; attempt < 12; attempt++) {
          options.signal?.throwIfAborted();
          repaired = await options.inspect();
          if (repaired !== 'transport') break;
          if (attempt < 11) await (options.pause?.() ?? sleep(1000, undefined, { signal: options.signal }));
        }
        if (repaired === 'application') { failures = 0; await options.event('network_repaired_application_unavailable'); return; }
        if (repaired !== 'ok') throw new Error('Transport repair failed');
        stage = 'inference';
        await options.verifyInference();
        failures = 0;
        await options.event('network_repair_complete');
      } catch (error) {
        if (!options.signal?.aborted) {
          if (await options.inspect() !== 'transport') {
            failures = 0;
            await options.event(stage === 'inference' ? 'network_repaired_inference_failed' : 'network_repair_verification_failed', error instanceof GemmaProbeError ? { reason: error.reason, status: error.status } : { reason: stage });
            return;
          }
          failed = true;
          await options.event('network_repair_failed');
          options.restart();
        }
      }
    } finally { busy = false; }
  };
}
