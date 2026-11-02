import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makePlan } from '../../simulator/src/plan.ts';
import { loadValidated } from '../../simulator/src/artifacts.ts';
import { render } from '../../simulator/src/model.ts';

test('committed scenario matches the approved planner and every email validates without model access', async () => {
  const plan = JSON.parse(await readFile('simulator/data/plan.json', 'utf8'));
  assert.deepEqual(plan, makePlan());
  const artifacts = await loadValidated(plan.events, 'simulator/data/emails', 'simulator/authoring/blocklist.txt');
  assert.equal(artifacts.size, plan.events.filter(e => e.kind === 'email').length);
  const byCase = (name: string) => { const event = plan.events.find(e => e.planted_case === name); return render(artifacts.get(event.id)!.body, event); };
  assert.match(byCase('final_cancelled_role_filled'), /filled/);
  assert.match(byCase('positive_then_silence'), /hear from us soon/);
  for (const name of ['IT-1', 'IT-2', 'IT-3']) assert.ok(byCase(name).length > 100);
  console.log(`ARTIFACTS=${artifacts.size}; OWNER_REVIEW=recorded in simulator/authoring/REVIEW.md; no LLM endpoints used`);
});
