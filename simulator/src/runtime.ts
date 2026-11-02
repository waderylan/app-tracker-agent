import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { engine } from './engine.ts';
import { assertTargets, fixtureDelivery, googleDelivery } from './delivery.ts';
import { loadValidated } from './artifacts.ts';
import { readLines } from './storage.ts';
import { digest } from './model.ts';

export const root = resolve(import.meta.dirname, '../..');
export async function journalEntries(directory?: string) {
  if (!directory) return [];
  const files = await readdir(directory);
  const rows = [];
  for (const file of files.sort()) if (/^(journal|actions-(gw|poll)|briefing|recap)-\d{4}-\d{2}-\d{2}\.jsonl$/.test(file)) rows.push(...await readLines(join(directory, file)));
  return rows.sort((a, b) => a.ts.localeCompare(b.ts));
}
export async function moduleFrom(path: string) { return import(pathToFileURL(resolve(path)).href); }
export async function runtime(args: Record<string, any>) {
  const planPath = resolve(args.plan ?? join(root, 'simulator/data/plan.json'));
  const plan = JSON.parse(await readFile(planPath, 'utf8'));
  const artifacts = await loadValidated(plan.events, resolve(args.artifacts ?? join(root, 'simulator/data/emails')), join(root, 'simulator/authoring/blocklist.txt'));
  const config = JSON.parse(await readFile(resolve(args.config ?? join(root, 'simulator/config.example.json')), 'utf8'));
  const targets = config.targets;
  const mode = args.execute ? 'google' as const : 'fixture' as const;
  if (mode === 'google') assertTargets(targets, { account: args['confirm-account'], calendar: args['confirm-calendar'] });
  const offset = args['showcase-start'] ? Date.parse(args['showcase-start']) - Date.parse(plan.showcase.start) : 0;
  if (!Number.isFinite(offset)) throw new Error('Invalid showcase start');
  const directory = resolve(args.state ?? join(root, 'scratch/phase5/run'));
  const delivery = mode === 'google' ? googleDelivery(targets, { account: args['confirm-account'], calendar: args['confirm-calendar'] }, true) : fixtureDelivery(join(directory, 'sink'), targets);
  let pipeline;
  if (args['pipeline-adapter']) {
    pipeline = await moduleFrom(args['pipeline-adapter']);
    if (pipeline.environment !== 'local' || ['poll', 'briefing', 'recap', 'health'].some(name => typeof pipeline[name] !== 'function')) throw new Error('Pipeline adapter must declare environment=local and implement poll, briefing, recap, health');
  }
  if (args['journal-dir'] && !config.backlogLimit) config.backlogLimit = 100;
  const health = args['journal-dir'] ? async () => {
    const rows = await journalEntries(resolve(args['journal-dir']));
    const latest = rows.filter(r => r.type === 'poll_summary').at(-1);
    if (!latest) throw new Error('No pipeline health summary; refusing unmonitored delivery');
    return { pending_backlog: latest.pending_backlog, gemma_ok: latest.gemma_ok };
  } : undefined;
  if (mode === 'google' && !health && !pipeline) throw new Error('Real delivery requires --journal-dir with poll summaries or a local pipeline adapter');
  const core = engine({ plan, artifacts, directory, destination: digest(targets), delivery, pipeline, health, offset, backlogLimit: config.backlogLimit ?? 100, clockFile: args['clock-file'] ? resolve(args['clock-file']) : undefined, mode });
  return { core, plan, artifacts, directory, config, mode, offset };
}
