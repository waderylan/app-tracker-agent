import test from 'node:test';
import assert from 'node:assert/strict';
import { makePlan,validateChronology } from '../../simulator/src/plan.ts';
import { localTime, localDay, shifted, hour } from '../../simulator/src/model.ts';

test('seeded story preserves coverage, five offers, independent rounds and overlapping traffic', () => {
  const a = makePlan();
  assert.deepEqual(a, makePlan());
  assert.notDeepEqual(a.events, makePlan({ seed: 'other' }).events);
  assert.equal(a.applications.filter(a => a.origin === 'applied').length, 100);
  assert.equal(a.applications.filter(a => a.origin === 'sourced').length, 8);
  assert.equal(a.companies.length, 60);
  assert.equal(new Set(a.events.map(e => e.id)).size, a.events.length);
  assert.equal(a.events.filter(e => e.label === 'offer').length, 5);
  assert.equal(Date.parse(a.showcase.end) - Date.parse(a.showcase.start), 48 * hour);
  assert.equal(a.events.filter(e => e.planted_case === 'final_cancelled_role_filled').length, 1);
  assert.equal(a.events.filter(e => e.app === 'a0002' && e.label === 'invite').length, 8);
  assert.equal(a.events.filter(e => e.app === 'a0007' && e.label === 'invite').length, 8);
  assert.equal(a.events.filter(e => e.label === 'invite' && e.stage === 'oa').length, 6);
  assert.ok(a.events.filter(e => e.deadline).length >= 40);
  const show = a.events.filter(e => e.at >= a.showcase.start && e.at < a.showcase.end);
  for (const label of ['offer', 'rejection', 'info_request', 'invite', 'deadline_reminder']) assert.ok(show.some(e => e.label === label), label);
  assert.equal(show.filter(e => e.planted_case?.startsWith('IT-')).length, 3);
  assert.ok(show.some(e => e.calendar?.operation === 'create' && e.event_start! >= a.showcase.start && e.event_start! < a.showcase.end));
  const applied = a.applications.map(a => new Date(a.applied_at).getUTCHours());
  assert.ok(new Set(applied).size >= 20);
  const positives = a.events.filter(e => ['invite', 'offer', 'outreach'].includes(e.label!));
  const daytime = positives.filter(e => { const h = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(new Date(e.at)); return h >= 6 && h <= 17; });
  assert.ok(daytime.length / positives.length > .85);
  for (const e of a.events) {
    if (e.reply) assert.ok(a.events.some(p => p.id === e.reply && p.thread === e.thread && p.at <= e.at));
    if (e.app) assert.ok(e.at >= a.applications.find(p => p.id === e.app).applied_at, e.id);
  }
});

test('calendar conversion respects daylight saving and stable IDs survive extra noise', () => {
  assert.equal(localTime('2026-11-01', 1, 6), '2026-11-02T14:00:00.000Z');
  const a = makePlan(), b = makePlan({ noise: .6 });
  assert.deepEqual(a.events.filter(e => e.app).map(e => e.id).sort(), b.events.filter(e => e.app).map(e => e.id).sort());
  assert.throws(() => makePlan({ applications: 3 }));
  const late = a.events.find(e => e.applied_at && new Date(e.applied_at).getUTCHours() === 6 && e.applied_date)!;
  const moved = shifted(late, 10 * hour);
  assert.equal(moved.applied_date, localDay(moved.applied_at!));
});

test('showcase reminder and invitation precede Morrowfen offer and retain take-home stage',()=>{
 const plan=makePlan();validateChronology(plan);
 const events=plan.events.filter(e=>e.app==='a0001').sort((a,b)=>a.at.localeCompare(b.at));
 const reminder=events.findIndex(e=>e.label==='deadline_reminder');
 assert.equal(events.slice(0,reminder).filter(e=>e.label==='invite').at(-1)?.stage,'take_home');
 const broken=structuredClone(plan);broken.events.find(e=>e.app==='a0001'&&e.label==='offer')!.at=plan.start;
 assert.throws(()=>validateChronology(broken),/Contradictory post-offer/);
});
