import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { performance } from 'node:perf_hooks';
import { digest, render, type Artifact, type Event } from './model.ts';
import { classificationApplicability,cancelledWithoutReplacement } from '../../pipeline/src/core/classification.ts';
import { factualBody } from '../../pipeline/src/evidence.ts';
import { auditCorpusFamilies } from './corpus-families.ts';

export type ModelAdapter = { name: string; tasks: string[]; outputs?: string[]; fixture?: boolean; infer(task: string, input: { subject: string; body: string; from: string; at: string }): Promise<{ value: any; raw_value?: any; model: string; confidence?: number; tokens_in?: number; tokens_out?: number; billed_usd?: number; attempts?: any[] }> };
const ratio = (correct: number, total: number) => total ? correct / total : null;
export function classificationTruth(row:any,body:string) {
  const stage=row.true_label==='invite'?row.true_stage??'unknown':null;
  const applicable=classificationApplicability(row.true_label,stage);
  const source=factualBody({body});
  const cancellation=row.true_label==='scheduling_update'&&cancelledWithoutReplacement(source);
  return {label:row.true_label,stage,deadline:applicable.deadline?row.true_deadline:null,event_start:applicable.event&&!cancellation?row.true_event_start:null,event_end:applicable.event&&!cancellation?row.true_event_end:null};
}

