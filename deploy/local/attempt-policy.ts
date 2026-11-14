// Operating authorization is separate from evidence that human grading checks passed.
export function operatingAuthorized(window: any) {
  return window.admission_verified !== false ||
    (window.owner_authorization?.mode === 'single-window-v2' &&
      window.owner_authorization?.human_checks === 'UNVERIFIED' &&
      window.owner_authorization?.evidence === 'authorization.json');
}

export function fixedBounds(window: any) {
  const start = Date.parse(window.actual_start), end = Date.parse(window.planned_end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end - start !== 48 * 3600000)
    throw Error('Invalid immutable 48-hour bounds');
  return { start, end };
}

export function assertRecordedBounds(window: any, baseline: any) {
  fixedBounds(window);
  if (window.actual_start !== baseline.actual_start || window.planned_end !== baseline.planned_end || window.placement !== baseline.placement)
    throw Error('Recorded run bounds or placement changed; preserve the original baseline');
}

export function nimObservation(poll: any, routing: any[]) {
  const failures = routing.filter(row => row.run_id === poll.run_id && row.route === 'nim' && row.outcome !== 'ok');
  const prepOnly = (poll.active_flags ?? []).includes('prep_pending') && failures.length > 0 &&
    failures.every(row => ['prep_queries', 'prep_notes'].includes(row.task) && row.outcome === 'invalid_json');
  return { name: 'last_nim_pipeline_result', result: poll.nim_ok === true ? 'PASS' : 'FAIL', scope: prepOnly ? 'feature' : 'pipeline',
    detail: { observed_in_poll: poll.ts, nim_ok: poll.nim_ok, failures: failures.map(row => ({ task: row.task, outcome: row.outcome, ts: row.ts })), interpretation: prepOnly ? 'Prep output rejected; this alone is not a pipeline outage' : 'Provider outcome; operational checks remain separate' } };
}

export function summarizeHealth(checks: any[]) {
  const pipeline_status = checks.some(row => row.scope !== 'feature' && row.result !== 'PASS') ? 'ATTENTION' : 'HEALTHY';
  const feature_warnings = checks.filter(row => row.scope === 'feature' && row.result !== 'PASS').map(row => row.name);
  return { status: pipeline_status !== 'HEALTHY' ? 'ATTENTION' : feature_warnings.length ? 'DEGRADED' : 'HEALTHY', pipeline_status, feature_warnings };
}
