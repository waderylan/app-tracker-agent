import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { makePlan } from '../../simulator/src/plan.ts';
import { readArtifacts } from '../../simulator/src/artifacts.ts';
import { engine } from '../../simulator/src/engine.ts';
import { fixtureDelivery } from '../../simulator/src/delivery.ts';
import { createPipelineAdapter } from '../../simulator/src/phase2-pipeline.ts';
import { createNimClient, createOllamaClient } from '../../router/clients.ts';
import { canaryGuard } from '../../router/canary.ts';
import { modelServer } from '../fixtures/phase2/http.ts';
import { journalEntries, runtime } from '../../simulator/src/runtime.ts';
import { readLines } from '../../simulator/src/storage.ts';
import { compare } from '../../simulator/src/compare.ts';
import { modelEnvironment } from '../../simulator/src/phase2-models.ts';

test('the replay env file makes the prep search key available without importing unrelated file credentials',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'p4-env-'));try{
  const file=join(dir,'fixture.env');await writeFile(file,'TAVILY_API_KEY="synthetic-search-key"\nP4_UNRELATED_FILE_SECRET=synthetic-unrelated\n');
  const env=await modelEnvironment(file);assert.equal(env.TAVILY_API_KEY,'synthetic-search-key');assert.notEqual(env.P4_UNRELATED_FILE_SECRET,'synthetic-unrelated');
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('saved messages pass through real Phase 2 HTTP clients, poll, journal and comparison without truth input', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'p2-p5-integration-'));
  const plan = makePlan();
  const selected = plan.events.filter(e => e.app === 'a0000' && ['application_received', 'invite'].includes(e.label!)).slice(0, 2);
  const noise = plan.events.find(e => e.category === 'brokerage')!;
  plan.events = [...selected, noise].sort((a, b) => a.at.localeCompare(b.at));
  const artifacts = await readArtifacts('simulator/data/emails');
  const scans: any[] = [];
  const scan = canaryGuard(noise.canaries, row => { scans.push(row); });
  const extraction = { company: 'Alderwake Systems', role: 'Applied AI Engineer', applied_date: selected[0].applied_date };
  const invite = selected[1];
  const server = await modelServer((path, payload) => {
    const schema = path === '/api/chat' ? payload.format : JSON.parse(payload.messages[0].content.split('Return JSON matching this schema: ')[1]);
    const input = payload.messages[1].content;
    let value;
    if (schema.properties.triage) value = { triage: 'not_job' };
    else if (schema.properties.summary) value = { summary: 'Synthetic brokerage statement available.' };
    else if (schema.properties.company) value = extraction;
    else value = { label: input.includes('would like to invite') || input.includes('next meeting') || input.includes('next step') || input.includes('conversation') && input.includes('Sep 17') ? 'invite' : 'application_received', stage: null, deadline: null, event_start: null, event_end: null };
    if (schema.properties.label && input.includes(invite.round!)) value = { label: 'invite', stage: invite.stage, deadline: null, event_start: invite.event_start, event_end: invite.event_end };
    return { body: path === '/api/chat' ? { model: 'fixture-gemma', message: { content: JSON.stringify(value) }, prompt_eval_count: 30, eval_count: 12 } : { model: 'fixture-nim', choices: [{ message: { content: JSON.stringify(value) } }], usage: { prompt_tokens: 30, completion_tokens: 12 } } };
  });
  try {
    const clients = { gemma: createOllamaClient({ baseUrl: server.baseUrl }), nim: createNimClient({ apiKey: 'fixture-only', baseUrl: server.baseUrl, scan }) };
    const adapter = await createPipelineAdapter({ directory: dir, clockFile: join(dir, 'clock'), mode: 'fixture', clients });
    const targets = { account: 'william@test.example', calendar: 'calendar@test.example', recipientAccount: 'recruiter@test.example' };
    const core = engine({ plan, artifacts, directory: dir, delivery: fixtureDelivery(join(dir, 'sink'), targets), pipeline: adapter, clockFile: join(dir, 'clock'), mode: 'fixture' });
    await core.step(invite.at);
    const journal = await journalEntries(adapter.journalDir);
    assert.equal(journal.filter(r => r.type === 'email_processed').length, 3);
    assert.ok(journal.some(r => r.type === 'stage_changed' && r.stage === invite.stage));
    assert.ok(journal.some(r => r.type === 'email_processed' && r.triage === 'not_job'));
    if (invite.calendar) {
      assert.ok(journal.some(r => r.type === 'event_recorded' && r.source === 'calendar'));
      assert.ok(!journal.some(r => r.type === 'calendar_proposed'));
    } else assert.ok(journal.some(r => r.type === 'calendar_proposed'));
    const logs = (await readdirRouting(adapter.journalDir));
    assert.ok(logs.some(r => r.route === 'nim' && r.model === 'fixture-nim'));
    assert.ok(logs.some(r => r.route === 'gemma' && r.model === 'fixture-gemma'));
    assert.ok(scans.length > 0 && scans.every(r => !r.hit));
    for (const request of server.requests.filter(r => r.path !== '/api/chat')) assert.ok(!JSON.stringify(request.payload).includes(noise.canaries[0]));
    const delivery = await readLines(join(dir, 'delivery.jsonl'));
    const result = compare(delivery, journal);
    assert.equal(result.processed, 3);
    assert.equal(result.fields.label.correct, result.fields.label.total);
    assert.equal(result.canary_scan.hits, 0);
    await core.step(invite.at);
    assert.equal((await journalEntries(adapter.journalDir)).filter(r => r.type === 'email_processed').length, 3);
    await core.reset(true);
    const batched = await createPipelineAdapter({ directory: dir, clockFile: join(dir, 'clock'), mode: 'fixture', clients, config: { batchSize: 1 } });
    const seedCore = engine({ plan, artifacts, directory: dir, delivery: fixtureDelivery(join(dir, 'sink'), targets), pipeline: batched, clockFile: join(dir, 'clock'), mode: 'fixture' });
    const seeded = await seedCore.seed();
    assert.equal(seeded.seed_complete, true);
    assert.equal((await batched.health()).pending_backlog, 0);
    const seededJournal = await journalEntries(batched.journalDir);
    assert.equal(seededJournal.filter(r => r.type === 'email_processed').length, 3);
    assert.ok(!seededJournal.some(r => r.type === 'alert_sent' && r.telegram_message_id !== null || r.type === 'calendar_proposed'));
    await core.reset(true);
    assert.equal((await journalEntries(adapter.journalDir)).length, 0);
    await core.step(invite.at);
    assert.equal((await journalEntries(adapter.journalDir)).filter(r => r.type === 'email_processed').length, 3);
    console.log('REAL_PHASE2_POLL=PASS; actual HTTP clients and schemas, local scripted model server; no provider accuracy claim');
  } finally { await server.close(); }
});

async function readdirRouting(directory: string) {
  const { readdir } = await import('node:fs/promises');
  const rows: any[] = [];
  for (const name of await readdir(directory)) if (name.startsWith('routing-poll-')) rows.push(...await readLines(join(directory, name)));
  return rows;
}

test('built-in adapter loads through the CLI runtime with the actual Phase 4 jobs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'p2-p5-runtime-'));
  const app = await runtime({ state: dir, 'pipeline-adapter': 'phase2' });
  assert.ok(app.journalDir.endsWith(join('assistant', 'journal')));
  assert.deepEqual((await app.core.show()).unavailable_jobs, []);
  assert.equal((await app.pipeline.health()).pending_backlog, 0);
  console.log('CLI_ADAPTER_FACTORY=PASS; no model inference or account mutation in this check');
});
