import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plannedRestart, MAX_RECOVERY_MS } from '../../deploy/local/planned-restart.ts';

function rig() {
  let now = Date.parse('2026-11-10T12:00:00Z'), starts = 0, isStopped = false;
  const records: any[] = [];
  const old = { timestamp: new Date(now - 60000).toISOString(), jsonPayload: { boot_id: 'old', restored: true } };
  const io = {
    now: () => now, sleep: async (ms: number) => { now += ms; },
    state: async () => ({ terminalCondition: { reason: isStopped ? 'INSTANCE_STOPPED' : 'RUNNING' } }),
    stop() { isStopped = true; }, start: async () => { starts++; isStopped = false; return 200; },
    events: (filter: string) => filter === 'jsonPayload.event="state_restored"' ? [old] : filter.includes('"healthy"') ? [{ timestamp: new Date(now).toISOString(), jsonPayload: { boot_id: 'new' } }] : [{ timestamp: new Date(now).toISOString(), jsonPayload: { boot_id: 'new', restored: true } }],
    inspect: async (boot: string, since: string) => ({ outcome: 'ok', boot_id: boot, shutdown_completed_at: since, snapshot_path: 'snapshots/verified' }),
    ready: async () => true, record: (r: any) => records.push(r),
  };
  return { io, records, starts: () => starts };
}

test('verified restart requires restored boot and public readiness', async () => {
  const f = rig(), r = await plannedRestart('test', undefined, f.io);
  assert.equal(r.result, 'PASS'); assert.equal(r.new_boot_id, 'new'); assert.equal(f.starts(), 1); assert.equal(f.records.length, 1);
});
test('failed snapshot verification records FAIL and never requests start', async () => {
  const f = rig(); f.io.inspect = async () => { throw Error('stale or corrupt'); };
  await assert.rejects(plannedRestart('test', undefined, f.io), /snapshot_verification/);
  assert.equal(f.starts(), 0); assert.equal(f.records[0].result, 'FAIL');
});
test('maintenance failure cannot report a successful restart', async () => {
  const f = rig();
  await assert.rejects(plannedRestart('test', () => { throw Error('upload'); }, f.io), /maintenance/);
  assert.equal(f.starts(), 0); assert.equal(f.records[0].failure_stage, 'maintenance');
});
test('acknowledged but stopped start is retried promptly', async () => {
  const f = rig(); let attempts = 0;
  f.io.start = async () => { attempts++; return 200; };
  f.io.state = async () => ({ terminalCondition: { reason: 'INSTANCE_STOPPED' } });
  const events = f.io.events;
  f.io.events = filter => filter.includes('timestamp') && attempts < 2 ? [] : events(filter);
  const r = await plannedRestart('test', undefined, f.io);
  assert.equal(attempts, 2); assert.ok(r.total_elapsed_ms < 60000);
});
test('unavailable readiness cannot pass and total recovery is bounded', async () => {
  const f = rig(); f.io.ready = async () => false;
  await assert.rejects(plannedRestart('test', undefined, f.io), /public_readiness/);
  assert.equal(f.records[0].result, 'FAIL'); assert.equal(f.records[0].total_elapsed_ms, MAX_RECOVERY_MS);
});
test('start refusal and missing boot are recorded as failures', async () => {
  const f = rig(); f.io.start = async () => 403;
  await assert.rejects(plannedRestart('test', undefined, f.io), /start/);
  assert.equal(f.records[0].last_start_http, 403); assert.equal(f.records[0].result, 'FAIL');
});
test('already stopped resumption checks the prior receipt against the original boot', async () => {
  const f = rig(); f.io.state = async () => ({ terminalCondition: { reason: 'INSTANCE_STOPPED' } });
  let cutoff = '';
  f.io.inspect = async (boot, since) => { cutoff = since; return { outcome: 'ok', boot_id: boot, shutdown_completed_at: since, snapshot_path: 'snapshots/prior' }; };
  const r = await plannedRestart('test', undefined, f.io);
  assert.equal(r.resumed_stopped, true); assert.equal(cutoff, '2026-11-10T11:59:00.000Z');
});

test('a probe completing beyond its budget cannot pass readiness',async()=>{
 const f=rig();const sleep=f.io.sleep;
 f.io.ready=async()=>{await sleep(MAX_RECOVERY_MS+1000);return true;};
 await assert.rejects(plannedRestart('test',undefined,f.io),/public_readiness/);
 assert.equal(f.records[0].result,'FAIL');assert.ok(f.records[0].attempt_id);
});

test('HTTP failures retain status without retaining response text',async()=>{
 const f=rig();f.io.state=async()=>{throw Object.assign(Error('PRIVATE_RESPONSE_SENTINEL'),{httpStatus:503,code:'HTTP_ERROR'});};
 await assert.rejects(plannedRestart('test',undefined,f.io),/inspect_current_boot/);
 assert.equal(f.records[0].http_status,503);assert.equal(f.records[0].error_code,'HTTP_ERROR');assert.ok(!JSON.stringify(f.records).includes('PRIVATE_RESPONSE_SENTINEL'));
});

test('explicit immediate-retry advice on a still-stopped start avoids a blind boot wait',async()=>{
 const f=rig();let attempts=0;
 const operations={...f.io,start:async()=>{attempts++;return {status:200,stopped:attempts===1,retryImmediately:attempts===1};}};
 const result=await plannedRestart('test',undefined,operations);
 assert.equal(attempts,2);assert.equal(result.total_elapsed_ms,0);assert.equal(result.start_responses[0].retry_immediately,true);
});
