import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runtime } from '../../simulator/src/runtime.ts';
import { createUI } from '../../simulator/src/ui.ts';

test('dashboard binds loopback, rejects foreign control requests and delegates stepping and reset', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'a3-ui-'));
  const app = await runtime({ state: dir });
  const ui = createUI(app);
  await new Promise<void>(resolve => ui.server.listen(0, '127.0.0.1', resolve));
  const address = ui.server.address() as any;
  const origin = `http://127.0.0.1:${address.port}`;
  try {
    assert.equal(address.address, '127.0.0.1');
    const html = await (await fetch(origin)).text();
    assert.ok(html.includes('William Ryan'));
    assert.ok(!html.includes('__TOKEN__'));
    const before = await (await fetch(origin + '/api/state')).json();
    const foreign = await fetch(origin + '/api/control', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://foreign.example', 'X-Simulator-Token': ui.token }, body: JSON.stringify({ action: 'step' }) });
    assert.equal(foreign.status, 403);
    const missing = await fetch(origin + '/api/control', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ action: 'step' }) });
    assert.equal(missing.status, 403);
    const call = async (body: any) => fetch(origin + '/api/control', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Simulator-Token': ui.token }, body: JSON.stringify(body) });
    assert.equal((await call({ action: 'play', speed: 'invalid' })).status, 400);
    const after = await (await call({ action: 'step' })).json();
    assert.ok(after.cursor > before.cursor);
    assert.equal((await call({ action: 'reset', confirm: 'no' })).status, 400);
    assert.equal((await call({ action: 'reset', confirm: 'RESET TEST SCENARIO' })).status, 200);
    assert.equal((await fetch(origin + '/api/email?id=../../private')).status, 404);
    console.log('LOCALHOST_UI=PASS; CSRF/Host checks and actual core controls exercised; no external account calls');
  } finally { ui.pause(); await new Promise<void>(resolve => ui.server.close(() => resolve())); }
});
