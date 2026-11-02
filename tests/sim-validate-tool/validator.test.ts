import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlan } from '../../simulator/src/plan.ts';
import { fingerprint, render, shifted } from '../../simulator/src/model.ts';
import { validateArtifacts } from '../../simulator/src/artifacts.ts';

test('artifact validation rejects stale facts, real domains, missing bindings and hidden decisions', () => {
  const e = makePlan().events.find(e => e.label === 'application_received')!;
  const a = { v: 1 as const, event_id: e.id, fingerprint: fingerprint(e), subject: 'Application received: {{role}}', sender_name: 'Hiring team', body: 'Hello William, {{company}} received your application for {{role}} on {{applied_date}}. The team works with {{stack}}. We will contact you if the hiring team selects your application for a conversation.' };
  const check = (artifact = a, event = e) => validateArtifacts([event], new Map([[artifact.event_id, artifact]]), ['RealBrand']);
  assert.deepEqual(check(), []);
  assert.ok(check({ ...a, fingerprint: 'old' }).some(x => x.startsWith('stale:')));
  assert.ok(check({ ...a, body: a.body + ' Visit https://company.com or contact team@company.com.' }).some(x => x.startsWith('real-domain:')));
  assert.ok(check({ ...a, body: a.body + ' {{missing}}' }).some(x => x.startsWith('binding:')));
  assert.ok(check({ ...a, body: a.body + ' RealBrand' }).some(x => x.startsWith('blocklist:')));
  assert.ok(check(a, { ...e, role: 'Other role' }).some(x => x.startsWith('stale:')));
  assert.ok(validateArtifacts([e], new Map(), []).includes(`missing:${e.id}`));
  const future = shifted(e, 86400000);
  assert.ok(render(a.body, future).includes(future.applied_date!));
});

test('duplicate prose is detected rather than counted as separate authored coverage', () => {
  const e = makePlan().events.find(e => e.label === 'application_received')!;
  const second = { ...e, id: 'second' };
  const body = 'Hello William, {{company}} received your {{role}} application on {{applied_date}}. The stack includes {{stack}}. The team will assess the information you provided and contact selected applicants with next steps.';
  const artifacts = new Map([e, second].map(event => [event.id, { v: 1 as const, event_id: event.id, fingerprint: fingerprint(event), subject: 'Application received', sender_name: 'Team', body }]));
  assert.ok(validateArtifacts([e, second], artifacts, []).some(x => x.startsWith('near-duplicate:')));
});
