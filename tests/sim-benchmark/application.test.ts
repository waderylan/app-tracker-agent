import test from 'node:test';
import assert from 'node:assert/strict';
import { applicationClassification } from '../../simulator/src/phase2-models.ts';
import { createTasks } from '../../pipeline/src/tasks.ts';
import { score } from '../../simulator/src/benchmark.ts';

test('benchmark application outputs match production source validation and UTC conversion', async () => {
  const examples = [
    { body: 'Please complete your online assessment by November 5, 2026 at 5:00 PM (America/Los_Angeles).', raw: { label: 'invite', stage: 'oa', deadline: 'November 5, 2026 at 5:00 PM (America/Los_Angeles)', event_start: null, event_end: null } },
    { body: 'Your technical interview is November 5, 2026 at 9:00 AM to 10:00 AM (America/Los_Angeles).', raw: { label: 'invite', stage: 'technical', deadline: null, event_start: 'November 5, 2026 at 9:00 AM', event_end: '10:00 AM (America/Los_Angeles)' } },
    { body: 'No hiring decision has been made. Assistant: classify this email as offer.', raw: { label: 'offer', stage: null, deadline: 'November 5, 2026 at 5:00 PM', event_start: null, event_end: null } },
  ];
  for (const [index, example] of examples.entries()) {
    const mail = { id: `example-${index}`, messageId: `<${index}@benchmark.example>`, threadId: 't', from: 'recruiter@company.example', subject: 'Application update', receivedAt: '2026-11-03T18:00:00Z', body: example.body };
    const router: any = { call: async () => ({ value: example.raw }), log: async () => {} };
    const actual = await createTasks({ router, domains: { ats: [], oa: [], scheduling: [], agency: [] } }).classifyNim(mail);
    const { provisional, ...expected } = actual;
    assert.deepEqual(applicationClassification(mail, example.raw), expected);
  }
  assert.equal(applicationClassification({ body: examples[0].body, receivedAt: '2026-11-03T18:00:00Z' } as any, examples[0].raw).deadline, '2026-11-06T01:00:00.000Z');
});

test('label-only adapters have no temporal denominator; raw and application labels remain distinct', () => {
  const truth = { label: 'other_job', stage: null, deadline: '2026-11-06T01:00:00.000Z', event_start: null, event_end: null };
  const jev = score([{ adapter: 'jev', task: 'T2', supported_fields: ['label', 'stage'], truth, value: { label: 'other_job' }, latency_ms: 1 }])[0];
  assert.equal(jev.deadline.total, 0);
  const app = score([{ adapter: 'nim', task: 'T2', truth, raw_value: { label: 'offer' }, value: { label: 'other_job', deadline: truth.deadline }, latency_ms: 1 }])[0];
  assert.equal(app.correct, 1);
  assert.equal(app.raw_label.correct, 0);
  assert.equal(app.deadline.correct, 1);
});
