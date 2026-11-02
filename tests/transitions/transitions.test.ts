import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labels, statuses, classifierStages } from '../../pipeline/src/core/enums.ts';
import { transition, statusBeforeGhost } from '../../pipeline/src/core/transitions.ts';

test('every label/stage/status pair obeys the locked transition table', () => {
  for (const label of labels) for (const stage of classifierStages) for (const status of [null, ...statuses]) {
    const out = transition({ label, stage, status, hasTrackedThread: false, currentStage: 'technical', history: [{ from: 'Interviewing', to: 'Ghosted' }] });
    let base = status === 'Ghosted' ? 'Interviewing' : status;
    if (!base) base = ['other_job','recruiting_event'].includes(label) ? null : 'Applied';
    let expected = base;
    if (label === 'invite' && (base === 'Applied' || base === 'Interviewing' || (base === 'Rejected' && stage !== 'oa'))) expected = 'Interviewing';
    if (label === 'offer' && ['Applied','Interviewing','Rejected'].includes(base!)) expected = 'Offer';
    if (label === 'rejection' && ['Applied','Interviewing','Offer'].includes(base!)) expected = 'Rejected';
    assert.equal(out.status, expected, `${label}/${stage}/${status}`);
    if (status !== 'Withdrawn') assert.notEqual(out.status, 'Withdrawn');
  }
  assert.equal(transition({ label:'outreach', status:null, hasTrackedThread:false }).stage, 'sourced');
  assert.equal(transition({ label:'application_received', status:null, hasTrackedThread:false }).stage, 'applied');
  assert.deepEqual(transition({ label:'other_job', status:null, hasTrackedThread:false }).effects, []);
});
test('Ghosted resumes the status before the timer, including repeated cycles', () => {
  const history = [{ from:null, to:'Applied' }, { from:'Applied',to:'Ghosted' }, { from:'Ghosted',to:'Interviewing' }, { from:'Interviewing',to:'Ghosted' }];
  assert.equal(statusBeforeGhost(history), 'Interviewing');
  assert.equal(transition({ label:'other_job',status:'Ghosted',hasTrackedThread:true,history }).status, 'Interviewing');
});
