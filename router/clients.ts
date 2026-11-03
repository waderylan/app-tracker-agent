import { performance } from 'node:perf_hooks';
import { Check } from 'typebox/value';
import { isRedacted, type Redacted } from '../pipeline/src/core/redaction.ts';

export type ModelRequest = { task: string; instruction: string; input: string | Redacted; privacy: 'unknown' | 'not_job' | 'job'; schema: any; emailId: string | null; validateValue?: (value: any) => void };
export type Attempt = { model: string | null; outcome: 'ok' | 'invalid_json' | '429' | 'timeout'; latency_ms: number; tokens_in: number | null; tokens_out: number | null; signals?: string[] };
export type ModelReply = { value: any; model: string; latency_ms: number; tokens_in: number | null; tokens_out: number | null; confidence?: number; attempts?: Attempt[] };
export interface ModelClient { complete(request: ModelRequest): Promise<ModelReply>; probe?(): Promise<boolean> }
export class ModelError extends Error {
  outcome: Attempt['outcome']; status?: number; simulated: boolean; attempts: Attempt[];
  constructor(outcome: Attempt['outcome'], options: { status?: number; simulated?: boolean; attempts?: Attempt[] } = {}) {
    super(`Model request failed: ${outcome}`); this.outcome = outcome; this.status = options.status; this.simulated = options.simulated ?? false; this.attempts = options.attempts ?? [];
  }
}
export function cloudText(request: ModelRequest): string {
  if (request.privacy !== 'job' || !isRedacted(request.input) || request.input.sourceEmailId !== request.emailId) throw new Error('Cloud requires a source-bound redacted job input');
  return request.input.text;
}
export function localText(request: ModelRequest): string { return typeof request.input === 'string' ? request.input : request.input.text; }
export function endpoint(baseUrl: string, path: string): string {
  const url = new URL(baseUrl);
  if (url.username || url.password || url.search || url.hash || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)))) throw new Error('Invalid model origin');
  return `${url.href.replace(/\/$/, '')}${path}`;
}
export async function postJson(url: string, payload: any, headers: Record<string,string>, timeoutMs: number, fetcher: typeof fetch = fetch): Promise<any> {
  let response: Response;
  try { response = await fetcher(url, { method:'POST', redirect:'error', headers:{'content-type':'application/json',...headers}, body:JSON.stringify(payload), signal:AbortSignal.timeout(timeoutMs) }); }
  catch { throw new ModelError('timeout'); }
  if (!response.ok) { await response.body?.cancel(); throw new ModelError(response.status === 429 ? '429' : 'timeout',{status:response.status}); }
  try { return await response.json(); } catch { throw new ModelError('invalid_json'); }
}
export function decoded(value: unknown, schema: any): any {
  let data: any;
  try { data = typeof value === 'string' ? JSON.parse(value) : value; } catch { throw new ModelError('invalid_json'); }
  if(data && typeof data==='object' && !Array.isArray(data)) {
    data={...data};
    for(const key of ['deadline','event_start','event_end']) {
      const date=data[key];
      if(typeof date==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(date)) {
        const parsed=new Date(date), day=new Date(date.slice(0,10)+'T00:00:00Z');
        if(!Number.isFinite(parsed.getTime())||!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==date.slice(0,10))throw new ModelError('invalid_json');
        data[key]=parsed.toISOString();
      }
    }
  }
  if (!Check(schema,data)) throw new ModelError('invalid_json');
  return data;
}
export const tokenCount = (value: any) => Number.isSafeInteger(value) && value >= 0 ? value : null;
export function modelIdentity(body: any): string {
  if (typeof body?.model !== 'string' || body.model.length>200 || !/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(body.model)) throw new ModelError('invalid_json');
  return body.model;
}
export function createOllamaClient(options: { model?: string; baseUrl?: string; timeoutMs?: number; fetcher?: typeof fetch } = {}): ModelClient {
  return { async probe() {
    try {
      const response = await (options.fetcher ?? fetch)(endpoint(options.baseUrl ?? 'http://127.0.0.1:11434','/api/tags'), { redirect:'error', signal:AbortSignal.timeout(5000) });
      if (!response.ok) { await response.body?.cancel(); return false; }
      const body = await response.json();
      return Array.isArray(body.models) && body.models.some((row:any) => (row.name ?? row.model) === (options.model ?? 'gemma4:e4b'));
    } catch { return false; }
  }, async complete(request) {
    const start = performance.now();
    const body = await postJson(endpoint(options.baseUrl ?? 'http://127.0.0.1:11434','/api/chat'), {
      model:options.model ?? 'gemma4:e4b', stream:false, think:false, keep_alive:'10m', format:request.schema,
      options:{num_ctx:29000,temperature:0}, messages:[{role:'system',content:request.instruction},{role:'user',content:localText(request)}],
    }, {}, options.timeoutMs ?? 120000, options.fetcher);
    const model = modelIdentity(body);
    try { return {value:decoded(body.message?.content,request.schema),model,latency_ms:performance.now()-start,tokens_in:tokenCount(body.prompt_eval_count),tokens_out:tokenCount(body.eval_count)}; }
    catch { throw new ModelError('invalid_json',{attempts:[{model,outcome:'invalid_json',latency_ms:performance.now()-start,tokens_in:tokenCount(body.prompt_eval_count),tokens_out:tokenCount(body.eval_count)}]}); }
  } };
}
export function createNimClient(options: { apiKey: string; model?: string; backupModel?: string; baseUrl?: string; timeoutMs?: number; fetcher?: typeof fetch; scan: (payload: unknown, emailId: string | null) => Promise<void> }): ModelClient {
  const primary = options.model ?? 'nvidia/nemotron-3.5-lightning-30b-a3b';
  const backup = options.backupModel ?? 'nvidia/nemotron-3.5-super-vl-120b-a12b';
  return { async complete(request) {
    const text = cloudText(request), attempts: Attempt[] = [];
    for (const [index, requestedModel] of [primary,backup].entries()) {
      const payload = {model:requestedModel,temperature:0,max_tokens:1200,chat_template_kwargs:{enable_thinking:false},response_format:{type:'json_object'},messages:[
        {role:'system',content:request.instruction + '\nReturn JSON matching this schema: ' + JSON.stringify(request.schema)}, {role:'user',content:text},
      ]};
      await options.scan(payload,request.emailId);
      const start = performance.now();
      let model: string | null = null;
      try {
        const body = await postJson(endpoint(options.baseUrl ?? 'https://integrate.api.nvidia.com/v1','/chat/completions'),payload,{Authorization:`Bearer ${options.apiKey}`},options.timeoutMs ?? 60000, options.fetcher);
        model = modelIdentity(body);
        return {value:decoded(body.choices?.[0]?.message?.content,request.schema),model,latency_ms:performance.now()-start,tokens_in:tokenCount(body.usage?.prompt_tokens),tokens_out:tokenCount(body.usage?.completion_tokens),attempts};
      } catch (error) {
        const failure = error instanceof ModelError ? error : new ModelError('timeout');
        attempts.push({model,outcome:failure.outcome,latency_ms:performance.now()-start,tokens_in:null,tokens_out:null,signals:failure.status ? [`http_${failure.status}`] : []});
        if (failure.status === 404 && index === 0 && backup !== primary) continue;
        throw new ModelError(failure.outcome,{status:failure.status,attempts});
      }
    }
    throw new ModelError('timeout',{attempts});
  } };
}
