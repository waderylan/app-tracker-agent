// Per-request routing policy for agent chat turns (PRODUCT_SPEC 5.8, L58, L60).
// Pure function: the plugin hook in plugin/routing.ts supplies the prompt and the
// local-model health, and applies the result. The rules are the table in README.md.

export type Route = 'local' | 'cloud' | 'held';
export type RouteDecision = { route: Route; rule: string };

// What happens to a private request while local Gemma is unavailable (L60).
// 'held': the request is not sent to any model. 'cloud': it falls back to the cloud model.
export const PRIVATE_WHEN_LOCAL_DOWN: 'held' | 'cloud' = 'held';

// A request at most this long, with no privacy or reasoning words, is a simple task.
export const SIMPLE_MAX_CHARS = 200;
// A request at least this long exceeds what local Gemma should take (cloud, unless private).
export const LONG_MIN_CHARS = 8000;

const PRIVACY = /\b(confidential|private|personal|sensitive|secret|password|passcode|bank|medical|ssn|social security)\b/i;
const REASONING = /\b(step[- ]by[- ]step|analy[sz]e|compare|evaluate|plan|explain why|why|derive|prove|reasoning|trade-?offs?|pros and cons)\b/i;

export function chooseRoute(prompt: string, localUp: boolean): RouteDecision {
  if (PRIVACY.test(prompt)) {
    if (localUp) return { route: 'local', rule: 'privacy_sensitive' };
    return { route: PRIVATE_WHEN_LOCAL_DOWN === 'held' ? 'held' : 'cloud', rule: 'privacy_local_unavailable' };
  }
  if (prompt.length >= LONG_MIN_CHARS) return { route: 'cloud', rule: 'long_context' };
  if (REASONING.test(prompt)) return { route: 'cloud', rule: 'reasoning_heavy' };
  if (prompt.length <= SIMPLE_MAX_CHARS) {
    return localUp ? { route: 'local', rule: 'simple_task' } : { route: 'cloud', rule: 'simple_task_local_unavailable' };
  }
  return { route: 'cloud', rule: 'default_cloud' };
}
