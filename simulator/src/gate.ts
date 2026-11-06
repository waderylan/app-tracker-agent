import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { root } from './runtime.ts';
import { auditCorpusFamilies } from './corpus-families.ts';
import { benchmarkCorpus, benchmarkCoverage } from './benchmark-corpus.ts';
import { digest } from './model.ts';

export function scoredBenchmarkComplete(b: any, corpus: Awaited<ReturnType<typeof benchmarkCorpus>>) {
  const current = auditCorpusFamilies(corpus.rows, corpus.events, corpus.artifacts);
  if (b.v !== 2 || b.fixture !== false || b.status !== 'complete' || b.split !== 'test' || !Array.isArray(b.results) || !Array.isArray(b.adapters)) return false;
  const adapters = b.adapters;
  if (new Set(adapters.map(a => a.name)).size !== adapters.length || adapters.some(a => !Array.isArray(a.tasks) || new Set(a.tasks).size !== a.tasks.length)) return false;
  const tasks = (name: string) => adapters.find(a => a.name === name)?.tasks.join(',');
  if (!adapters.some(a => /^gemma-e[24]b$/.test(a.name) && a.tasks.join(',') === 'T1,T2,T3') || tasks('nim') !== 'T1,T2,T3' || tasks('jev') !== 'T2') return false;
  if (!current.qualification_ready || b.corpus_integrity?.corpus_sha256 !== current.corpus_sha256 || b.corpus_integrity?.qualification_ready !== true) return false;
  const test = corpus.rows.filter(r => r.split === 'test');
  if (['rejection', 'offer', 'invite'].some(label => test.filter(r => r.true_label === label).length < 50) || ['job', 'not_job'].some(triage => test.filter(r => r.true_triage === triage).length < 50) || test.filter(r => r.true_deadline).length < 50) return false;
  const frozen = digest({ version: 2, corpus_sha256: current.corpus_sha256, adapters: adapters.map(a => [a.name, a.tasks, a.outputs]), threshold: b.threshold });
  return b.fingerprint === frozen && benchmarkCoverage(corpus.rows, 'test', adapters, b.results).complete;
}

export async function gate() {
  const lines: string[] = [];
  let local = true, scored = false;
  for (const suite of ['simulator', 'sim-validate-tool', 'sim-validate', 'sim-corpus', 'sim-delivery', 'sim-advance', 'sim-benchmark', 'sim-ui']) {
    const path = `evidence/checks/${suite}.txt`;
    let pass = false;
    try { pass = (await readFile(join(root, path), 'utf8')).trim().endsWith('PASS'); } catch {}
    lines.push(`${pass ? 'PASS' : 'MISSING_OR_FAILED'} ${path}`); local &&= pass;
  }
  const realDelivery = 'evidence/checks/sim-delivery-google.json';
  let delivered = false;
  try { const data = JSON.parse(await readFile(join(root, realDelivery), 'utf8')); delivered = data.fixture === false && data.status === 'passed' && data.calendar_cleaned_up === true && Object.values(data.checks).every(v => v === true); } catch {}
  lines.push(`${delivered ? 'PASS' : 'PENDING'} ${realDelivery}`);
  const benchmarkPath = 'evidence/routing/benchmark-test.json';
  let integrityReady=false;
  try {
    const b = JSON.parse(await readFile(join(root, benchmarkPath), 'utf8'));
    const corpus = await benchmarkCorpus(b.corpus_directory);
    integrityReady = auditCorpusFamilies(corpus.rows, corpus.events, corpus.artifacts).qualification_ready;
    scored = scoredBenchmarkComplete(b, corpus);
  } catch {}
  lines.push(`CORPUS_FAMILY_ISOLATION=${integrityReady?'PASS':'BLOCKED_OR_UNVERIFIED'}`);
  lines.push(`${scored ? 'PRESENT_REQUIRES_SCORE_REVIEW' : 'MISSING'} ${benchmarkPath}`);
  const report = await readFile(join(root, 'reports/performance-comparison.md'), 'utf8');
  const reportComplete = scored && ['T1', 'T2', 'T3'].every(task => report.includes(`| ${task} `)) && report.includes(benchmarkPath);
  lines.push(`${reportComplete ? 'PRESENT_REQUIRES_REVIEW' : 'PENDING_MEASUREMENTS'} reports/performance-comparison.md`);
  const scope = await readFile(join(root, 'SCOPE.md'), 'utf8');
  const phaseItems = scope.split(/\r?\n/).filter(line => /^\| P5-\d+ \|/.test(line));
  const pending = phaseItems.filter(line => !line.includes('| done |')).map(line => line.split('|')[1].trim());
  lines.push(`PHASE_ITEMS=${pending.length ? `pending ${pending.join(', ')}` : 'all done'}`);
  lines.push(`LOCAL_GATE=${local ? 'PASS' : 'FAIL'}`);
  lines.push(`PHASE_GATE=${local && delivered && scored && reportComplete && !pending.length ? 'PASS' : 'BLOCKED'}`);
  await mkdir(join(root, 'evidence/checks'), { recursive: true });
  await writeFile(join(root, 'evidence/checks/phase5-gate.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exitCode = local && delivered && scored && reportComplete && !pending.length ? 0 : 1;
}
