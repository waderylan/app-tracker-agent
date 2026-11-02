import { classifierStages, type statuses } from './enums.ts';

export function statusBeforeGhost(history: { from?: string | null; to: string }[]): string | null {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].to === 'Ghosted') return history[i].from ?? history.slice(0, i).reverse().find(row => row.to !== 'Ghosted')?.to ?? null;
  }
  return history.at(-1)?.to ?? null;
}

export function transition(input: { label: string; stage?: string | null; status: string | null; hasTrackedThread: boolean; currentStage?: string | null; history?: any[] }) {
  const { label, hasTrackedThread } = input;
  let status = input.status;
  let stage = input.currentStage ?? null;
  const effects: string[] = [];
  if (status === 'Ghosted') status = statusBeforeGhost(input.history ?? []) ?? 'Applied';
  if (!status) {
    if (label === 'recruiting_event') return { status: null, stage, effects: ['record_event'] };
    if (label === 'other_job') return { status: null, stage, effects };
    if (label === 'outreach' && hasTrackedThread) return { status: null, stage, effects };
    status = 'Applied';
    stage = label === 'application_received' ? 'applied' : label === 'outreach' ? 'sourced' : 'unknown';
    effects.push(label === 'application_received' ? 'create_applied' : label === 'outreach' ? 'create_sourced' : 'create_review');
  }
  if (label === 'invite') {
    const next = classifierStages.includes(input.stage as any) ? input.stage! : 'unknown';
    if (['Applied', 'Interviewing', ...(next === 'oa' ? [] : ['Rejected'])].includes(status)) {
      status = 'Interviewing'; stage = next; effects.push('stage');
      if (['oa', 'take_home'].includes(next)) effects.push('deadline');
      effects.push('match_event');
    }
  } else if (label === 'offer' && ['Applied', 'Interviewing', 'Rejected'].includes(status)) {
    status = 'Offer'; stage = 'offer'; effects.push('stage', 'deadline', 'notice');
  } else if (label === 'rejection' && ['Applied', 'Interviewing', 'Offer'].includes(status)) {
    status = 'Rejected'; effects.push('notice');
  } else if (label === 'scheduling_update' && status === 'Interviewing') effects.push('match_event');
  else if (label === 'deadline_reminder') effects.push('deadline');
  else if (label === 'info_request') effects.push('deadline', 'action_needed');
  return { status, stage, effects };
}
