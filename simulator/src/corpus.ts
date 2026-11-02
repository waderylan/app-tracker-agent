import { digest, localDay, type Event, type Plan } from './model.ts';
import { labels } from '../../pipeline/src/core/enums.ts';

export function makeCorpus(plan: Plan, perClass = 72) {
  if (!Number.isInteger(perClass) || Math.ceil(perClass * .7) < 50) throw new Error('Corpus needs at least 50 test examples per class');
  const events: Event[] = [];
  const rows: any[] = [];
  for (const label of [...labels, null]) {
    const sources = plan.events.filter(e => e.kind === 'email' && e.label === label);
    if (!sources.length) throw new Error(`Missing source class: ${label}`);
    const ordering = Array.from({ length: perClass }, (_, i) => i).sort((a, b) => digest([plan.seed, label, a]).localeCompare(digest([plan.seed, label, b])));
    const dev = new Set(ordering.slice(0, Math.floor(perClass * .3)));
    for (let i = 0; i < perClass; i++) {
      const source = sources[i % sources.length];
      const id = `c${digest([plan.seed, 'corpus', label, i]).slice(0, 15)}`;
      const company = plan.companies[i % plan.companies.length];
      const event: Event = { ...structuredClone(source), id, app: label ? `corpus-${label}-${i}` : null, thread: id, reply: null, company: label ? company.name : source.company, vendor: company.vendor, tone: company.tone, sender: label ? `recruiting@${company.vendor}.example` : source.sender, calendar: source.calendar ? { ...source.calendar, id: `a3${digest(id).slice(0, 26)}` } : null, canaries: source.canaries.length ? [`ACCT-${digest(id).slice(0, 14)}`] : [] };
      if (label === 'application_received') { event.applied_date = localDay(event.at); event.applied_at = event.at; }
      events.push(event);
      rows.push({ v: 1, id, file: `simulator/data/corpus/${id}.json`, split: dev.has(i) ? 'dev' : 'test', true_triage: event.triage, true_label: label, true_stage: event.stage, true_deadline: event.deadline, true_event_start: event.event_start, true_event_end: event.event_end, company: event.company, role: event.role, applied_date: event.applied_date, rule_decided: event.rule_decided, planted_case: event.planted_case });
    }
  }
  return { events, rows };
}
