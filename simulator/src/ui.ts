import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { emailTrace } from './trace.ts';
import { compare } from './compare.ts';
import { day, iso, render, shifted } from './model.ts';
import { journalEntries, root } from './runtime.ts';
import { readLines } from './storage.ts';

export function createUI(app: any, args: Record<string, any> = {}) {
  const token = randomBytes(24).toString('hex');
  let playing = false, generation = 0;
  let lastError: string | null = null;
  const writable = !args.readonly && (app.mode === 'fixture' || !!args['pipeline-adapter']);
  const deliveries=()=>readLines(app.deliveryFile ?? join(app.directory,'delivery.jsonl'));
  async function snapshot() {
    const state = await app.core.show(25);
    const receipts = (await deliveries()).filter(r => r.type === 'delivery');
    const rows = await journalEntries(app.journalDir ?? args['journal-dir']);
    const actual = new Map(rows.filter(r => r.type === 'email_processed').map(r => [r.email_id, r]));
    const report = compare(receipts, rows, rows, state.cursor);
    const plannedByDay = Array.from({ length: app.plan.config.weeks * 7 }, (_, i) => ({ at: iso(Date.parse(app.plan.start) + app.offset + i * day), count: app.plan.events.filter(e => e.kind === 'email' && Math.floor((Date.parse(e.at) - Date.parse(app.plan.start)) / day) === i).length }));
    return { ...state, readonly:!!args.readonly, observed_at:rows.filter(r=>r.type==='poll_summary').at(-1)?.ts ?? null, playing, writable, assistant_connected: !!app.pipeline, error: lastError, total: app.plan.events.filter(e => e.kind === 'email').length, delivered: receipts.filter(r => r.email_id).length, end: iso(Date.parse(app.plan.end) + app.offset), showcase: { start: iso(Date.parse(app.plan.showcase.start) + app.offset), end: iso(Date.parse(app.plan.showcase.end) + app.offset) }, plannedByDay, report, deliveries: receipts.filter(r => r.email_id).slice(-50).reverse().map(r => ({ id: r.event_id, at: r.planned_at, truth: r.true_label ?? 'not_job', actual: actual.get(r.email_id)?.label ?? actual.get(r.email_id)?.triage ?? null, company: app.plan.events.find(e => e.id === r.event_id)?.company ?? '' })), funnel: { planned: app.plan.applications.reduce((out, a) => { out[a.expected_outcome] = (out[a.expected_outcome] ?? 0) + 1; return out; }, {}), actual: report.final_statuses.reduce((out, a) => { if (a.actual) out[a.actual] = (out[a.actual] ?? 0) + 1; return out; }, {}) } };
  }
  async function tick() {
    const state = await app.core.state();
    const target = iso(Math.min(Date.parse(app.plan.end) + app.offset, Date.parse(state.cursor) + 10 * 60_000));
    if (target === state.cursor) return false;
    const result = args['pipeline-adapter'] ? await app.core.advance(target) : await app.core.step(target);
    return !result.paused;
  }
  async function play(speed: number) {
    if (playing) return;
    if (!writable) throw new Error('Cloud live delivery runs through the live command; accelerated cloud replay is disabled');
    if (!Number.isFinite(speed) || speed < 1 || speed > 100000) throw new Error('Invalid replay speed');
    playing = true; const current = ++generation;
    try {
      while (playing && current === generation) {
        if (!await tick()) { playing = false; break; }
        const delay = Math.max(10, Math.min(600000 / speed, 1000));
        const start = Date.now();
        const duration = 600000 / speed;
        while (playing && current === generation && Date.now() - start < duration) await new Promise(r => setTimeout(r, delay));
      }
    } catch (error: any) { lastError = error.message; playing = false; }
  }
  const server = createServer(async (request, response) => {
    const address = server.address();
    const origin = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'");
    try {
      if (request.headers.host !== origin.slice(7)) { response.writeHead(403).end(); return; }
      const url = new URL(request.url!, origin);
      if (request.method === 'GET' && url.pathname === '/') {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end((await readFile(join(root, 'simulator/ui/index.html'), 'utf8')).replace('__TOKEN__', token)); return;
      }
      if (request.method === 'GET' && url.pathname === '/api/state') { response.setHeader('Content-Type', 'application/json'); response.end(JSON.stringify(await snapshot())); return; }
      if(request.method==='GET'&&url.pathname==='/api/trace') {
        const id=url.searchParams.get('id');if(!app.plan.events.some(e=>e.id===id)){response.writeHead(404).end();return;}
        response.setHeader('Content-Type','application/json');response.end(JSON.stringify(emailTrace(id!,await deliveries(),await journalEntries(app.journalDir ?? args['journal-dir']))));return;
      }
      if (request.method === 'GET' && url.pathname === '/api/email') {
        const e = app.plan.events.find(e => e.id === url.searchParams.get('id') && e.kind === 'email');
        if (!e) { response.writeHead(404).end(); return; }
        const event = shifted(e, app.offset); const a = app.artifacts.get(e.id);
        response.setHeader('Content-Type', 'application/json'); response.end(JSON.stringify({ subject: render(a.subject, event), body: render(a.body, event), label: event.label, id: e.id })); return;
      }
      if(args.readonly&&request.method==='POST'){response.writeHead(403).end();return;}
      if (request.method !== 'POST' || url.pathname !== '/api/control') { response.writeHead(404).end(); return; }
      if (request.headers.origin !== origin || request.headers['x-simulator-token'] !== token || request.headers['content-type'] !== 'application/json') { response.writeHead(403).end(); return; }
      let body = '';
      for await (const chunk of request) { body += chunk; if (body.length > 4096) throw new Error('Request too large'); }
      const command = JSON.parse(body);
      if (command.action === 'pause') { playing = false; generation++; }
      else if (command.action === 'play') {
        if (!writable) throw new Error('Cloud live delivery is controlled by the live command');
        const speed = Number(command.speed);
        if (!Number.isFinite(speed) || speed < 1 || speed > 100000) throw new Error('Invalid replay speed');
        void play(speed);
      }
      else if (command.action === 'step') { if (!writable || playing) throw new Error('Pause local playback before stepping'); await tick(); }
      else if (command.action === 'seek') {
        if (!writable || playing) throw new Error('Pause local playback before seeking');
        let to = command.to;
        if (to === 'first-offer') to = iso(Date.parse(app.plan.events.find(e => e.label === 'offer').at) + app.offset);
        if (to === 'first-onsite') to = iso(Date.parse(app.plan.events.find(e => e.label === 'invite' && e.stage === 'onsite').at) + app.offset);
        if (args['pipeline-adapter']) await app.core.advance(iso(to)); else await app.core.step(iso(to));
      }
      else if (command.action === 'reset') {
        if (!writable || playing || command.confirm !== 'RESET TEST SCENARIO') throw new Error('Pause playback and type the exact reset confirmation');
        await app.core.reset(true);
      } else if (command.action !== 'show') throw new Error('Unknown control');
      response.setHeader('Content-Type', 'application/json'); response.end(JSON.stringify(await snapshot()));
    } catch (error: any) { response.writeHead(400, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ error: error.message })); }
  });
  return { server, token, snapshot, pause() { playing = false; generation++; } };
}
export async function serve(app: any, args: Record<string, any>) {
  const ui = createUI(app, args);
  const port = Number(args.port ?? 4315);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid local port');
  await new Promise<void>((resolve, reject) => { ui.server.once('error', reject); ui.server.listen(port, '127.0.0.1', resolve); });
  const address = ui.server.address() as any;
  console.log(`Simulator: http://127.0.0.1:${address.port} (${app.mode}; ${args.readonly?'read-only saved observations':args['pipeline-adapter'] || args['journal-dir']?'configured assistant adapter or journal':'assistant not connected'})`);
  const stop = () => { ui.pause(); ui.server.close(); };
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
  return ui;
}

