import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makePlan,validateChronology } from './plan.ts';
import { makeCorpus } from './corpus.ts';
import { loadValidated } from './artifacts.ts';
import { iso } from './model.ts';
import { compare } from './compare.ts';
import { journalEntries, moduleFrom, root, runtime } from './runtime.ts';
import { readLines, saveJson } from './storage.ts';

export function argumentsOf(values: string[]) {
  const args: Record<string, any> = {};
  for (let i = 0; i < values.length; i++) {
    if (!/^--[a-z-]+$/.test(values[i])) throw new Error(`Unexpected argument: ${values[i]}`);
    const key = values[i].slice(2);
    if (key in args) throw new Error(`Duplicate option: ${key}`);
    if (['execute', 'confirm-reset', 'fixture', 'confirm-scored'].includes(key)) args[key] = true;
    else { if (!values[i + 1] || values[i + 1].startsWith('--')) throw new Error(`Missing value for ${key}`); args[key] = values[++i]; }
  }
  return args;
}

export async function main(values = process.argv.slice(2)) {
  const [command = 'help', ...rest] = values;
  const args = argumentsOf(rest);
  if (command === 'help') {
    console.log('Simulator commands: plan, validate, show, seed, advance, live, compare, export, build-corpus, benchmark, reset, ui, gate. See simulator/README.md for exact commands. Default delivery is a local file sink; --execute requires explicit Google target confirmations and pipeline health.');
    return;
  }
  if (command === 'plan') {
    if (!args.output) throw new Error('plan requires --output; committed data is never overwritten implicitly');
    const config = args.config ? JSON.parse(await readFile(args.config, 'utf8')) : {};
    const plan = makePlan(config);
    await saveJson(resolve(args.output), plan);
    console.log(JSON.stringify({ applications: plan.applications.length, events: plan.events.length, showcase: plan.showcase })); return;
  }
  if (command === 'validate') {
    const p = JSON.parse(await readFile(args.plan ?? join(root, 'simulator/data/plan.json'), 'utf8'));
    validateChronology(p);
    const artifacts = await loadValidated(p.events, args.artifacts ?? join(root, 'simulator/data/emails'), join(root, 'simulator/authoring/blocklist.txt'));
    console.log(`PASS ${artifacts.size} authored emails`); return;
  }
  if (command === 'build-corpus') {
    if (!args.output) throw new Error('build-corpus requires --output');
    const p = JSON.parse(await readFile(args.plan ?? join(root, 'simulator/data/plan.json'), 'utf8'));
    const corpus = makeCorpus(p);
    await writeFile(args.output, corpus.rows.map(r => JSON.stringify(r)).join('\n') + '\n'); console.log(`PASS ${corpus.rows.length} corpus index rows`); return;
  }
  if (command === 'benchmark') {
    const { benchmark, reportMarkdown } = await import('./benchmark.ts');
    const { benchmarkCorpus } = await import('./benchmark-corpus.ts');
    if (!args['model-adapter']) throw new Error('Phase 2 model adapter missing; scored benchmark not available');
    if (!args['confirm-scored']) throw new Error('Scored run requires --confirm-scored and owner attendance');
    const mod = await moduleFrom(args['model-adapter'] === 'phase2' ? join(root, 'simulator/src/phase2-models.ts') : args['model-adapter']);
    const adapters = mod.createModelAdapters ? await mod.createModelAdapters({ envFile: args['env-file'], models: args.models?.split(',') }) : mod.adapters;
    const corpus = await benchmarkCorpus(args['corpus-dir']);
    if (!['dev', 'test'].includes(args.split) || !args.output) throw new Error('benchmark requires --split dev|test and --output');
    if (args.fixture && args.report && resolve(args.report) === join(root, 'reports/performance-comparison.md')) throw new Error('Fixture output cannot replace the provider comparison report');
    const report = await benchmark({ ...corpus, adapters, split: args.split, output: args.output, execute: !!args.execute, fixture: !!args.fixture, threshold: Number(args.threshold ?? .8) });
    if (args.report) await writeFile(args.report, reportMarkdown(report));
    console.log(JSON.stringify({ status: report.status, fixture: report.fixture, summary: report.summary })); return;
  }
  if (command === 'gate') { const { gate } = await import('./gate.ts'); return gate(); }
  if(command==='ui'&&args['viewer-export']){const {serveExport}=await import('./ui.ts');return serveExport(resolve(args['viewer-export']),args);}
  const app = await runtime(args);
  if (command === 'show') { console.log(JSON.stringify(await app.core.show(Number(args.limit ?? 20)), null, 2)); return; }
  if (command === 'seed') { console.log(JSON.stringify(await app.core.seed())); return; }
  if (command === 'advance') {
    if (!args.to) throw new Error('advance requires --to');
    console.log(JSON.stringify(await app.core.advance(iso(args.to), Number(args['step-minutes'] ?? 10)))); return;
  }
  if (command === 'live') {
    if (args['clock-file'] || args['pipeline-adapter']) throw new Error('Live cloud delivery uses real time and cloud cron, without a replay clock or local job runner');
    if (!args['showcase-start']) throw new Error('live requires --showcase-start fixed for the run; seed earlier history before starting');
    const start = Date.parse(app.plan.showcase.start) + app.offset;
    const end = Date.parse(app.plan.showcase.end) + app.offset;
    if (Date.now() < start) throw new Error('Showcase has not started; use the fixed start time when it is due');
    const existing = await readLines(join(app.directory, 'delivery.jsonl'));
    if (!(await app.core.state()).seed_complete) throw new Error('Assistant history is not fully processed; complete seed before live delivery');
    const seededIds = new Set(existing.filter(r => r.type === 'delivery').map(r => r.event_id));
    if (app.plan.events.some(e => Date.parse(e.at) + app.offset < start && !seededIds.has(e.id))) throw new Error('History is not seeded in this run directory; refusing a live backfill burst');
    let stop = false;
    const signal = () => { stop = true; };
    process.once('SIGINT', signal); process.once('SIGTERM', signal);
    try { while (!stop && Date.now() < end) { console.log(JSON.stringify(await app.core.step(iso(Date.now())))); await new Promise(r => setTimeout(r, 1000)); } }
    finally { process.removeListener('SIGINT', signal); process.removeListener('SIGTERM', signal); }
    return;
  }
  if (command === 'reset') { await app.core.reset(!!args['confirm-reset']); console.log('PASS recorded scenario deliveries reset'); return; }
  if (command === 'export') {
    if (!args.output) throw new Error('export requires --output');
    await writeFile(args.output, await readFile(join(app.directory, 'delivery.jsonl'))); console.log('PASS delivery log exported'); return;
  }
  if (command === 'compare') {
    const rows = await journalEntries(app.journalDir);
    const report = compare(await readLines(join(app.directory, 'delivery.jsonl')), rows.filter(r => !r.type.startsWith('draft_') && !r.type.startsWith('calendar_') && r.type !== 'send_result'), rows, (await app.core.state()).cursor);
    if (args.output) await saveJson(args.output, report);
    console.log(JSON.stringify(report, null, 2)); return;
  }
  if (command === 'ui') { const { serve } = await import('./ui.ts'); return serve(app, args); }
  throw new Error(`Unknown simulator command: ${command}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
