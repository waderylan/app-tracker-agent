// OpenClaw hooks that route every agent chat request (PRODUCT_SPEC 5.8, L58, L60).
//
//   before_model_resolve  decide local / cloud / held, override the model
//   before_agent_run      block a held request before any model reads it
//   model_call_ended      remember which model actually answered
//   agent_end             write one structured log line per request
//
// The log line goes to stdout, so Cloud Run sends it to Cloud Logging as jsonPayload.
// It holds the routing decision and outcome, never message text.
import { chooseRoute, type Route } from '../router/agent-route.ts';

export type Target = { provider: string; model: string };
export type RoutingTargets = { local: Target; cloud: Target; ollamaUrl: string };

export const HELD_MESSAGE = 'This request is private and local Gemma is unavailable, so it was not sent to any model. Ask again when the laptop is back online.';

export function routingTargets(env: Record<string, string | undefined> = process.env): RoutingTargets {
  const target = (value: string | undefined, fallback: Target): Target => {
    const [provider, ...model] = (value ?? '').split('/');
    return provider && model.length ? { provider, model: model.join('/') } : fallback;
  };
  return {
    local: target(env.A3_ROUTE_LOCAL, { provider: 'ollama', model: 'gemma4:e4b' }),
    cloud: target(env.A3_ROUTE_CLOUD, { provider: 'openai', model: 'gpt-5.6-sol' }),
    ollamaUrl: env.A3_OLLAMA_URL ?? 'http://127.0.0.1:11435',
  };
}

// Local Gemma is up when Ollama answers /api/tags and lists the model. The answer is cached
// for a few seconds so a burst of requests makes one check.
export function createLocalHealth(options: { url: string; model: string; fetch?: typeof fetch; ttlMs?: number; timeoutMs?: number; now?: () => number }) {
  const { url, model, fetch: doFetch = fetch, ttlMs = 5000, timeoutMs = 3000, now = Date.now } = options;
  let cached: { at: number; up: boolean } | undefined;
  return async function localUp(): Promise<boolean> {
    if (cached && now() - cached.at < ttlMs) return cached.up;
    let up = false;
    try {
      const response = await doFetch(new URL('/api/tags', url), { signal: AbortSignal.timeout(timeoutMs) });
      const body: any = response.ok ? await response.json() : undefined;
      up = Array.isArray(body?.models) && body.models.some((row: any) => (row.name ?? row.model) === model);
    } catch { up = false; }
    cached = { at: now(), up };
    return up;
  };
}

type RunState = { route: Route; rule: string; model?: Target; calls: number; completed?: boolean };

type Api = { on: (hook: string, handler: (event: any, ctx: any) => any) => void };
type Deps = { targets: RoutingTargets; localUp: () => Promise<boolean>; write: (line: object) => void; now: () => Date };

export function registerRouting(api: Api, deps: Partial<Deps> = {}) {
  const targets = deps.targets ?? routingTargets();
  const localUp = deps.localUp ?? createLocalHealth({ url: targets.ollamaUrl, model: targets.local.model });
  const write = deps.write ?? ((line: object) => { process.stdout.write(JSON.stringify(line) + '\n'); });
  const now = deps.now ?? (() => new Date());
  const runs = new Map<string, RunState>();
  const key = (ctx: any) => String(ctx?.runId ?? ctx?.sessionKey ?? 'unknown');
  // Internal sessions, such as the startup OpenAI probe, run on the model their auth profile belongs to.
  // Overriding them to another provider fails ("Auth profile ... is not configured for ollama"), so they are not routed.
  const internal = (ctx: any) => /internal|probe/i.test(String(ctx?.sessionKey ?? ''));
  const record = (id: string, state: RunState, fields: object) => {
    runs.delete(id);
    write({ component: 'a3-router', ts: now().toISOString(), request_id: id, rule: state.rule, ...fields });
  };

  async function decide(prompt: string, id: string): Promise<RunState> {
    const existing = runs.get(id);
    if (existing) return existing;
    const decision = chooseRoute(prompt, await localUp());
    const state: RunState = { ...decision, calls: 0 };
    runs.set(id, state);
    if (runs.size > 200) runs.delete(runs.keys().next().value!);
    return state;
  }

  api.on('before_model_resolve', async (event, ctx) => {
    if (internal(ctx)) return undefined;
    const state = await decide(String(event?.prompt ?? ''), key(ctx));
    if (state.route === 'held') return undefined;
    if (state.route === 'cloud' && ctx.modelProviderId === targets.local.provider && ctx.modelId === targets.local.model) return undefined;
    const target = state.route === 'local' ? targets.local : targets.cloud;
    return { providerOverride: target.provider, modelOverride: target.model };
  });

  api.on('before_agent_run', async (event, ctx) => {
    if (internal(ctx)) return { outcome: 'pass' };
    const id = key(ctx);
    const state = await decide(String(event?.prompt ?? ''), id);
    if (state.route !== 'held') return { outcome: 'pass' };
    record(id, state, { route: 'held', target: 'none', model: null, ok: false });
    return { outcome: 'block', reason: 'private_local_unavailable', message: HELD_MESSAGE };
  });

  api.on('model_call_ended', (event, ctx) => {
    const state = runs.get(key(ctx));
    if (!state) return;
    state.calls += 1;
    state.model = { provider: String(event?.provider), model: String(event?.model) };
    state.completed = event?.outcome === 'completed';
  });

  api.on('agent_end', (event, ctx) => {
    const id = key(ctx);
    const state = runs.get(id);
    if (!state) return;
    const answeredLocally = state.model?.provider === targets.local.provider && state.model.model === targets.local.model;
    const actual: Route = state.model ? (answeredLocally ? 'local' : 'cloud') : state.route;
    record(id, state, {
      route: actual,
      target: state.model?.provider ?? 'none',
      model: state.model?.model ?? null,
      ok: event?.success === true && state.completed === true,
      ...(actual !== state.route ? { fallback_from: state.route } : {}),
      model_calls: state.calls,
      duration_ms: typeof event?.durationMs === 'number' ? event.durationMs : null,
    });
  });
}
