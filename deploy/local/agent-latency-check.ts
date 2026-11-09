// Cold and warm full agent turns on local Gemma, with tools, through the deployed agent
// (PRODUCT_SPEC 5.9; the assignment's section 3.7 asks for a full tool turn, not a chat reply).
//
//   node deploy/local/agent-latency-check.ts
//
// Each prompt is short and has no privacy or reasoning word, so the router sends it to local
// Gemma. The tool call proves a full turn: the model must call the tool and then answer.
// Cold = the model is unloaded from the laptop first. Warm = the same prompt right after.
// Run outside the 48-hour window. Evidence: evidence/routing/agent-latency.json.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MODEL, root, sleep, ollamaListsModel, unloadModel, sendOnInstance, routingLog } from './live-agent.ts';

const PROMPTS = [
  { name: 'jobs_list', tool: 'jobs_list', text: 'List my job applications.' },
  { name: 'weather_forecast', tool: 'weather_forecast', text: 'What is the weather forecast for the next two days?' },
] as const;

export async function agentLatencyCheck() {
  if (!await ollamaListsModel()) throw new Error('Start Ollama with ' + MODEL + ' before the check');
  const runs: any[] = [];
  for (const prompt of PROMPTS) {
    for (const state of ['cold', 'warm'] as const) {
      if (state === 'cold') await unloadModel();
      const startedAt = new Date().toISOString();
      const t0 = performance.now();
      sendOnInstance(prompt.text);
      const wallMs = Math.round(performance.now() - t0);
      await sleep(20000); // Cloud Logging ingestion delay
      const line = routingLog(startedAt)[0] ?? null;
      runs.push({ prompt: prompt.name, expected_tool: prompt.tool, state, wall_ms: wallMs, router: line && { route: line.route, rule: line.rule, model: line.model, ok: line.ok, model_calls: line.model_calls, duration_ms: line.duration_ms } });
      console.log(`${prompt.name} ${state}: ${wallMs} ms`);
    }
  }
  const ollamaPs = spawnSync('ollama', ['ps'], { encoding: 'utf8' }).stdout;
  const failures = runs.filter(run => !run.router || run.router.route !== 'local' || run.router.model !== MODEL || run.router.ok !== true || !(run.router.model_calls >= 2)).map(run => `${run.prompt} ${run.state}: ${JSON.stringify(run.router)}`);
  const status = failures.length ? 'FAIL' : 'PASS';
  mkdirSync(join(root, 'evidence/routing'), { recursive: true });
  writeFileSync(join(root, 'evidence/routing/agent-latency.json'), JSON.stringify({
    environment: 'cloud-run-instance job-assistant to laptop Ollama over Tailscale',
    model: MODEL,
    configured: { contextTokens: 29000, think: false, source: 'deploy/openclaw.template.json' },
    measured_at: new Date().toISOString(),
    note: 'wall_ms includes about 18 s of host-shell and CLI start-up on every run; router.duration_ms is the agent turn itself.',
    runs, ollama_ps: ollamaPs, failures, status,
  }, null, 2) + '\n');
  console.log(failures.length ? failures.join('\n') : 'Cold and warm local tool turns: PASS');
  if (failures.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) agentLatencyCheck().catch(error => { console.error(error.message); process.exitCode = 1; });
