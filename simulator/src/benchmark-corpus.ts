import { readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { loadValidated } from './artifacts.ts';
import { readLines } from './storage.ts';
import { root } from './runtime.ts';

export async function benchmarkCorpus(directory = 'simulator/data') {
  const absolute = resolve(root, directory);
  const events = JSON.parse(await readFile(join(absolute, 'corpus-plan.json'), 'utf8'));
  const artifacts = await loadValidated(events, join(absolute, 'corpus'), join(root, 'simulator/authoring/blocklist.txt'));
  return { events, artifacts, rows: await readLines(join(absolute, 'corpus-index.jsonl')), corpusDirectory: relative(root, absolute).replaceAll('\\', '/') };
}

export function benchmarkCoverage(rows: any[], split: string, adapters: { name: string; tasks: string[] }[], results: any[]) {
  const expected = new Set<string>();
  for (const adapter of adapters) for (const task of adapter.tasks) for (const row of rows.filter(r => r.split === split)) {
    if (task === 'T1' && row.rule_decided || task === 'T2' && row.true_triage !== 'job' || task === 'T3' && row.true_label !== 'application_received') continue;
    expected.add(`${adapter.name}:${task}:${row.id}`);
  }
  const actual = results.map(r => `${r.adapter}:${r.task}:${r.id}`);
  const unique = new Set(actual);
  const missing = [...expected].filter(key => !unique.has(key));
  const unexpected = [...unique].filter(key => !expected.has(key));
  return { expected: expected.size, actual: actual.length, unique: unique.size, missing, unexpected, complete: expected.size > 0 && actual.length === unique.size && !missing.length && !unexpected.length };
}
