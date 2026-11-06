import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderConfig, validateRuntime, validateOpenClaw } from '../../deploy/config.ts';
const example = JSON.parse(readFileSync(new URL('../../deploy/runtime.example.json', import.meta.url), 'utf8'));
const fresh = () => structuredClone(example);
test('runtime rejects path aliasing, unauthorized approvers, recipients and unknown settings', () => {
  assert.doesNotThrow(() => validateRuntime(fresh()));
  for (const mutate of [r => r.paths.stateDir = r.paths.bucketDir + '/state', r => r.approverIds.push('2000000002'), r => r.allowlist.push('other@example.com'), r => r.extra = true, r => r.paths.workspaceDir = '/elsewhere', r => r.paths.flagFile = '/mnt/agent-state/flag']) {
    const r = fresh(); mutate(r); assert.throws(() => validateRuntime(r));
  }
});
test('rendered policy fails closed on relaxed tools, plugin, memory, channel and gateway settings', () => {
  const env = { GATEWAY_PASSWORD: 'synthetic-password-32-characters-long', TELEGRAM_BOT_TOKEN: 'synthetic-token' };
  const baseline = renderConfig(fresh(), env);
  const blockedFallback = structuredClone(baseline);
  delete blockedFallback.agents.defaults.models['ollama/gemma4:e4b'];
  assert.throws(() => validateOpenClaw(blockedFallback, fresh()), /allowed Gemma fallback/);
  const missingContext = structuredClone(baseline);
  delete missingContext.models.providers.ollama.models[0].contextTokens;
  assert.throws(() => validateOpenClaw(missingContext, fresh()), /local context\/thinking/);
  const defaultThinking = structuredClone(baseline);
  delete defaultThinking.models.providers.ollama.models[0].params;
  assert.throws(() => validateOpenClaw(defaultThinking, fresh()), /local context\/thinking/);
  for (const mutate of [c => c.tools.alsoAllow.push('exec'), c => c.tools.deny.pop(), c => c.tools.toolSearch = true, c => c.agents.entries = [], c => c.plugins.allow.push('other'), c => c.gateway.terminal.enabled = true, c => c.channels.telegram.allowFrom.push('*'), c => c.commands.ownerAllowFrom = [], c => c.hooks.internal.entries['session-memory'].enabled = true, c => c.gateway.controlUi.allowedOrigins.push('https://evil.example')]) {
    const config = structuredClone(baseline); mutate(config); assert.throws(() => validateOpenClaw(config, fresh()));
  }
  assert.throws(() => renderConfig(fresh(), { GATEWAY_PASSWORD: 'short' }));
  const implicitRuntime = structuredClone(baseline);
  delete implicitRuntime.agents.defaults.models;
  assert.throws(() => validateOpenClaw(implicitRuntime, fresh()), /OpenAI agent runtime/);
  const broadProxyTrust = structuredClone(baseline);
  broadProxyTrust.gateway.trustedProxies.push('0.0.0.0/0');
  assert.throws(() => validateOpenClaw(broadProxyTrust, fresh()), /gateway proxy trust/);
});
