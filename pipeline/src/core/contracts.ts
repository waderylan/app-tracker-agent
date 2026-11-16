import { Type } from 'typebox';
import { Check } from 'typebox/value';
import { labels, statuses, stages, classifierStages, origins, ledgerStates, routes, routingTasks, routingProperties } from './enums.ts';

const choice = (values: readonly string[]) => Type.Union(values.map(v => Type.Literal(v)));
const text = Type.String();
const bool = Type.Boolean();
const count = Type.Integer({ minimum: 0 });
const timestamp = Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{3})?Z$' });
const day = Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$' });
const eid = Type.String({ pattern: '^[a-f0-9]{16}$' });
const rid = Type.String({ pattern: '^r[0-9a-hjkmnp-tv-z]{6}$' });
const aid = Type.String({ pattern: '^[gpk][0-9a-hjkmnp-tv-z]{5}$' });
const nullable = (schema: any) => Type.Union([schema, Type.Null()]);
const opt = (schema: any) => Type.Optional(schema);
const list = (schema = text) => Type.Array(schema);
const object = (fields: Record<string, any>) => Type.Object(fields, { additionalProperties: false });
const envelope = { v: Type.Literal(1), ts: timestamp, run_id: opt(text), seeded: opt(bool) };
const entry = (type: string, fields: Record<string, any>) => object({ ...envelope, type: Type.Literal(type), ...fields });
const counts = object(Object.fromEntries(labels.map(label => [label, count])));
const status = choice(statuses);
const label = choice(labels);
const deadlineKind = choice(['oa_expiry', 'take_home_due', 'offer_decision', 'respond_by']);
const nonJob = entry('email_processed', { email_id: eid, triage: Type.Literal('not_job'), triage_route: Type.Literal('gemma'), summary: Type.String({ maxLength: 500, pattern: '^[^\\r\\n]*$' }) });
const job = entry('email_processed', { email_id: eid, triage: Type.Literal('job'), triage_route: choice(['rule', 'gemma']), label, stage: nullable(choice(classifierStages)), deadline: nullable(timestamp), deadline_kind: nullable(deadlineKind), event_start: nullable(timestamp), event_end: nullable(timestamp), record_id: nullable(rid), provisional: bool, duplicate_of: nullable(eid) });

