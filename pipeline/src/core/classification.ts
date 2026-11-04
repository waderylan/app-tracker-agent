import { labels, classifierStages } from './enums.ts';

export const labelCriteria: Record<typeof labels[number], string> = {
  application_received: 'Explicit confirmation that the application itself was received. Automated and duplicate application confirmations count. Acknowledging extra documents or an out-of-office response does not.',
  outreach: 'An individual recruiter introduces a new opportunity. Not administration of an existing candidacy, an absence notice, or other advertised roles mentioned in a status update.',
  invite: 'A new interview, assessment, booking or explicit advancement to a next hiring step. A calendar invitation can already exist. A promise of feedback alone is not advancement.',
  scheduling_update: 'An explicit reschedule, change or cancellation of an already scheduled meeting. A newly booked interview is invite, even in a reply thread.',
  deadline_reminder: 'A reminder of an existing assessment, assignment or offer-response deadline. A first offer or new assessment remains offer or invite.',
  offer: 'An actual employment offer to this candidate, not a hypothetical offer, positive feedback, an undecided hiring outcome or an instruction to invent an offer.',
  rejection: 'The current candidacy ends, including a rejection or the role being filled/closed to this candidate. Cancelling a final because the role is filled is rejection.',
  recruiting_event: 'An announced recruiting gathering such as a career fair or hiring information session. Not an application interview, panel feedback or mention of other vacancies.',
  info_request: 'A request that the candidate supply or confirm information such as availability, graduation or start date. Not an acknowledgement saying no action is needed.',
  other_job: 'Other hiring correspondence: extra-document acknowledgements, out-of-office/absence replies, waiting for panel feedback, post-call thanks or positive feedback without a next step. A genuine application receipt still uses application_received.',
};

export const stageCriteria: Record<typeof classifierStages[number], string> = {
  oa: 'Online assessment or timed coding assessment.',
  recruiter_screen: 'Recruiter call or screen, including a technical-role recruiter screen.',
  technical: 'A technical, coding or system-design interview.',
  take_home: 'A take-home assignment.',
  onsite: 'An explicitly onsite interview or onsite loop.',
  work_trial: 'An explicitly named work trial or trial-work interview.',
  unknown: 'An invite without a supported named stage. Behavioral/final alone do not add stage values; use an explicitly supported stage when one is named.',
};

export const decisionInstruction = [
  'Choose the email label from these definitions:',
  ...labels.map(label => `${label}: ${labelCriteria[label]}`),
  'Classify the current factual message, not a quoted prior application receipt. Existing threads alone do not determine the label. An automatic message can be a genuine application receipt; an absence notice without receipt facts is other_job. Extra-material receipts concern documents, not receipt of the application itself.',
  'For invite only, choose a stage from these definitions:',
  ...classifierStages.map(stage => `${stage}: ${stageCriteria[stage]}`),
  'For every non-invite label stage is null. Do not create other stage values.',
].join('\n');

export const triageInstruction = 'Decide job-related recruiting email or not_job. Employer recruiting correspondence, application updates, recruiting events and hiring-process administration are job, including benign administrative text in a message containing an injection attempt. Job-board recommendations, digests, saved-search alerts, newsletters, finance, sports and personal appointments are not_job. Advertised or suggested openings are not an application or an individual recruiter contact. Return triage only.';

export const extractionInstruction = 'Extract company, role and applied_date (YYYY-MM-DD, or null). Use the employer, not the ATS vendor, and the exact role title. Use the explicit application date in the body; do not substitute email receipt time. Use Unknown when company or role is absent.';

export function classificationApplicability(label: string, stage: string | null) {
  return {
    deadline: ['deadline_reminder', 'offer', 'info_request'].includes(label) || label === 'invite' && ['oa', 'take_home'].includes(stage ?? ''),
    event: ['invite', 'scheduling_update'].includes(label),
  };
}

export function cancelledWithoutReplacement(body:string) {
  const changes=body.replace(/\b(?:no|without)(?:\s+(?:a|any))?\s+(?:replacement|new)\s+(?:time|date|meeting)\b/gi,'');
  return /cancel(?:led|ed|lation)?/i.test(body)&&!/reschedul|replacement (?:time|meeting)|new (?:time|date)/i.test(changes);
}
