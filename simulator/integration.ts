import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
const run = promisify(execFile);
const suites = ['simulator', 'sim-validate-tool', 'sim-validate', 'sim-corpus', 'sim-delivery', 'sim-advance', 'sim-benchmark', 'sim-ui', 'sim-integration'];
export async function gate() {
  const lines: string[] = [];
  let passed = true;
  for (const branch of ['phase/2', 'phase/5']) {
    try { await run('git', ['merge-base', '--is-ancestor', branch, 'HEAD'], { cwd: root, windowsHide: true }); lines.push(`PASS ancestry ${branch}`); }
    catch { lines.push(`FAIL ancestry ${branch}`); passed = false; }
  }
  for (const name of ['phase2-gate', ...suites]) {
    const path = `evidence/checks/${name}.txt`;
    let ok = false;
    try { ok = (await readFile(join(root, path), 'utf8')).trimEnd().endsWith('PASS'); } catch {}
    passed &&= ok; lines.push(`${ok ? 'PASS' : 'FAIL'} ${path}`);
  }
  let live = false;
  try {
    const data = JSON.parse(await readFile(join(root, 'evidence/checks/phase2-5-live.json'), 'utf8'));
    live = data.status === 'PASS' && data.emails === 2 && data.account_writes === 0 && data.benchmark_qualification === false && Object.values(data.checks).every(v => v === true);
  } catch {}
  passed &&= live; lines.push(`${live ? 'PASS' : 'FAIL'} evidence/checks/phase2-5-live.json`);
  lines.push('SCOPE=local integration and regression checks; existing two-email live probe evidence retained; no new live calls or full benchmark', 'PHASE4=actual briefing and recap callbacks available; complete day replay is checked by pipeline/phase4.ts', `INTEGRATION_GATE=${passed ? 'PASS' : 'FAIL'}`);
  await writeFile(join(root, 'evidence/checks/phase2-5-integration.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  if (!passed) process.exitCode = 1;
}
export async function main(mode: string) {
  if (mode === 'verify') {
    for (const args of [['pipeline/phase2.ts', 'verify'], ['pipeline/phase2.ts', 'gate'], ...suites.map(s => ['tests/check.ts', s])]) {
      await run(process.execPath, args, { cwd: root, windowsHide: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
      console.log(`${args.join(' ')}: PASS`);
    }
    return gate();
  }
  if (mode === 'gate') return gate();
  throw new Error('Usage: node simulator/integration.ts verify | gate');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv[2]).catch(error => { console.error(error.message); process.exitCode = 1; });
