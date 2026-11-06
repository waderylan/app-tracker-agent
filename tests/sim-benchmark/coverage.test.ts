import test from 'node:test';
import assert from 'node:assert/strict';
import { benchmarkCorpus, benchmarkCoverage } from '../../simulator/src/benchmark-corpus.ts';
import { scoredBenchmarkComplete } from '../../simulator/src/gate.ts';
import { auditCorpusFamilies } from '../../simulator/src/corpus-families.ts';
import { digest } from '../../simulator/src/model.ts';

test('coverage rejects missing, duplicate and unexpected model/task predictions', () => {
  const rows = [
    { id: 'receipt', split: 'test', rule_decided: true, true_triage: 'job', true_label: 'application_received' },
    { id: 'noise', split: 'test', rule_decided: false, true_triage: 'not_job', true_label: null },
  ];
  const adapters = [{ name: 'nim', tasks: ['T1', 'T2', 'T3'] }];
  const results = [{ adapter: 'nim', task: 'T1', id: 'noise' }, { adapter: 'nim', task: 'T2', id: 'receipt' }, { adapter: 'nim', task: 'T3', id: 'receipt' }];
  assert.equal(benchmarkCoverage(rows, 'test', adapters, results).complete, true);
  assert.equal(benchmarkCoverage(rows, 'test', adapters, results.slice(1)).complete, false);
  assert.equal(benchmarkCoverage(rows, 'test', adapters, [...results, results[0]]).complete, false);
  assert.equal(benchmarkCoverage(rows, 'test', adapters, [...results, { adapter: 'nim', task: 'T1', id: 'receipt' }]).complete, false);
});

test('phase gate verifies selected corpus, complete bindings and frozen integrity while retaining failed calls', async () => {
  // Use fresh fixture wording; these fabricated outputs never enter provider evidence.
  const corpus = await benchmarkCorpus();
  corpus.artifacts = new Map([...corpus.artifacts].map(([id, a]) => [id, { ...a, body: `Unique fixture wording for event ${id}.` }]));
  const adapters = [{ name: 'gemma-e4b', tasks: ['T1', 'T2', 'T3'] }, { name: 'nim', tasks: ['T1', 'T2', 'T3'] }, { name: 'jev', tasks: ['T2'], outputs: ['label', 'stage'] }];
  const results: any[] = [];
  for (const a of adapters) for (const task of a.tasks) for (const r of corpus.rows.filter(r => r.split === 'test')) {
    if (task === 'T1' && r.rule_decided || task === 'T2' && r.true_triage !== 'job' || task === 'T3' && r.true_label !== 'application_received') continue;
    results.push({ adapter: a.name, task, id: r.id, error: 'model_call_failed' });
  }
  const integrity = auditCorpusFamilies(corpus.rows, corpus.events, corpus.artifacts);
  const report = { v: 2, fixture: false, status: 'complete', split: 'test', adapters, threshold: .8, results, corpus_integrity: integrity, fingerprint: digest({ version: 2, corpus_sha256: integrity.corpus_sha256, adapters: adapters.map(a => [a.name, a.tasks, a.outputs]), threshold: .8 }) };
  assert.equal(scoredBenchmarkComplete(report, corpus), true);
  assert.equal(scoredBenchmarkComplete({ ...report, results: results.slice(1) }, corpus), false);
  assert.equal(scoredBenchmarkComplete({ ...report, results: [...results, results[0]] }, corpus), false);
  assert.equal(scoredBenchmarkComplete({ ...report, threshold: .9 }, corpus), false);
  assert.equal(scoredBenchmarkComplete({ ...report, adapters: adapters.slice(1) }, corpus), false);
  corpus.artifacts.get(corpus.rows[0].id)!.body += ' A later edit changes the corpus.';
  assert.equal(scoredBenchmarkComplete(report, corpus), false);
});
