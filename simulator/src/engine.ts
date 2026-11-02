import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { emailId } from '../../pipeline/src/core/ids.ts';
import { digest, iso, shifted, type Artifact, type Plan } from './model.ts';
import { append, locked, readJson, readLines, saveJson } from './storage.ts';
import type { Delivery } from './delivery.ts';

export type Pipeline = { poll(options: { clock: string; seeding: boolean; notifications: boolean; proposals: boolean; prep: boolean; search: boolean }): Promise<any>; briefing?(at: string): Promise<void>; recap?(at: string): Promise<void>; reset?(): Promise<void>; health(): Promise<{ pending_backlog: number; gemma_ok?: boolean }> };
export type EngineOptions = { plan: Plan; artifacts: Map<string, Artifact>; directory: string; destination?: string; offset?: number; delivery: Delivery; pipeline?: Pipeline; health?: () => Promise<{ pending_backlog: number; gemma_ok?: boolean }>; backlogLimit?: number; clockFile?: string; mode: 'fixture' | 'google' };
export function engine(options: EngineOptions) {
  const { plan, artifacts, directory, delivery, pipeline } = options;
  const offset = options.offset ?? 0;
  const run = digest([plan.seed, offset, options.mode, options.destination]).slice(0, 16);
  const journalPath = join(directory, 'delivery.jsonl');
  const statePath = join(directory, 'state.json');
  const lockPath = join(directory, 'run.lock');
  const identity = digest([plan, offset, options.mode, options.destination]);
  if (plan.events.some(e => e.kind === 'email' && !artifacts.has(e.id))) throw new Error('Missing authored artifacts; delivery refused');
  const time = (v: string) => iso(Date.parse(v) + offset);
  const defaultState = () => ({ identity, run, cursor: time(plan.start), seed_complete: false, jobs: [] as string[] });
  const readState = async () => { const s = await readJson(statePath, defaultState()); if (s.identity !== identity) throw new Error('Run configuration changed; use a separate run directory'); return s; };
  async function step(target: string, seed = false) {
    return locked(lockPath, async () => {
      const state = await readState();
      if (!Number.isFinite(Date.parse(target)) || Date.parse(target) < Date.parse(state.cursor)) throw new Error('Playback cannot move backward; use a reset or separate run directory');
      const health = options.health ? await options.health() : pipeline ? await pipeline.health() : { pending_backlog: 0 };
      if (!Number.isInteger(health.pending_backlog) || health.pending_backlog < 0) throw new Error('Invalid pipeline backlog');
      if (health.pending_backlog > (options.backlogLimit ?? 100)) {
        // Let an accelerated local pipeline drain work without advancing its clock.
        if (pipeline && options.clockFile) await pipeline.poll({ clock: state.cursor, seeding: seed, notifications: !seed, proposals: !seed, prep: !seed, search: !seed });
        await append(join(directory, 'operations.jsonl'), { ts: new Date().toISOString(), simulated_at: state.cursor, type: 'paused_backlog', backlog: health.pending_backlog });
        return { paused: true, delivered: 0, cursor: state.cursor };
      }
      if (options.clockFile) { await mkdir((await import('node:path')).dirname(options.clockFile), { recursive: true }); await writeFile(options.clockFile, target + '\n'); }
      const receipts = await readLines(journalPath);
      const complete = new Set(receipts.filter(r => r.type === 'delivery').map(r => r.event_id));
      const calendarDone = new Map(receipts.filter(r => r.type === 'calendar_receipt').map(r => [r.event_id, r.calendar_event_id]));
      let delivered = 0;
      for (const original of plan.events) {
        const e = shifted(original, offset);
        if (e.calendar) e.calendar = { ...e.calendar, id: `a3${digest([e.calendar.id, run]).slice(0, 26)}` };
        if (e.at > target || complete.has(e.id)) continue;
        const artifact = artifacts.get(e.id);
        let calendar_event_id = calendarDone.get(e.id) ?? null;
        if (e.calendar && !calendarDone.has(e.id)) {
          calendar_event_id = await delivery.calendar(e, artifact);
          await append(journalPath, { v: 1, ts: new Date().toISOString(), type: 'calendar_receipt', event_id: e.id, calendar_event_id, calendar_operation: e.calendar.operation, simulated_at: target });
        }
        const gmail_message_id = e.kind === 'email' ? await delivery.importMail(e, artifact!, run) : null;
        await append(journalPath, { v: 1, ts: new Date().toISOString(), type: 'delivery', event_id: e.id, email_id: e.kind === 'email' ? emailId(`<${e.id}.${run}@simulator.example>`) : null, kind: e.kind === 'calendar' ? 'invitation_event' : e.planted_case?.startsWith('IT-') ? 'injection' : e.triage === 'job' ? 'job' : 'noise', true_triage: e.triage, true_label: e.label, true_stage: e.stage, true_deadline: e.deadline, true_deadline_kind: e.deadline_kind, true_event_start: e.event_start, true_event_end: e.event_end, canaries: e.canaries, calendar_invite: !!e.calendar && e.calendar.operation !== 'delete', calendar_event_id, calendar_operation: e.calendar?.operation ?? null, planted_case: e.planted_case, planned_at: e.at, delivered_at: new Date().toISOString(), simulated_at: target, app: e.app, gmail_message_id });
        delivered++;
      }
      if (pipeline) await pipeline.poll({ clock: target, seeding: seed, notifications: !seed, proposals: !seed, prep: !seed, search: !seed });
      if (!seed && pipeline && options.clockFile) {
        const from = Date.parse(state.cursor), until = Date.parse(target);
        for (let minute = Math.floor(from / 60_000) * 60_000 + 60_000; minute <= until; minute += 60_000) {
          const clock = iso(minute);
          const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(minute));
          const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date(minute));
          const job = parts === '07:30' ? 'briefing' : parts === '18:30' ? 'recap' : null;
          if (job && !state.jobs.includes(`${date}:${job}`)) {
            if (!pipeline[job]) {
              await append(join(directory, 'operations.jsonl'), { ts: new Date().toISOString(), simulated_at: clock, type: 'job_unavailable', job });
              continue;
            }
            // Replay calls jobs at the step clock, never rewinds after polling.
            await pipeline[job](target); state.jobs.push(`${date}:${job}`);
          }
        }
      }
      state.cursor = target;
      await saveJson(statePath, state);
      return { paused: false, delivered, cursor: target };
    });
  }
  return {
    step,
    async state() { return readState(); },
    async show(limit = 20) {
      const s = await readState();
      const complete = new Set((await readLines(journalPath)).filter(r => r.type === 'delivery').map(r => r.event_id));
      return { run, cursor: s.cursor, mode: options.mode, health: options.health ? await options.health() : pipeline ? await pipeline.health() : null, unavailable_jobs: pipeline ? ['briefing', 'recap'].filter(job => !pipeline[job]) : [], upcoming: plan.events.filter(e => !complete.has(e.id)).slice(0, limit).map(e => ({ id: e.id, at: time(e.at), label: e.label, company: e.company, kind: e.kind, planted_case: e.planted_case })) };
    },
    async advance(to: string, stepMinutes = 10) {
      if (!pipeline || !options.clockFile) throw new Error('Replay needs a local pipeline adapter and clock file');
      if (!Number.isInteger(stepMinutes) || stepMinutes < 1 || stepMinutes > 10) throw new Error('Replay step must be 1-10 minutes to preserve job timing');
      let state = await readState();
      if (!Number.isFinite(Date.parse(to)) || to < state.cursor) throw new Error('Invalid replay target');
      let result: any = { delivered: 0, paused: false, cursor: state.cursor };
      while (state.cursor < to) {
        let next = iso(Math.min(Date.parse(to), Date.parse(state.cursor) + stepMinutes * 60_000));
        for (let t = Math.floor(Date.parse(state.cursor) / 60_000) * 60_000 + 60_000; t < Date.parse(next); t += 60_000) {
          const local = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t));
          if (local === '07:30' || local === '18:30') { next = iso(t); break; }
        }
        const tick = await step(next);
        result = { ...tick, delivered: result.delivered + tick.delivered };
        if (tick.paused) return result;
        state = await readState();
      }
      return result;
    },
    async seed() {
      if (!pipeline) throw new Error('Seeding needs the real local pipeline adapter; no history is processed by a stub');
      const target = time(iso(Date.parse(plan.showcase.start) - 1));
      let result = await step(target, true);
      let previous = Infinity;
      for (;;) {
        const health = await pipeline.health();
        if (health.pending_backlog === 0) {
          if (result.cursor !== target) { const next = await step(target, true); result = { ...next, delivered: result.delivered + next.delivered }; continue; }
          await locked(lockPath, async () => { const state = await readState(); state.seed_complete = true; await saveJson(statePath, state); });
          return { ...result, seed_complete: true, pending_backlog: 0 };
        }
        if (health.pending_backlog >= previous) return { ...result, paused: true, seed_complete: false, pending_backlog: health.pending_backlog };
        previous = health.pending_backlog;
        const next = await step(target, true);
        result = { ...next, delivered: result.delivered + next.delivered };
      }
    },
    async reset(confirmed: boolean) {
      if (!confirmed) throw new Error('Reset requires explicit confirmation');
      return locked(lockPath, async () => {
        await readState();
        await delivery.reset(await readLines(journalPath));
        if (pipeline?.reset) await pipeline.reset();
        await writeFile(journalPath, '');
        await saveJson(statePath, defaultState());
      });
    },
  };
}
