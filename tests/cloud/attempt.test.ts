import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canRestart, startBounds, attemptPaths } from '../../deploy/local/attempt.ts';

test('actual operating clock cannot be backdated, started early, or reset on resume', () => {
  const due = Date.parse('2026-11-11T10:00:00Z');
  const ready = { status: 'READY', placement: new Date(due).toISOString(), actual_start: null };
  assert.throws(() => startBounds(ready, due - 1));
  assert.throws(() => startBounds({ ...ready, status: 'SETUP' }, due));
  assert.throws(() => startBounds({ ...ready, placement: 'invalid' }, due));
  const running = startBounds(ready, due + 90000);
  assert.equal(running.actual_start, new Date(due + 90000).toISOString());
  assert.equal(Date.parse(running.planned_end) - Date.parse(running.actual_start), 48 * 3600000);
  assert.throws(() => startBounds(running, due + 180000));
});

test('scheduled restart cannot stop the deployment before admission or after the window', () => {
  const now = Date.parse('2026-11-11T10:00:00Z');
  const running = startBounds({ status: 'READY', placement: new Date(now).toISOString() }, now);
  assert.equal(canRestart(running, now - 1), false);
  assert.equal(canRestart(running, now), true);
  assert.equal(canRestart(running, Date.parse(running.planned_end)), false);
  assert.equal(canRestart({ ...running, status: 'OBSERVATION_COMPLETE' }, now + 1), false);
  assert.equal(canRestart({ status: 'SETUP' }, now), false);
});

test('a new attempt uses distinct manifests, evidence and private state',()=>{
 const old=attemptPaths('v1'),next=attemptPaths('v2');assert.notEqual(old.manifest,next.manifest);assert.notEqual(old.scratch,next.scratch);assert.notEqual(old.directory,next.directory);assert.throws(()=>attemptPaths('../v1'));
});

test('technical readiness cannot bypass missing full-admission checks on a new attempt',()=>{
 const now=Date.parse('2026-11-13T20:00:00Z'),window={status:'READY',placement:new Date(now).toISOString(),admission_verified:false};
 assert.throws(()=>startBounds(window,now),/admission checks/);
 assert.equal(canRestart({...window,status:'RUNNING',actual_start:new Date(now).toISOString(),planned_end:new Date(now+172800000).toISOString()},now),false);
});
