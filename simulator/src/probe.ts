import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { argumentsOf } from './cli.ts';
import { googleDelivery, readGoogleProbe } from './delivery.ts';
import { loadValidated } from './artifacts.ts';
import { hour, iso } from './model.ts';
import { saveJson } from './storage.ts';
import { root } from './runtime.ts';

export async function probe(args: Record<string, any>) {
  const plan = JSON.parse(await readFile(resolve(root, 'simulator/data/plan.json'), 'utf8'));
  const artifacts = await loadValidated(plan.events, resolve(root, 'simulator/data/emails'), resolve(root, 'simulator/authoring/blocklist.txt'));
  if (!args.execute) return { mode: 'dry_run', operations: ['import two synthetic threaded test emails', 'create, inspect and delete one synthetic calendar invitation'], real_writes: 0 };
  if (!args.config || !args.output) throw new Error('Probe requires explicit --config and --output');
  const config = JSON.parse(await readFile(args.config, 'utf8'));
  const delivery = googleDelivery(config.targets, { account: args['confirm-account'], calendar: args['confirm-calendar'] }, true);
  const first = plan.events.find(e => e.app === 'a0000' && e.label === 'application_received');
  const next = plan.events.find(e => e.app === 'a0000' && e.calendar?.operation === 'create');
  const run = `probe-${randomUUID().replaceAll('-', '')}`;
  const original = { ...first, at: iso(Date.now() - hour), reply: null };
  const invite = { ...next, at: iso(Date.now()), reply: original.id, event_start: iso(Date.now() + 2 * hour), event_end: iso(Date.now() + 3 * hour), calendar: { ...next.calendar, id: `a3${randomUUID().replaceAll('-', '')}` } };
  let calendarId: string | null = null;
  const receipt: any = { ts: iso(Date.now()), fixture: false, status: 'failed', checks: {} };
  try {
    const a = await delivery.importMail(original, artifacts.get(original.id)!, run);
    const b = await delivery.importMail(invite, artifacts.get(invite.id)!, run);
    calendarId = await delivery.calendar(invite, artifacts.get(invite.id)!);
    receipt.checks = await readGoogleProbe(config.targets, a, b, calendarId!, original.at, invite.event_start);
    receipt.status = Object.values(receipt.checks).every(x => x === true) ? 'passed' : 'failed';
    receipt.imported_messages_retained = 2;
  } finally {
    if (calendarId) {
      try { await delivery.calendar({ ...invite, calendar: { ...invite.calendar, operation: 'delete' } }); receipt.calendar_cleaned_up = true; }
      catch { receipt.calendar_cleaned_up = false; receipt.status = 'failed'; }
    }
    await saveJson(args.output, receipt);
  }
  if (receipt.status !== 'passed') throw new Error('Real delivery probe failed; inspect the redacted check booleans');
  return receipt;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) probe(argumentsOf(process.argv.slice(2))).then(r => console.log(JSON.stringify(r))).catch(error => { console.error(error.message); process.exitCode = 1; });
