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
