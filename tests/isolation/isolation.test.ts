import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertEffectiveTools, assertNoBackgroundJobs, assertOpenAIProbe } from '../../deploy/selfcheck.ts';
import { TOOL_NAMES } from '../../deploy/config.ts';
const inventory = () => ({ toolAccess: { tools: TOOL_NAMES.map(id => ({ id, status: 'available' })) } });
test('self-check rejects missing, extra, duplicate and forbidden tools', () => {
  assert.equal(assertEffectiveTools(inventory()).length, TOOL_NAMES.length);
  assert.throws(() => assertEffectiveTools({}));
  const missing = inventory(); missing.toolAccess.tools.pop(); assert.throws(() => assertEffectiveTools(missing));
  for (const name of ['exec', 'read', 'presence', 'jobs_get']) { const extra = inventory(); extra.toolAccess.tools.push({ id: name, status: 'available' }); assert.throws(() => assertEffectiveTools(extra)); }
});
test('active heartbeat and dreaming jobs fail startup; disabled monitors cannot run', () => {
  assertNoBackgroundJobs({ jobs: [] });
  assertNoBackgroundJobs({ jobs: [{ name: 'Heartbeat (main)', enabled: false }] });
  for (const name of ['Heartbeat (main)', 'Dreaming sweep', 'Proactive check']) assert.throws(() => assertNoBackgroundJobs({ jobs: [{ name, enabled: true }] }));
  assert.throws(() => assertNoBackgroundJobs({}));
});
test('OAuth readiness requires successful inference instead of a named credential', () => {
  assertOpenAIProbe({ provider: 'openai', status: 'ok', results: [{ status: 'ok' }] });
  for (const result of [{}, { provider: 'openai', status: 'auth', results: [{ status: 'auth' }] }, { provider: 'openai', status: 'ok', results: [] }, { provider: 'ollama', status: 'ok', results: [{ status: 'ok' }] }]) assert.throws(() => assertOpenAIProbe(result));
});
