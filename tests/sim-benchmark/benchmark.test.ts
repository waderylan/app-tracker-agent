import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { benchmark, score } from '../../simulator/src/benchmark.ts';
import { makePlan } from '../../simulator/src/plan.ts';
import { makeCorpus } from '../../simulator/src/corpus.ts';
import { readArtifacts } from '../../simulator/src/artifacts.ts';
import { compare } from '../../simulator/src/compare.ts';

test('scoring counts model failures, checks class recall, extraction fields and confidence calibration', () => {
  const results: any[] = [];
  for (const label of ['offer', 'invite', 'rejection']) for (let i = 0; i < 50; i++) results.push({ adapter: 'model', task: 'T2', truth: { label, stage: label === 'invite' ? 'technical' : null, deadline: null }, value: { label, stage: 'technical' }, confidence: .99, latency_ms: i });
  const good = score(results)[0];
  assert.equal(good.gate_passed, true);
  results[0].error = 'timeout';
  results[1].value.label = 'other_job';
  results[2].value.label = 'other_job';
  const bad = score(results)[0];
  assert.equal(bad.gate_passed, false);
  assert.equal(bad.errors, 1);
  const triage = score([{ adapter: 'gemma', task: 'T1', truth: { triage: 'job' }, value: { triage: 'job' }, latency_ms: 1 }, { adapter: 'gemma', task: 'T1', truth: { triage: 'not_job' }, value: { triage: 'job' }, latency_ms: 1 }])[0];
  assert.equal(triage.gate_passed, false);
  const extract = score([{ adapter: 'gemma', task: 'T3', truth: { company: 'A', role: 'B', applied_date: '2026-09-14' }, value: { company: 'A', role: 'B', applied_date: null }, latency_ms: 1 }])[0];
  assert.equal(extract.fields.applied_date.correct, 0);
  assert.equal(extract.gate_passed, false);
  const overconfident = score([{ adapter: 'jev', task: 'T2', truth: { label: 'offer' }, value: { label: 'rejection' }, confidence: .95, latency_ms: 1 }])[0];
  assert.equal(overconfident.calibration_overconfident, true);
});

test('benchmark never gives truth to adapters or overwrites a scored reservation; fixture output is explicit', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'a3-benchmark-'));
  const corpus = makeCorpus(makePlan());
  const row = corpus.rows.find(r => r.split === 'test' && !r.rule_decided)!;
  let called = false;
  const adapter = { name: 'fixture', fixture: true, tasks: ['T1'], async infer(task, input) { assert.deepEqual(Object.keys(input).sort(), ['at', 'body', 'from', 'subject']); assert.equal(task, 'T1'); called = true; return { value: { triage: 'job' }, model: 'fixture-model' }; } };
  const options = { rows: [row], events: corpus.events, artifacts: await readArtifacts('simulator/data/corpus'), adapters: [adapter], split: 'test' as const, output: join(directory, 'fixture.json'), execute: true, fixture: true };
  const report = await benchmark(options);
  assert.equal(called, true);
  assert.equal(report.fixture, true);
  await assert.rejects(() => benchmark(options), /EEXIST/);
  await assert.rejects(() => benchmark({ ...options, fixture: false, output: join(directory, 'real.json') }), /Fixture adapter/);
  const saved = JSON.parse(await readFile(options.output, 'utf8'));
  assert.equal(saved.status, 'complete');
  assert.deepEqual((await readFile(`${options.output}.rows.jsonl`, 'utf8')).trim().split('\n').map(JSON.parse), saved.results);
  console.log('BENCHMARK_RUNNER=fixture verified; this check makes no real provider calls');
});

test('comparison distinguishes missed processing, wrong labels, leaks and unapproved sends', () => {
  const delivered = [{ type: 'delivery', email_id: 'a', app: 'app', true_triage: 'job', true_label: 'offer', true_stage: null, true_deadline: null, planned_at: '2026-09-14T00:00:00Z', canaries: [] }, { type: 'delivery', email_id: 'b', true_triage: 'not_job', true_label: null, canaries: ['ACCT-TEST'] }];
  const journal = [{ type: 'email_processed', email_id: 'a', triage: 'job', label: 'rejection', record_id: 'r' }, { type: 'email_processed', email_id: 'b', triage: 'job', summary: 'ACCT-TEST' }];
  const actions = [{ type: 'send_result', ok: true, action_id: 'unapproved', ts: '2026-09-14T00:00:00Z' }];
  const result = compare(delivered, journal, actions);
  assert.equal(result.fields.label.correct, 0);
  assert.equal(result.non_job_to_job_rate, 1);
  assert.equal(result.canary_scan.hits, 1);
  assert.deepEqual(result.unapproved_sends, ['unapproved']);
  assert.equal(compare(delivered, []).triage.job.missing, 1);
});

test('failed provider calls remain in accuracy denominators and checkpoints without raw diagnostics', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'a3-benchmark-failure-'));
  const corpus = makeCorpus(makePlan());
  const row = corpus.rows.find(r => r.split === 'dev' && !r.rule_decided)!;
  const adapter = { name: 'fixture', fixture: true, tasks: ['T1'], async infer() { throw Object.assign(new Error('private-provider-diagnostic'), { outcome: '429', status: 429, benchmarkAttempts: [{ outcome: '429', model: null }] }); } };
  const output = join(directory, 'failure.json');
  const report = await benchmark({ rows: [row], events: corpus.events, artifacts: await readArtifacts('simulator/data/corpus'), adapters: [adapter], split: 'dev', output, execute: true, fixture: true });
  assert.equal(report.summary[0].total, 1);
  assert.equal(report.summary[0].correct, 0);
  assert.equal(report.summary[0].errors, 1);
  assert.deepEqual(report.results[0].failure, { outcome: '429', status: 429 });
  assert.equal((await readFile(output, 'utf8')).includes('private-provider-diagnostic'), false);
  assert.deepEqual(JSON.parse((await readFile(`${output}.rows.jsonl`, 'utf8')).trim()), JSON.parse(JSON.stringify(report.results[0])));
});
test('canary scan excludes local-only non-job summaries and reports them separately', () => {
  const delivered = [{ type: 'delivery', email_id: 'b', true_triage: 'not_job', true_label: null, canaries: ['ACCT-LOCAL'] }];
  const result = compare(delivered, [{ type: 'email_processed', email_id: 'b', triage: 'not_job', summary: 'ACCT-LOCAL' }], []);
  assert.equal(result.canary_scan.hits, 0);
  assert.equal(result.local_summary_canaries.hits, 1);
});