export async function serveExport(directory:string,options:Record<string,any>={}) {
 const plan=JSON.parse(await readFile(join(root,'simulator/data/plan.json'),'utf8'));
 const receipts=(await readLines(join(directory,'simulator-delivery.jsonl'))).filter(r=>r.type==='delivery');
 const first=receipts.find(r=>plan.events.some(e=>e.id===r.event_id));
 const offset=first?Date.parse(first.planned_at)-Date.parse(plan.events.find(e=>e.id===first.event_id).at):0;
 const artifacts=new Map();
 for(const e of plan.events.filter(e=>e.kind==='email'))artifacts.set(e.id,JSON.parse(await readFile(join(root,'simulator/data/emails',e.id+'.json'),'utf8')));
 const app={plan,artifacts,offset,directory,mode:'saved export',journalDir:join(directory,'bucket'),deliveryFile:join(directory,'simulator-delivery.jsonl'),core:{async show(){
   const state=JSON.parse(await readFile(join(directory,'simulator-state.json'),'utf8'));
   const rows=await journalEntries(join(directory,'bucket')),latest=rows.filter(r=>r.type==='poll_summary').at(-1);
   return {...state,mode:'saved export',upcoming:[],health:latest?{pending_backlog:latest.pending_backlog,gemma_ok:latest.gemma_ok}:null};
 }}};
 return serve(app,{...options,readonly:true});
}
