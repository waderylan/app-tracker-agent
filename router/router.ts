import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { validate } from '../pipeline/src/core/contracts.ts';
import { CanaryHit } from './canary.ts';
import { cloudText, decoded, ModelError, type ModelClient, type ModelRequest, type ModelReply } from './clients.ts';

export async function simulatedProviders(flagFile?: string): Promise<Set<string>> {
  if (!flagFile) return new Set();
  try {
    const values = (await readFile(flagFile,'utf8')).split(/\s+/).filter(Boolean);
    if (values.some(value => !['nim','jev'].includes(value))) throw new Error('Invalid simulated provider flag');
    return new Set(values);
  } catch (error: any) { if (error.code === 'ENOENT') return new Set(); throw error; }
}
export function createRouter(options: { clients: { gemma: ModelClient; nim: ModelClient; jev?: ModelClient }; clock: { now(): Date }; runId: string; append: (entry: any) => Promise<void>; flagFile?: string; initialHealth?:{gemma_ok:boolean;nim_ok:boolean;jev_ok:boolean} }) {
  const health = {...(options.initialHealth ?? {gemma_ok:false,nim_ok:false,jev_ok:false})};
  async function log(request: Pick<ModelRequest,'task'|'emailId'>, route: string, property: string, fields: any = {}) {
    const entry = {v:1,ts:options.clock.now().toISOString(),run_id:options.runId,type:'routing',email_id:request.emailId,task:request.task,route,model:null,property,signals:[],fallback_from:null,outcome:'ok',provisional:false,simulated:false,confidence:null,escalated:false,latency_ms:0,tokens_in:null,tokens_out:null,...fields};
    validate('routing-poll',entry); await options.append(entry); return entry;
  }
  return {
    health,
    flags: () => simulatedProviders(options.flagFile),
    log,
    async call(route: 'gemma'|'nim'|'jev', request: ModelRequest, decision: { property: string; signals?: string[]; fallback_from?: string | null; provisional?: boolean; escalated?: boolean; threshold?: number } ): Promise<ModelReply> {
      if (route !== 'gemma') cloudText(request);
      const flags = await simulatedProviders(options.flagFile), start=performance.now();
      const {threshold,...fields}=decision;
      try {
        if (flags.has(route)) throw new ModelError('429',{simulated:true});
        const client = options.clients[route];
        if (!client) throw new ModelError('timeout');
        const reply = await client.complete(request);
        try { reply.value=decoded(reply.value,request.schema); request.validateValue?.(reply.value); }
        catch (error) {
          const cause = error instanceof ModelError ? error.reason : undefined;
          const reason = `reject:${cause ?? 'unspecified'}`;
          throw new ModelError('invalid_json',{reason:cause,attempts:[...(reply.attempts ?? []),{model:reply.model,outcome:'invalid_json',latency_ms:reply.latency_ms,tokens_in:reply.tokens_in,tokens_out:reply.tokens_out,signals:[reason]}]});
        }
        health[`${route}_ok`] = true;
        for (const attempt of reply.attempts ?? []) await log(request,route,decision.property,{...fields,...attempt});
        await log(request,route,decision.property,{...fields,signals:[...(fields.signals ?? []),...(reply.signals ?? [])],model:reply.model,latency_ms:reply.latency_ms,tokens_in:reply.tokens_in,tokens_out:reply.tokens_out,confidence:reply.confidence ?? null,escalated:decision.escalated || (reply.confidence !== undefined && threshold !== undefined && reply.confidence < threshold)});
        return reply;
      } catch (error) {
        if (error instanceof CanaryHit) throw error;
        if (!(error instanceof ModelError)) throw error;
        health[`${route}_ok`] = false;
        const failure = error;
        const attempts = failure.attempts.length ? failure.attempts : [{model:null,outcome:failure.outcome,latency_ms:performance.now()-start,tokens_in:null,tokens_out:null,signals:failure.status ? [`http_${failure.status}`] : failure.reason ? [`reject:${failure.reason}`] : []}];
        for (const attempt of attempts) await log(request,route,decision.property,{...fields,...attempt,signals:[...(decision.signals ?? []),...(attempt.signals ?? [])],simulated:failure.simulated});
        throw failure;
      }
    },
  };
}
export type Router = ReturnType<typeof createRouter>;