export const journalSchemas = {
  email_processed: Type.Union([job, nonJob]),
  record_created: entry('record_created', { record_id: rid, origin: choice(origins), company: text, role: text, applied_date: nullable(day), email_id: eid, needs_review: bool }),
  status_changed: entry('status_changed', { record_id: rid, from: nullable(status), to: status, reason: choice(['label', 'ghost_timer', 'correction']), email_id: nullable(eid) }),
  stage_changed: entry('stage_changed', { record_id: rid, stage: choice(stages), email_id: eid }),
  deadline_set: entry('deadline_set', { record_id: rid, kind: deadlineKind, at: timestamp, email_id: eid }),
  event_recorded: entry('event_recorded', { record_id: rid, event_start: timestamp, event_end: timestamp, source: choice(['calendar', 'proposal']), calendar_event_id: text }),
  alert_sent: entry('alert_sent', { key: text, kind: text, record_id: nullable(rid), threshold: nullable(Type.Number()), suppressed: bool, superseded: bool, telegram_message_id: nullable(text) }),
  prep_cached: entry('prep_cached', { record_id: rid, queries: list(), notes: text, generated_at: timestamp }),
  provisional_recheck: entry('provisional_recheck', { record_id: rid, email_id: eid, provisional_label: label, rechecked_label: label, agreed: bool }),
  kb_written: entry('kb_written', { kb_id: aid, key: text, value: Type.Union([text, list()]) }),
  kb_removed: entry('kb_removed', { kb_id: aid, key: text, value: Type.Union([text, list()]) }),
  action_folded: entry('action_folded', { action_id: aid, action_type: text }),
  mail_seen: entry('mail_seen', { email_id: eid, gmail_id: text, message_id: text, thread_id: text, sender: text, subject: text, received_at: timestamp, review: list(), seeded: Type.Optional(Type.Boolean()), body_hash: Type.Optional(Type.String({pattern:'^[0-9a-f]{64}$'})) }),
  poll_summary: entry('poll_summary', { counts, pending_backlog: count, gemma_ok: bool, jev_ok: bool, nim_ok: bool, active_flags: list(), skipped_runs: count }),
};
export const actionSchemas = {
  draft_created: entry('draft_created', { action_id: aid, source_email_id: eid, to: text, subject: text, draft_text: text, hash: Type.String({ pattern: '^[a-f0-9]{64}$' }), expires_at: timestamp, gmail_draft_id: Type.Optional(nullable(text)) }),
  calendar_proposed: entry('calendar_proposed', { action_id: aid, record_id: rid, title: text, start: timestamp, end: timestamp, conflicts: list(), expires_at: timestamp }),
  send_result: entry('send_result', { action_id: aid, gmail_message_id: nullable(text), ok: bool }),
  calendar_created: entry('calendar_created', { action_id: aid, calendar_event_id: text }),
  kb_proposed: entry('kb_proposed', { action_id: aid, kb_id: aid, key: text, value: Type.Union([text, list()]) }),
  kb_forgotten: entry('kb_forgotten', { action_id: aid, kb_id: aid }),
  status_corrected: entry('status_corrected', { action_id: aid, record_id: rid, to: status }),
  ...Object.fromEntries(['draft_approved', 'draft_rejected', 'draft_expired', 'draft_superseded', 'calendar_approved', 'calendar_rejected'].map(type => [type, entry(type, { action_id: aid })])),
};
const routing = entry('routing', { email_id: nullable(eid), task: choice(routingTasks), route: choice(routes), model: nullable(text), property: choice(routingProperties), signals: list(), fallback_from: nullable(choice(routes)), outcome: choice(['ok', 'invalid_json', '429', 'timeout', 'queued']), provisional: bool, simulated: bool, confidence: nullable(Type.Number({ minimum: 0, maximum: 1 })), escalated: bool, latency_ms: Type.Number({ minimum: 0 }), tokens_in: nullable(count), tokens_out: nullable(count) });
const search = entry('search', { caller: choice(['poll', 'plugin']), record_id: nullable(rid), query: text, depth: Type.Literal('basic'), result_count: count, credits: Type.Number({ minimum: 0 }), latency_ms: Type.Number({ minimum: 0 }), outcome: choice(['ok', 'error', 'blocked', 'rate_limited', 'capped']) });
const scan = entry('payload_scan', { provider: choice(['nim', 'jev']), email_id: nullable(eid), hit: bool });
const sent = (type: string) => entry(type, { date: day, telegram_message_ids: list() });
const ledger = entry('ledger', { email_id: eid, state: choice(ledgerStates), reason: nullable(text), run_id: text });
export const schemas: Record<string, any> = {
  ...journalSchemas, ...actionSchemas, ledger, routing, search,
  journal: Type.Union(Object.values(journalSchemas)),
  'actions-gw': Type.Union(Object.values(actionSchemas)),
  'actions-poll': Type.Union([actionSchemas.draft_created, actionSchemas.calendar_proposed]),
  'routing-poll': routing, 'routing-briefing': routing, 'routing-recap': routing,
  'search-gw': search, 'search-poll': search, scan, briefing: sent('briefing_sent'), recap: sent('recap_sent'),
};

const forbidden = new Set(['raw', 'html', 'email_body', 'content']);
function safeFields(value: unknown): boolean {
  if (Array.isArray(value)) return value.every(safeFields);
  if (value && typeof value === 'object') return Object.entries(value).every(([key, child]) => !forbidden.has(key) && safeFields(child));
  return true;
}
export function validate(kind: string, value: unknown): void {
  const schema = schemas[kind];
  if (!schema || !safeFields(value) || !Check(schema, value)) throw new Error(`Invalid ${kind} contract`);
  const data = value as Record<string, any>;
  if (!Number.isFinite(Date.parse(data.ts))) throw new Error('Invalid timestamp');
  if (kind === 'actions-poll' && !/^p/.test(data.action_id)) throw new Error('Poll action requires p prefix');
  if (kind === 'actions-gw' && ['draft_created', 'calendar_proposed'].includes(data.type) && !/^g/.test(data.action_id)) throw new Error('Gateway-created action requires g prefix');
  if (data.type === 'kb_proposed' && (!/^k/.test(data.kb_id) || !/^k/.test(data.action_id))) throw new Error('Knowledge proposal requires k prefix');
}
