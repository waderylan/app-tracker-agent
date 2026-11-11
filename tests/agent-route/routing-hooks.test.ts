import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerRouting, createLocalHealth, routingTargets, HELD_MESSAGE } from '../../plugin/routing.ts';

const targets = routingTargets({});

function rig(up: boolean) {
  const handlers: Record<string, (event: any, ctx: any) => any> = {};
  const lines: any[] = [];
  registerRouting({ on: (hook, handler) => { handlers[hook] = handler; } }, { targets, localUp: async () => up, write: line => lines.push(line), now: () => new Date('2026-11-09T18:00:00Z') });
  return { handlers, lines };
}

// Drives one request through the hooks the way OpenClaw does.
async function request(r: ReturnType<typeof rig>, prompt: string, answer?: { provider: string; model: string }, success = true) {
  const ctx = { runId: 'run-' + r.lines.length + prompt.length };
  const override = await r.handlers.before_model_resolve({ prompt }, ctx);
  const gate = await r.handlers.before_agent_run({ prompt }, ctx);
  if (answer && gate.outcome === 'pass') {
    r.handlers.model_call_ended({ ...answer, outcome: 'completed' }, ctx);
    r.handlers.agent_end({ success, durationMs: 1200 }, ctx);
  }
  return { override, gate };
}

test('a simple task is overridden to local Gemma and logged as local', async () => {
  const r = rig(true);
  const { override, gate } = await request(r, 'What is 12 times 9?', targets.local);
  assert.deepEqual(override, { providerOverride: 'ollama', modelOverride: 'gemma4:e4b' });
  assert.equal(gate.outcome, 'pass');
  assert.deepEqual({ ...r.lines[0], request_id: undefined }, { component: 'a3-router', ts: '2026-11-09T18:00:00.000Z', request_id: undefined, rule: 'simple_task', route: 'local', target: 'ollama', model: 'gemma4:e4b', ok: true, model_calls: 1, duration_ms: 1200 });
});

test('a reasoning task is overridden to the cloud model', async () => {
  const r = rig(true);
  const { override } = await request(r, 'Explain step by step why the sky is blue.', targets.cloud);
  assert.deepEqual(override, { providerOverride: 'openai', modelOverride: 'gpt-5.6-sol' });
  assert.deepEqual([r.lines[0].route, r.lines[0].rule], ['cloud', 'reasoning_heavy']);
});

test('a private task while Gemma is down is blocked before any model and logged as held', async () => {
  const r = rig(false);
  const { override, gate } = await request(r, 'This is confidential: remind me my locker code is on a sticky note.');
  assert.equal(override, undefined);
  assert.deepEqual(gate, { outcome: 'block', reason: 'private_local_unavailable', message: HELD_MESSAGE });
  assert.deepEqual([r.lines[0].route, r.lines[0].target, r.lines[0].model, r.lines[0].ok, r.lines[0].rule], ['held', 'none', null, false, 'privacy_local_unavailable']);
});

test('a cloud request answered by Gemma after a provider failure is logged with its fallback origin', async () => {
  const r = rig(true);
  await request(r, 'Explain step by step why the sky is blue.', targets.local);
  assert.deepEqual([r.lines[0].route, r.lines[0].fallback_from], ['local', 'cloud']);
});

test('a failed turn is logged with ok false', async () => {
  const r = rig(true);
  await request(r, 'What is 12 times 9?', targets.local, false);
  assert.equal(r.lines[0].ok, false);
});

test('log lines carry the decision and never the message text', async () => {
  const r = rig(true);
  const secret = 'confidential locker code 4417';
  await request(r, secret, targets.local);
  await rig(false).handlers.before_agent_run({ prompt: secret }, { runId: 'x' });
  assert.ok(!JSON.stringify(r.lines).includes('4417') && !JSON.stringify(r.lines).includes('locker'));
});

test('local health reports up only when Ollama lists the model, and caches briefly', async () => {
  let calls = 0, body: any = { models: [{ name: 'gemma4:e4b' }] }, time = 0;
  const health = createLocalHealth({ url: 'http://x', model: 'gemma4:e4b', now: () => time, fetch: (async () => { calls++; if (!body) throw new Error('down'); return new Response(JSON.stringify(body)); }) as any });
  assert.equal(await health(), true);
  body = undefined; time = 1000;
  assert.equal(await health(), true);
  assert.equal(calls, 1);
  time = 6000;
  assert.equal(await health(), false);
  body = { models: [{ name: 'other' }] }; time = 12000;
  assert.equal(await health(), false);
});

test('internal sessions such as the startup probe are never routed or logged', async () => {
  const r = rig(true);
  const ctx = { runId: 'probe-run', sessionKey: 'agent:main:internal-session-effects:probe-openai-a3629611' };
  assert.equal(await r.handlers.before_model_resolve({ prompt: 'Reply with the single word OK.' }, ctx), undefined);
  assert.deepEqual(await r.handlers.before_agent_run({ prompt: 'This is confidential.' }, ctx), { outcome: 'pass' });
  r.handlers.model_call_ended({ provider: 'openai', model: 'gpt-5.6-sol', outcome: 'completed' }, ctx);
  r.handlers.agent_end({ success: true, durationMs: 1 }, ctx);
  assert.deepEqual(r.lines, []);
});

test('a native Gemma fallback is not overridden back to the failed cloud primary', async () => {
  const r=rig(true),prompt='Explain why 12 times 9 equals 108.',base={runId:'native-fallback',sessionKey:'agent:main:fallback'};
  await r.handlers.before_model_resolve({prompt},{...base,modelProviderId:'openai',modelId:'gpt-5.6-sol'});
  r.handlers.model_call_ended({...targets.cloud,outcome:'error'},{...base});
  // The pinned runtime ends each candidate attempt before entering its configured fallback.
  r.handlers.agent_end({success:true,durationMs:100},base);
  assert.equal(await r.handlers.before_model_resolve({prompt},{...base,modelProviderId:'ollama',modelId:'gemma4:e4b'}),undefined);
  r.handlers.model_call_ended({...targets.local,outcome:'completed'},base);
  r.handlers.agent_end({success:true,durationMs:100},base);
  assert.equal(r.lines[0].ok,false);
  assert.deepEqual([r.lines[1].route,r.lines[1].model,r.lines[1].fallback_from,r.lines[1].ok],['local','gemma4:e4b','cloud',true]);
});

test('native candidates cannot move a private request to cloud or bypass held admission', async () => {
  const prompt='Analyze this confidential report.',ctx={runId:'private-fallback',modelProviderId:'openai',modelId:'gpt-5.6-sol'};
  const online=rig(true);
  assert.deepEqual(await online.handlers.before_model_resolve({prompt},ctx),{providerOverride:'ollama',modelOverride:'gemma4:e4b'});
  const offline=rig(false);
  assert.equal(await offline.handlers.before_model_resolve({prompt},ctx),undefined);
  assert.equal((await offline.handlers.before_agent_run({prompt},ctx)).outcome,'block');
});