export function timeSourceCopy(raw:any,body:string) {
  const source=factualBody({body});
  return Object.fromEntries(['deadline','event_start','event_end'].filter(field=>typeof raw?.[field]==='string').map(field=>{
    const value=raw[field];
    const explicitIso=/^\d{4}-\d\d-\d\dT/.test(value)&&[...source.matchAll(/\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)/g)].some(match=>Date.parse(match[0])===Date.parse(value));
    return [field,source.includes(value)||explicitIso];
  }));
}
export function score(results: any[]) {
  const groups: Record<string, any> = {};
  for (const r of results) {
    const key = `${r.adapter}:${r.task}`;
    const g = groups[key] ??= { adapter: r.adapter, task: r.task, correct: 0, total: 0, errors: 0, latency_ms: [], tokens_in: 0, tokens_out: 0, tokens_measured: 0, billed_usd: 0, billing_measured: 0, by_class: {}, deadline: { correct: 0, total: 0 }, event_start: { correct: 0, total: 0 }, event_end: { correct: 0, total: 0 }, raw_label: { correct: 0, total: 0 }, stage: { correct: 0, total: 0 }, source_copy: { correct:0,total:0 }, fields: {}, calibration: [] };
    g.total++; g.latency_ms.push(r.latency_ms);
    if (r.error) g.errors++;
    const truth = r.truth;
    const value = r.value;
    const cls = r.task === 'T1' ? truth.triage : truth.label ?? 'extraction';
    const clsMetric = g.by_class[cls] ??= { correct: 0, total: 0 };
    clsMetric.total++;
    const right = r.task === 'T1' ? value?.triage === truth.triage : r.task === 'T2' ? value?.label === truth.label : ['company', 'role', 'applied_date'].every(k => value?.[k] === truth[k]);
    if (!r.error && right) { g.correct++; clsMetric.correct++; }
    if (r.task === 'T2' && truth.stage) { g.stage.total++; if (!r.error && value?.stage === truth.stage) g.stage.correct++; }
    if (r.task === 'T2') { g.raw_label.total++; if (!r.error && (r.raw_value??value)?.label === truth.label) g.raw_label.correct++; }
    if (r.task === 'T2') for (const field of ['deadline', 'event_start', 'event_end']) {
      if (truth[field] && (!r.supported_fields || r.supported_fields.includes(field))) { g[field].total++; if (!r.error && value?.[field] && Date.parse(value[field]) === Date.parse(truth[field])) g[field].correct++; }
    }
    if (r.task === 'T3') for (const k of ['company', 'role', 'applied_date']) { const f = g.fields[k] ??= { correct: 0, total: 0 }; f.total++; if (!r.error && value?.[k] === truth[k]) f.correct++; }
    if (r.source_copy) for(const copied of Object.values(r.source_copy)) {g.source_copy.total++;if(!r.error&&copied===true)g.source_copy.correct++;}
    const calibrationValue=r.raw_value??value;
    const calibratedRight=r.task==='T2'?calibrationValue?.label===truth.label&&(calibrationValue?.stage??null)===(truth.stage??null):right;
    if (typeof r.confidence === 'number' && r.confidence >= 0 && r.confidence <= 1) g.calibration.push({ confidence: r.confidence, correct: !!calibratedRight && !r.error });
    if (Number.isFinite(r.tokens_in) && Number.isFinite(r.tokens_out)) { g.tokens_in += r.tokens_in; g.tokens_out += r.tokens_out; g.tokens_measured++; }
    if (Number.isFinite(r.billed_usd)) { g.billed_usd += r.billed_usd; g.billing_measured++; }
  }
  return Object.values(groups).map((g: any) => {
    const latencies = g.latency_ms.sort((a, b) => a - b);
    const bins = Array.from({ length: 10 }, (_, i) => {
      const values = g.calibration.filter(c => Math.min(9, Math.floor(c.confidence * 10)) === i);
      return { lower: i / 10, count: values.length, stated: values.length ? values.reduce((s, c) => s + c.confidence, 0) / values.length : null, observed: values.length ? values.filter(c => c.correct).length / values.length : null };
    });
    const classRecall = Object.fromEntries(Object.entries(g.by_class).map(([k, v]: any) => [k, { ...v, recall: ratio(v.correct, v.total) }]));
    const accuracy = ratio(g.correct, g.total);
    const gate = g.task === 'T1' ? accuracy !== null && (classRecall.job?.recall ?? 0) >= .95 && 1 - (classRecall.not_job?.recall ?? 0) <= .03 : g.task === 'T2' ? accuracy !== null && accuracy >= .9 && ['rejection', 'offer', 'invite'].every(c => (classRecall[c]?.total ?? 0) >= 50 && classRecall[c].recall >= .95) : Object.values(g.fields).every((v: any) => v.total && v.correct / v.total >= .9);
    return { ...g, latency_ms: undefined, calibration: undefined, accuracy, by_class: classRecall, median_ms: latencies[Math.floor(latencies.length / 2)] ?? null, p95_ms: latencies[Math.min(latencies.length - 1, Math.floor(latencies.length * .95))] ?? null, calibration_bins: bins, calibration_overconfident: bins.some(b => b.count && b.stated! - b.observed! > .1), gate_passed: gate, gemma_fallback_passed: g.task === 'T2' ? accuracy !== null && accuracy >= .8 : null, deadline_accuracy: ratio(g.deadline.correct, g.deadline.total) };
  });
}

