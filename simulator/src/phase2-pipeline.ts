import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { poll as runPoll } from '../../pipeline/src/poll.ts';
import { briefing, recap } from '../../pipeline/src/reports.ts';
import { createWeatherClient } from '../../pipeline/src/adapters/weather.ts';
import { createSearchClient } from '../../pipeline/src/adapters/research.ts';
import { reduceRecords } from '../../pipeline/src/core/reducer.ts';
import { SourceError, createFixtureSources, createGogSources, gogExecutor, type GogExecutor } from '../../pipeline/src/adapters/sources.ts';
import { createFileTelegramSink } from '../../pipeline/src/adapters/telegram.ts';
import { jsonl } from '../../pipeline/src/core/jsonl.ts';
import { validateRuntime } from '../../deploy/config.ts';
import { modelClients, modelEnvironment } from './phase2-models.ts';
import { append, readJson } from './storage.ts';
import { digest } from './model.ts';
import type { ModelClient } from '../../router/clients.ts';

const project = resolve(import.meta.dirname, '../..');
// Seeding reads hundreds of messages in minutes and meets Gmail's per-minute quota; a failed read is retried after a pause.
function patient(run: GogExecutor): GogExecutor {
  return async args => {
    for (let attempt = 0; ; attempt++) {
      try { return await run(args); } catch (error) {
        if (!(error instanceof SourceError) || error.kind !== 'unavailable' || attempt === 5) throw error;
        await new Promise(done => setTimeout(done, 10_000 * 2 ** attempt));
      }
    }
  };
}
function decodeHeader(value: string) {
  return value.replace(/=\?UTF-8\?B\?([^?]+)\?=/gi, (_, data) => Buffer.from(data, 'base64').toString('utf8'));
}
export function decodeFixtureMail(id: string, text: string) {
  const split = text.indexOf('\r\n\r\n');
  if (split < 0) throw new Error('Invalid simulator RFC822 file');
  const headers = new Map<string, string>();
  for (const line of text.slice(0, split).replace(/\r\n[ \t]+/g, ' ').split('\r\n')) {
    const colon = line.indexOf(':');
    if (colon < 1) throw new Error('Invalid simulator header');
    headers.set(line.slice(0, colon).toLowerCase(), decodeHeader(line.slice(colon + 1).trim()));
  }
  if (headers.get('content-transfer-encoding') !== 'base64') throw new Error('Unsupported simulator body encoding');
  const references = headers.get('references')?.match(/<[^>]+>/g) ?? [];
  const messageId = headers.get('message-id') ?? '';
  const subject = headers.get('subject') ?? '';
  const threadId = `fixture-${digest(subject.replace(/^(?:re:\s*)+/i, '').toLowerCase()).slice(0, 16)}`;
  return { id, messageId, threadId, from: headers.get('from') ?? '', subject, receivedAt: new Date(headers.get('date') ?? '').toISOString(), body: Buffer.from(text.slice(split + 4).replace(/\s/g, ''), 'base64').toString('utf8'), inReplyTo: headers.get('in-reply-to'), references };
}
export async function createPipelineAdapter(options: { directory: string; clockFile: string; mode: 'fixture' | 'google'; targets?: any; config?: any; envFile?: string; canaries?: string[]; clients?: { gemma: ModelClient; nim: ModelClient; jev?: ModelClient }; weather?: {forecast(days:number):Promise<any>}; search?: {searchMany(queries:string[],recordId?:string|null):Promise<any>} }) {
  if (!options.clockFile) throw new Error('Phase 2 replay adapter needs an explicit local clock file');
  const directory = resolve(options.directory);
  const output = join(directory, 'assistant');
  const state = join(output, 'state');
  const journalDir = join(output, 'journal');
  const workspace = join(journalDir, 'workspace');
  const config = JSON.parse(await readFile(join(project, 'deploy/runtime.example.json'), 'utf8'));
  const defaults = JSON.parse(await readFile(join(project, 'simulator/config.example.json'), 'utf8'));
  config.domains = options.config?.domains ?? defaults.pipeline.domains;
  config.paths = { stateDir: state, bucketDir: journalDir, workspaceDir: workspace, flagFile: join(state, 'simulate-429'), canaryFile: join(state, 'canaries.json'), clockFile: resolve(options.clockFile) };
  config.jev.gatePassed = false;
  validateRuntime(config);
  await mkdir(workspace, { recursive: true });
  await mkdir(state, { recursive: true });
  try { await writeFile(join(workspace, 'USER.md'), await readFile(join(project, 'workspace/USER.md')), { flag: 'wx' }); } catch (error: any) { if (error.code !== 'EEXIST') throw error; }
  const env = options.clients ? {} : await modelEnvironment(options.envFile);
  const clients = options.clients ?? modelClients(env, options.canaries ?? [], row => append(join(output, 'cloud-scans.jsonl'), row));
  const store = jsonl(journalDir);
  let latest: any = null;
  const time = { now: () => { if (!latest) throw new Error('No replay clock'); return new Date(latest); } };
  const telegram = createFileTelegramSink(join(output, 'telegram.jsonl'), { clock: time });
  const weather = options.weather ?? createWeatherClient({stateDir:state,clock:time});
  const search = options.search ?? createSearchClient({config,clock:time,caller:'poll',apiKey:env.TAVILY_API_KEY ?? '',blockedTerms:async()=>['William','Ryan',...[...reduceRecords(await store.readAll(['journal'])).values()].map(record=>record.company)]});
  function setTime(at:string) {if(!Number.isFinite(Date.parse(at)))throw new Error('Invalid replay time');latest=at;}
  async function report(job:typeof briefing,at:string) {setTime(at);await job({config,...await sources(),clients,clock:time,telegram,store,weather});}
  async function sources() {
    if (options.mode === 'google') return createGogSources({ run: patient(gogExecutor({ account: options.targets.account, client: 'pipeline', env: { ...process.env, ...Object.fromEntries(Object.entries(env).filter(([key]) => key.startsWith('GOG_'))) } })), calendarId: options.targets.calendar });
    const sinkDir = join(directory, 'sink');
    const sink = await readJson(join(sinkDir, 'fixture.json'), { mail: {}, calendar: {} });
    const messages = [];
    for (const id of Object.keys(sink.mail)) {
      if (!/^e[a-f0-9]{15}$/.test(id)) throw new Error('Invalid simulator source identity');
      messages.push(decodeFixtureMail(id, await readFile(join(sinkDir, `${id}.eml`), 'utf8')));
    }
    return createFixtureSources(messages, Object.values(sink.calendar).map((e: any) => ({ id: e.id, title: e.summary, description: e.description, start: e.start, end: e.end })));
  }
  return {
    environment: 'local', journalDir,
    async poll(flags: { clock: string; seeding: boolean }) {
      setTime(flags.clock);
      return runPoll({ config, ...await sources(), clients, clock: time, telegram, store, search, seeding: flags.seeding, batchSize: options.config?.batchSize ?? 25 });
    },
    briefing: (at:string)=>report(briefing,at),
    recap: (at:string)=>report(recap,at),
    async health() {
      const summary = (await store.readAll(['journal'])).filter(r => r.type === 'poll_summary').at(-1);
      return summary ? { pending_backlog: summary.pending_backlog, gemma_ok: summary.gemma_ok } : { pending_backlog: 0 };
    },
    async reset() {
      if (options.mode !== 'fixture') throw new Error('Assistant state reset is only supported for the local fixture run');
      for (const dir of [journalDir, state]) for (const name of await readdir(dir)) {
        if (!/^(?:(?:journal|ledger|routing-(?:poll|briefing|recap)|briefing|recap|actions-(?:gw|poll))-\d{4}-\d{2}-\d{2}\.jsonl|poll-lock\.sqlite(?:-wal|-shm)?)$/.test(name)) continue;
        await unlink(join(dir, name));
      }
      for(const name of await readdir(join(state,'report-delivery')).catch(error=>{if(error.code==='ENOENT')return [];throw error;})) {
        if(/^(?:briefing|recap)-\d{4}-\d{2}-\d{2}\.json$/.test(name))await unlink(join(state,'report-delivery',name));
      }
      for (const name of ['telegram.jsonl', 'cloud-scans.jsonl']) try { await unlink(join(output, name)); } catch (error: any) { if (error.code !== 'ENOENT') throw error; }
      latest = null;
    },
  };
}
