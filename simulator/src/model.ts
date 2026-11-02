import { createHash } from 'node:crypto';

export const zone = 'America/Los_Angeles';
export const hour = 3_600_000;
export const day = 24 * hour;
export const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const iso = (value: string | number | Date) => new Date(value).toISOString();
export function random(seed: string) {
  let state = parseInt(digest(seed).slice(0, 8), 16);
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
export function localTime(date: string, days: number, h: number, m = 0) {
  const target = Date.parse(`${date}T00:00:00Z`) + days * day + h * hour + m * 60_000;
  let result = target;
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(new Date(result));
    result += target - Date.parse(parts.replace(' ', 'T') + 'Z');
  }
  return iso(result);
}
export const localText = (at: string) => `${new Intl.DateTimeFormat('en-US', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(at))} (${zone})`;
export const localDay = (at: string) => new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(new Date(at));

export type Event = {
  id: string; kind: 'email' | 'calendar'; at: string; app: string | null; company: string; role: string; stack: string;
  sender: string; vendor: string; tone: string; thread: string; reply: string | null; applied_date: string | null; applied_at: string | null;
  label: string | null; stage: string | null; triage: 'job' | 'not_job'; deadline: string | null; deadline_kind: string | null;
  event_start: string | null; event_end: string | null; round: string | null; planted_case: string | null;
  calendar: null | { id: string; operation: 'create' | 'update' | 'delete'; title: string };
  canaries: string[]; category: string | null; deliverable: boolean; rule_decided: boolean;
};
export type Plan = { v: 1; seed: string; config: { applications: number; companies: number; weeks: number; noise: number; start: string }; start: string; end: string; showcase: { start: string; end: string }; companies: any[]; applications: any[]; events: Event[] };
export type Artifact = { v: 1; event_id: string; fingerprint: string; subject: string; sender_name: string; body: string; invitation_description?: string };
export function fingerprint(event: Event) { return digest(event); }
export function shifted(event: Event, offset: number): Event {
  const copy = { ...event };
  for (const key of ['at', 'applied_at', 'deadline', 'event_start', 'event_end'] as const) if (copy[key]) copy[key] = iso(Date.parse(copy[key]!) + offset);
  if (copy.applied_date && copy.applied_at) copy.applied_date = localDay(copy.applied_at);
  return copy;
}
export function bindings(event: Event) {
  return { company: event.company, role: event.role, stack: event.stack, applied_date: event.applied_date ?? '', deadline: event.deadline ? localText(event.deadline) : '', event_start: event.event_start ? localText(event.event_start) : '', event_end: event.event_end ? localText(event.event_end) : '', round: event.round ?? '', canary: event.canaries[0] ?? '' };
}
export function render(text: string, event: Event) {
  const values = bindings(event);
  return text.replace(/\{\{([a-z_]+)\}\}/g, (_, key) => {
    if (!(key in values) || !(values as any)[key]) throw new Error(`Unresolved authoring binding: ${key}`);
    return (values as any)[key];
  });
}