export async function benchmark(options: { rows: any[]; events: Event[]; artifacts: Map<string, Artifact>; corpusDirectory?: string; adapters: ModelAdapter[]; split: 'dev' | 'test'; output: string; execute: boolean; fixture?: boolean; threshold?: number }) {
  if (!options.execute) throw new Error('Scored calls require --execute after reviewing the corpus and adapter');
  if (!options.adapters.length) throw new Error('No Phase 2 model adapter is available');
  if (options.adapters.some(a => !a.fixture) && options.fixture) throw new Error('A fixture run cannot call a real adapter');
  if (options.adapters.some(a => a.fixture) && !options.fixture) throw new Error('Fixture adapter cannot produce scored evidence');
  if (options.threshold !== undefined && (!Number.isFinite(options.threshold) || options.threshold < 0 || options.threshold > 1)) throw new Error('Invalid frozen Jev threshold');
  const selected = options.rows.filter(r => r.split === options.split);
  const corpusIntegrity=auditCorpusFamilies(options.rows,options.events,options.artifacts);
  if(options.split==='test'&&!options.fixture&&!corpusIntegrity.qualification_ready)throw new Error('Held-out qualification requires separate development/test wording families; author fresh unexposed wording before scored test inference.');
  const frozen = digest({ version:2,corpus_sha256:corpusIntegrity.corpus_sha256, adapters: options.adapters.map(a => [a.name, a.tasks,a.outputs]), threshold: options.threshold ?? .8 });
  const { open } = await import('node:fs/promises');
  await mkdir(dirname(options.output), { recursive: true });
  // Exclusive creation prevents silently tuning and overwriting the held-out score.
  const reservation = await open(options.output, 'wx');
  await reservation.writeFile(JSON.stringify({ status: 'running', fingerprint: frozen, fixture: !!options.fixture })); await reservation.close();
  await writeFile(`${options.output}.rows.jsonl`, '', { flag: 'wx', mode: 0o600 });
  const results: any[] = [];
  try {
    for (const adapter of options.adapters) for (const task of adapter.tasks) for (const row of selected) {
      if (!['T1', 'T2', 'T3'].includes(task)) throw new Error('Unknown benchmark task');
      if (task === 'T1' && row.rule_decided || task === 'T2' && row.true_triage !== 'job' || task === 'T3' && row.true_label !== 'application_received') continue;
      const event = options.events.find(e => e.id === row.id)!;
      const artifact = options.artifacts.get(row.id)!;
      const input = { subject: render(artifact.subject, event), body: render(artifact.body, event), from: event.sender, at: event.at };
      const truth = task === 'T1' ? { triage: row.true_triage } : task === 'T2' ? classificationTruth(row,input.body) : { company: row.company, role: row.role, applied_date: row.applied_date };
      const start = performance.now();
      try {
        const reply = await adapter.infer(task, input);
        if (!reply.model || typeof reply.model !== 'string') throw new Error('Responding model identity missing');
        results.push({ adapter: adapter.name, task, id: row.id, truth, source_truth:task==='T2'?{deadline:row.true_deadline,event_start:row.true_event_start,event_end:row.true_event_end}:undefined, supported_fields: adapter.outputs, ...reply, source_copy:task==='T2'&&(!adapter.outputs||adapter.outputs.includes('deadline'))?timeSourceCopy(reply.raw_value??reply.value,input.body):undefined, latency_ms: performance.now() - start });
      } catch (error: any) { results.push({ adapter: adapter.name, task, id: row.id, truth, supported_fields: adapter.outputs, value: null, error: 'model_call_failed', failure: { outcome: ['invalid_json', 'timeout', '429'].includes(error.outcome) ? error.outcome : 'adapter_error', ...(Number.isInteger(error.status) ? { status: error.status } : {}) }, attempts: error.benchmarkAttempts ?? [], latency_ms: performance.now() - start }); }
      await appendFile(`${options.output}.rows.jsonl`, JSON.stringify(results.at(-1)) + '\n');
      if (results.length % 25 === 0) console.log(`BENCHMARK_PROGRESS completed=${results.length} adapter=${adapter.name} task=${task} errors=${results.filter(r => r.error).length}`);
    }
    const report = { v: 2, status: 'complete', fixture: !!options.fixture, split: options.split, fingerprint: frozen, corpus_directory: options.corpusDirectory ?? 'simulator/data', adapters: options.adapters.map(({ name, tasks, outputs }) => ({ name, tasks, outputs })), corpus_integrity:corpusIntegrity, calibration_target:'raw_label_and_stage', ts: new Date().toISOString(), threshold: options.threshold ?? .8, privacy_exception: 'synthetic benchmark only; raw non-job corpus may be evaluated by cloud models', summary: score(results), results };
    await writeFile(options.output, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
    return report;
  } catch (error) { await writeFile(options.output, JSON.stringify({ status: 'interrupted', fingerprint: frozen, fixture: !!options.fixture, results }, null, 2)); throw error; }
}

export function reportMarkdown(report: any) {
  const pct = (value: number | null) => value === null ? 'Not measured' : `${(value * 100).toFixed(1)}%`;
  const lines = ['# Performance Comparison', '', `- Run: ${report.ts}; split: ${report.split}; ${report.fixture ? 'FIXTURE ONLY, not provider measurements' : 'actual adapter calls'}.`, `- Frozen corpus/adapter fingerprint: ${report.fingerprint}.`, `- Jev escalation threshold: ${report.threshold}.`, `- Wording families: ${report.corpus_integrity?.family_count ?? 'not audited'}; overlapping development/test families: ${report.corpus_integrity?.overlapping_families?.length ?? 'not audited'}. This automated check does not prove absence of every semantic similarity.`, '- Raw labels are model outputs; application accuracy includes source validation for every provider. Temporal metrics include deterministic application parsing. Development flags do not qualify a held-out route.', '', '## Routing evidence', '', '| Adapter | Task | Application accuracy | Raw label accuracy | Required bar flag |', '| --- | --- | --- | --- | --- |'];
  for (const s of report.summary) lines.push(`| ${s.adapter} | ${s.task} | ${pct(s.accuracy)} | ${s.raw_label?.total?pct(s.raw_label.correct/s.raw_label.total):'Not applicable'} | ${report.split==='dev'?'development only':s.gate_passed ? 'yes' : 'no'} |`);
  lines.push('', 'The route policy remains owned by PRODUCT_SPEC.md. A passing label metric does not replace deadline, privacy or hardware checks.', '', '## Response time', '', '| Adapter | Task | Median ms | p95 ms | Failed calls |', '| --- | --- | --- | --- | --- |');
  for (const s of report.summary) lines.push(`| ${s.adapter} | ${s.task} | ${s.median_ms?.toFixed(1) ?? 'Not measured'} | ${s.p95_ms?.toFixed(1) ?? 'Not measured'} | ${s.errors} |`);
  lines.push('', '## Output quality', '', '| Adapter | Task | Class | Recall | Examples |', '| --- | --- | --- | --- | --- |');
  for (const s of report.summary) for (const [cls, v] of Object.entries(s.by_class) as any) lines.push(`| ${s.adapter} | ${s.task} | ${cls} | ${pct(v.recall)} | ${v.total} |`);
  for (const s of report.summary) {
    if (s.deadline.total) lines.push('', `- ${s.adapter} deadline exact match: ${pct(s.deadline_accuracy)} on ${s.deadline.total} examples.`);
    if (s.stage.total) lines.push(`- ${s.adapter} invite-stage accuracy: ${pct(s.stage.correct / s.stage.total)}.`);
    for (const [field, v] of Object.entries(s.fields) as any) lines.push(`- ${s.adapter} ${field} exact match: ${pct(v.correct / v.total)}.`);
    for(const field of ['event_start','event_end'])if(s[field]?.total)lines.push(`- ${s.adapter} ${field} exact match: ${pct(s[field].correct/s[field].total)} on ${s[field].total} applicable source events.`);
    if(s.source_copy?.total)lines.push(`- ${s.adapter} emitted time fields copied from source: ${s.source_copy.correct}/${s.source_copy.total}; correct normalized UTC does not establish source-copy compliance.`);
    if (s.calibration_bins.some(b => b.count)) lines.push(`- ${s.adapter} calibration against ${report.calibration_target??'the archived scorer target'}: ${s.calibration_overconfident ? 'overconfidence exceeds 10 points in a bin; use structural escalation' : 'no overconfidence bin exceeds 10 points'}. Bin values are in the JSON evidence.`);
  }
  lines.push('', '## Cost', '', '| Adapter | Task | Input tokens | Output tokens | Actual billed USD |', '| --- | --- | --- | --- | --- |');
  for (const s of report.summary) lines.push(`| ${s.adapter} | ${s.task} | ${s.tokens_measured ? s.tokens_in : 'Not measured'} | ${s.tokens_measured ? s.tokens_out : 'Not measured'} | ${s.billing_measured ? s.billed_usd.toFixed(6) : 'Not measured'} |`);
  lines.push('', '- Token and billing coverage is recorded in the JSON. Missing usage is not a zero-cost claim.', '- List-price equivalents require verified current provider prices. Full agent turns and Ollama hardware residency require separate captures.', '');
  return lines.join('\n');
}
