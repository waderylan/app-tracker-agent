import { readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateChronology } from './plan.ts';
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
  for (const file of files.sort()) if (/^(journal|actions-(gw|poll)|routing-(poll|briefing|recap)|briefing|recap)-\d{4}-\d{2}-\d{2}\.jsonl$/.test(file)) rows.push(...await readLines(join(directory, file)));
  return rows.sort((a, b) => a.ts.localeCompare(b.ts));
}
export async function moduleFrom(path: string) { return import(pathToFileURL(resolve(path)).href); }
export async function runtime(args: Record<string, any>) {
  const planPath = resolve(args.plan ?? join(root, 'simulator/data/plan.json'));
  const plan = JSON.parse(await readFile(planPath, 'utf8'));
  validateChronology(plan);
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
  let clockFile = args['clock-file'] ? resolve(args['clock-file']) : undefined;
  if (args['pipeline-adapter']) {
    const module = await moduleFrom(args['pipeline-adapter'] === 'phase2' ? join(root, 'simulator/src/phase2-pipeline.ts') : args['pipeline-adapter']);
    if (module.createPipelineAdapter) {
      clockFile ??= join(directory, 'clock.txt');
      pipeline = await module.createPipelineAdapter({ directory, clockFile, mode, targets, config: config.pipeline, envFile: args['env-file'], canaries: plan.events.flatMap(e => e.canaries) });
    } else pipeline = module;
    if (pipeline.environment !== 'local' || ['poll', 'health'].some(name => typeof pipeline[name] !== 'function')) throw new Error('Pipeline adapter must declare environment=local and implement poll and health');
  }
  if (args['journal-dir'] && !config.backlogLimit) config.backlogLimit = 100;
  const health = args['journal-dir'] ? async () => {
    const rows = await journalEntries(resolve(args['journal-dir']));
    const latest = rows.filter(r => r.type === 'poll_summary').at(-1);
    if (!latest) throw new Error('No pipeline health summary; refusing unmonitored delivery');
    return { pending_backlog: latest.pending_backlog, gemma_ok: latest.gemma_ok };
  } : undefined;
  if (mode === 'google' && !health && !pipeline) throw new Error('Real delivery requires --journal-dir with poll summaries or a local pipeline adapter');
  const core = engine({ plan, artifacts, directory, destination: digest(targets), delivery, pipeline, health, offset, backlogLimit: config.backlogLimit ?? 100, clockFile, mode });
  return { core, plan, artifacts, directory, config, mode, offset, pipeline, journalDir: args['journal-dir'] ?? pipeline?.journalDir };
}
