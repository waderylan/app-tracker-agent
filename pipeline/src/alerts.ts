import { effectiveEmails,type JobRecord } from './core/reducer.ts';
import type { Mail } from './core/linking.ts';
import type { TelegramSink } from './adapters/telegram.ts';
import type { CalendarEvent } from './adapters/sources.ts';
import { calendarConflicts } from './calendar.ts';
import { openDeadlines } from './views.ts';

type Row = Record<string, any>;
type Alert = { key: string; kind: string; record_id: string | null; threshold: number | null; text: string; superseded?: boolean; suppressed?: boolean };
const MEETING_BASELINE = 'meeting_added:baseline';
const localTime = (at: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(at));
const describe = (event: CalendarEvent) => `${event.title || '(no title)'}
${localTime(event.start)} to ${localTime(event.end)}${event.location ? `
Location: ${event.location}` : ''}`;
export function pendingWork(ledger: Row[]) {
  const pending = new Map<string, { state: string; reason: string | null; since: string }>();
  for (const row of ledger) {
    if (row.state === 'done') pending.delete(row.email_id);
    else pending.set(row.email_id, { state: row.state, reason: row.reason, since: pending.get(row.email_id)?.since ?? row.ts });
  }
  return pending;
}
export function backlogOld(ledger: Row[], now: Date, hours: number) {
  return [...pendingWork(ledger).values()].some(row => now.getTime() - Date.parse(row.since) >= hours * 3600000);
}
export function alertCandidates(options: { journal: Row[]; records: Map<string, JobRecord>; now: Date; thresholds: any; fallbackAccuracy?: number; events?: CalendarEvent[] }): Alert[] {
  const { journal, records, now, thresholds } = options, result: Alert[] = [], interviews = new Set<string>();
  const sent = new Set(journal.filter(row => row.type === 'alert_sent').map(row => row.key));
  const latestInvites=new Map(effectiveEmails(journal).filter(row=>row.triage==='job'&&!row.duplicate_of&&['invite','scheduling_update'].includes(row.label)).map(row=>[row.record_id,row]));
  for (const record of records.values()) {
    for (const [kind, deadline] of openDeadlines(record)) {
      if (!['oa_expiry', 'take_home_due', 'offer_decision'].includes(kind)) continue;
      const hours = (Date.parse(deadline.at) - now.getTime()) / 3600000;
      const crossed = [...new Set<number>(thresholds.deadlineHours)].filter(h => hours > 0 && hours <= h).sort((a, b) => a - b);
      for (const threshold of crossed) result.push({ key: `deadline:${record.id}:${kind}:${deadline.at}:${threshold}`, kind: 'deadline', record_id: record.id, threshold, superseded: threshold !== crossed[0], text: `${record.company}, ${record.role}: ${kind} at ${deadline.at} (${hours.toFixed(1)} hours left).` });
    }
    const latest=latestInvites.get(record.id),cancelled=latest&&journal.some(row=>row.type==='alert_sent'&&row.kind==='calendar_cancel'&&row.record_id===record.id&&row.key.endsWith(':'+latest.email_id));
    for (const event of record.status==='Interviewing'&&!cancelled?record.events:[]) {
      const minutes = (Date.parse(event.event_start) - now.getTime()) / 60000;
      if (minutes <= 0 || minutes > thresholds.interviewMinutes) continue;
      interviews.add(event.calendar_event_id);
      result.push({ key: `interview:${record.id}:${event.calendar_event_id}:${event.event_start}:${thresholds.interviewMinutes}`, kind: 'interview', record_id: record.id, threshold: thresholds.interviewMinutes, text: `${record.company}, ${record.role}: ${record.stage} at ${event.event_start}.\n${record.prep?.notes ?? 'Interview prep is not cached.'}` });
    }
  }
  for (const row of effectiveEmails(journal)) {
    if (row.triage !== 'job' || row.duplicate_of || !records.has(row.record_id)) continue;
    const record = records.get(row.record_id)!;
    if (!['rejection', 'offer', 'info_request'].includes(row.label)) continue;
    if (row.provisional && options.fallbackAccuracy !== undefined && options.fallbackAccuracy < 0.8) continue;
    const kind = row.label === 'info_request' ? 'action_needed' : row.label;
    result.push({ key: `${kind}:${record.id}:${row.email_id}:0`, kind, record_id: record.id, threshold: null, text: `${row.provisional ? 'Provisional ' : ''}${row.label}: ${record.company}, ${record.role}, stage ${record.stage}.${row.deadline ? ` Respond by ${row.deadline}.` : ''}${kind === 'action_needed' ? '\nReview the information request.' : ''}` });
  }
  if (options.events) {
    const baseline = !journal.some(row => row.type === 'alert_sent' && row.key === MEETING_BASELINE);
    if (baseline) result.push({ key: MEETING_BASELINE, kind: 'meeting_added', record_id: null, threshold: null, text: '', suppressed: true });
    const meetings = options.events.filter(event => !event.allDay && Date.parse(event.start) > now.getTime());
    for (const event of meetings) {
      const conflicts = calendarConflicts(event.start, event.end, meetings.filter(other => other.id !== event.id)).map(other => other.title || '(no title)');
      result.push({ key: `meeting_added:${event.id}`, kind: 'meeting_added', record_id: null, threshold: null, suppressed: baseline, text: `New meeting on your calendar:
${describe(event)}${conflicts.length ? `
Conflicts with: ${conflicts.join(', ')}` : ''}` });
      const minutes = (Date.parse(event.start) - now.getTime()) / 60000;
      if (minutes <= thresholds.interviewMinutes && !interviews.has(event.id)) result.push({ key: `meeting:${event.id}:${event.start}:${thresholds.interviewMinutes}`, kind: 'meeting', record_id: null, threshold: thresholds.interviewMinutes, text: `Meeting in ${Math.ceil(minutes)} minutes:
${describe(event)}
Ask me for related emails or job records before it starts.` });
    }
  }
  const summaries = [...new Map(journal.filter(row => row.type === 'poll_summary').map(row => [row.run_id, row])).values()];
  for (const [condition, minimum, text] of [
    ['gemma_unreachable', thresholds.healthFailures, 'Gemma is unavailable. Work that needs it stays local until it recovers.'],
    ['poll_failed', thresholds.healthFailures, 'The email pipeline has failed repeatedly.'],
    ['backlog_old', 1, `Pending email work is at least ${thresholds.backlogHours} hours old.`],
  ] as const) {
    const streak: Row[] = [];
    for (const row of [...summaries].reverse()) { if (!row.active_flags.includes(condition)) break; streak.push(row); }
    if (streak.length >= minimum) result.push({ key: `health:${condition}:${streak.at(-1)!.run_id}:0`, kind: 'health', record_id: null, threshold: minimum, text });
  }
  return result.filter(alert => !sent.has(alert.key));
}
export async function deliverAlerts(options: { journal: Row[]; records: Map<string, JobRecord>; now: Date; thresholds: any; fallbackAccuracy?: number; events?: CalendarEvent[]; telegram: TelegramSink; seeding: boolean; append: (row: Row) => Promise<void>; runId: string; getMail?: (id: string) => Promise<Mail | null> }) {
  for (const alert of alertCandidates(options)) {
    let text = alert.text;
    if (!options.seeding && !alert.superseded && alert.kind === 'action_needed' && options.getMail) {
      const id = alert.key.split(':')[2];
      const mail = await options.getMail(id).catch(() => null);
      const request = mail?.body.split(/\r?\n/).find(line => /\b(?:please|provide|confirm|complete|respond|send)\b/i.test(line));
      if (request) text = text.replace('Review the information request.', request.replace(/\s+/g, ' ').trim().slice(0, 240));
    }
    const suppressed = options.seeding || (alert.suppressed ?? false), superseded = alert.superseded ?? false;
    const id = suppressed || superseded ? null : await options.telegram.send(text.slice(0, 4000), alert.key);
    const row = { v: 1, ts: options.now.toISOString(), run_id: options.runId, type: 'alert_sent', key: alert.key, kind: alert.kind, record_id: alert.record_id, threshold: alert.threshold, suppressed, superseded, telegram_message_id: id };
    await options.append(row);
  }
}
