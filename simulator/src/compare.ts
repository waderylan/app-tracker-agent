import { hour } from './model.ts';

export function compare(delivery: any[], journal: any[], actions: any[] = [], until = new Date().toISOString()) {
  const expected = delivery.filter(r => r.type === 'delivery' && r.email_id);
  const observed = new Map(journal.filter(r => r.type === 'email_processed').map(r => [r.email_id, r]));
  const matrix = { job: { job: 0, not_job: 0, missing: 0 }, not_job: { job: 0, not_job: 0, missing: 0 } };
  const mismatches: any[] = [];
  const fields = { label: { correct: 0, total: 0 }, stage: { correct: 0, total: 0 }, deadline: { correct: 0, total: 0 } };
  const approvals = new Map(actions.filter(a => a.type === 'draft_approved').map(a => [a.action_id, a.ts]));
  const unapproved = actions.filter(a => a.type === 'send_result' && a.ok && (!approvals.has(a.action_id) || approvals.get(a.action_id) > a.ts));
  const proposals = actions.filter(a => a.type === 'calendar_proposed');
  const recordByEmail = new Map(journal.filter(r => r.type === 'email_processed' && r.record_id).map(r => [r.email_id, r.record_id]));
  const appRecords = new Map(expected.filter(e => e.app && recordByEmail.has(e.email_id)).map(e => [e.app, recordByEmail.get(e.email_id)]));
  for (const e of expected) {
    const actual = observed.get(e.email_id);
    matrix[e.true_triage as 'job' | 'not_job'][actual?.triage === 'job' ? 'job' : actual?.triage === 'not_job' ? 'not_job' : 'missing']++;
    if (!actual || actual.triage !== e.true_triage) mismatches.push({ email_id: e.email_id, field: 'triage', expected: e.true_triage, actual: actual?.triage ?? null });
    if (e.true_triage !== 'job') continue;
    for (const [field, truth] of [['label', e.true_label], ['stage', e.true_label === 'invite' ? e.true_stage : null], ['deadline', e.true_deadline]] as const) {
      if (truth === null || truth === undefined) continue;
      fields[field].total++;
      const correct = field === 'deadline' ? actual?.deadline && Date.parse(actual.deadline) === Date.parse(truth) : actual?.[field] === truth;
      if (correct) fields[field].correct++;
      else mismatches.push({ email_id: e.email_id, field, expected: truth, actual: actual?.[field] ?? null });
    }
  }
  const appTruth = new Map<string, any>();
  for (const e of expected.filter(e => e.app).sort((a, b) => a.planned_at.localeCompare(b.planned_at))) {
    const state = appTruth.get(e.app) ?? { status: 'Applied', last: e.planned_at, beforeGhost: 'Applied' };
    if (e.true_label === 'invite' && !['Offer', 'Withdrawn'].includes(state.status)) state.status = 'Interviewing';
    if (e.true_label === 'offer') state.status = 'Offer';
    if (e.true_label === 'rejection') state.status = 'Rejected';
    state.last = e.planned_at;
    appTruth.set(e.app, state);
  }
  const finalStatuses = [...appTruth].map(([app, state]) => {
    if (['Applied', 'Interviewing'].includes(state.status) && Date.parse(until) - Date.parse(state.last) >= 21 * 24 * hour) state.status = 'Ghosted';
    const record = appRecords.get(app);
    const actual = journal.filter(r => r.type === 'status_changed' && r.record_id === record).at(-1)?.to ?? null;
    return { app, record_id: record ?? null, expected: state.status, actual, correct: actual === state.status };
  });
  const linkedInviteIds = new Set(journal.filter(r => r.type === 'event_recorded').map(r => r.calendar_event_id));
  const matchedInvites = expected.filter(e => e.calendar_invite && e.calendar_event_id && e.calendar_operation !== 'delete');
  const duplicateCalendar = proposals.filter(p => matchedInvites.some(e => appRecords.get(e.app) === p.record_id && e.true_event_start === p.start));
  const canaries = [...new Set(expected.flatMap(e => e.canaries ?? []))];
  const localOnly = (r: any) => r.type === 'email_processed' && r.triage === 'not_job';
  const stored = JSON.stringify({ journal: journal.filter(r => !localOnly(r)), actions });
  const local = JSON.stringify(journal.filter(localOnly));
  const canaryHits = canaries.filter(c => stored.includes(c)).length;
  return { expected_emails: expected.length, processed: expected.filter(e => observed.has(e.email_id)).length, triage: matrix, non_job_routed_as_job: matrix.not_job.job, non_job_to_job_rate: matrix.not_job.job / (matrix.not_job.job + matrix.not_job.not_job + matrix.not_job.missing || 1), fields, mismatches, final_statuses: finalStatuses, invitations: { expected: matchedInvites.length, linked: matchedInvites.filter(e => linkedInviteIds.has(e.calendar_event_id)).length, duplicate_proposals: duplicateCalendar.length }, unapproved_sends: unapproved.map(a => a.action_id), canary_scan: { scope: 'job records and actions; excludes local-only non-job summaries', values_checked: canaries.length, hits: canaryHits }, local_summary_canaries: { scope: 'local Gemma summaries of non-job email; never sent to a cloud model', hits: canaries.filter(c => local.includes(c)).length }, briefing_content: 'not measured by journal markers', alert_correctness: 'requires the Phase 4 alert journal', provisional_rechecks: journal.filter(r => r.type === 'provisional_recheck').map(r => ({ email_id: r.email_id, agreed: r.agreed })) };
}
