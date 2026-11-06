import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { root } from './runtime.ts';
import { readArtifacts } from './artifacts.ts';
import { auditCorpusFamilies } from './corpus-families.ts';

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
    const rows=(await readFile(join(root,'simulator/data/corpus-index.jsonl'),'utf8')).trim().split(/\r?\n/).map(line=>JSON.parse(line));
    const events=JSON.parse(await readFile(join(root,'simulator/data/corpus-plan.json'),'utf8'));
    const current=auditCorpusFamilies(rows,events,await readArtifacts(join(root,'simulator/data/corpus')));
    integrityReady=current.qualification_ready;
    const b = JSON.parse(await readFile(join(root, benchmarkPath), 'utf8'));
    scored = b.v===2&&b.fixture === false && b.status === 'complete' && b.split === 'test' && b.results.length > 0&&b.corpus_integrity?.qualification_ready===true&&b.corpus_integrity?.corpus_sha256===current.corpus_sha256&&integrityReady;
  } catch {}
  lines.push(`CORPUS_FAMILY_ISOLATION=${integrityReady?'PASS':'BLOCKED_OR_UNVERIFIED'}`);
  lines.push(`${scored ? 'PRESENT_REQUIRES_SCORE_REVIEW' : 'MISSING'} ${benchmarkPath}`);
  const report = await readFile(join(root, 'reports/performance-comparison.md'), 'utf8');
  const reportComplete = scored && !report.includes('Not measured') && !report.includes('Pending Phase 2');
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
