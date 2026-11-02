import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ensureMaintenanceJobs, GatewayRpcError } from '../../deploy/gateway.ts';

const admission = () => new GatewayRpcError({ code: 'UNAVAILABLE', message: 'SqliteWorkerAdmissionTimeoutError: SQLite host admission timed out; retry after transaction rollback: code=admission-timeout' });

test('maintenance registration retries a rolled-back admission with the same declaration key', async () => {
  const keys: string[] = [];
  let retries = 0;
  await ensureMaintenanceJobs({ request: async (_method, params) => {
    keys.push(params.declarationKey);
    if (keys.length === 1) throw admission();
  } }, { deadline: Date.now() + 20000, signal: new AbortController().signal, onRetry: async () => { retries++; } });
  assert.deepEqual(keys, ['a3:snapshot', 'a3:snapshot', 'a3:logexport']);
  assert.equal(retries, 1);
});

test('maintenance registration does not retry generic unavailability, denial, or explicit refusal', async () => {
  for (const error of [new GatewayRpcError({ code: 'UNAVAILABLE' }), new GatewayRpcError({ code: 'FORBIDDEN' }), Object.assign(admission(), { retryable: false })]) {
    let calls = 0;
    await assert.rejects(ensureMaintenanceJobs({ request: async () => { calls++; throw error; } }, { deadline: Date.now() + 20000, signal: new AbortController().signal, onRetry: async () => { throw Error('Unexpected retry'); } }));
    assert.equal(calls, 1);
  }
});

test('maintenance admission retry stops at the startup deadline and cancellation', async () => {
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(ensureMaintenanceJobs({ request: async () => { calls++; throw admission(); } }, { deadline: Date.now() + 30, signal: controller.signal, onRetry: async () => {} }), /timed out/);
  assert.equal(calls, 1);
  await assert.rejects(ensureMaintenanceJobs({ request: async () => { throw admission(); } }, { deadline: Date.now() + 20000, signal: controller.signal, onRetry: async () => { controller.abort(); } }), { name: 'AbortError' });
});
