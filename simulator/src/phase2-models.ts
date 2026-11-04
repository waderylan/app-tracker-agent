import { readFile } from 'node:fs/promises';
import { createOllamaClient, createNimClient } from '../../router/clients.ts';
import { createJevClient } from '../../router/jev.ts';
import { canaryGuard } from '../../router/canary.ts';
import { createRouter } from '../../router/router.ts';
import { createTasks, classificationInstruction,classificationFields } from '../../pipeline/src/tasks.ts';
import { digest } from './model.ts';
import { decisionInstruction,triageInstruction,extractionInstruction } from '../../pipeline/src/core/classification.ts';
import type { Mail } from '../../pipeline/src/core/linking.ts';

export function applicationClassification(mail: Mail, raw: any) {
  const {provisional,...value}=classificationFields(raw,false,mail);
  return value;
}

export async function modelEnvironment(envFile?: string) {
  const values: Record<string, string> = { ...process.env } as any;
  if (envFile) {
    for (const line of (await readFile(envFile, 'utf8')).split(/\r?\n/)) {
      const match = line.match(/^([A-Z][A-Z0-9_]*)=(.*)$/);
      if (match && /^(NVIDIA_|AI_GATEWAY_|GOG_|TAVILY_API_KEY$)/.test(match[1])) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return values;
}
export function modelClients(env: Record<string, string>, canaries: string[] = [], appendScan: (row: any) => void | Promise<void> = () => {}) {
  const scan = canaryGuard(canaries, appendScan);
  return {
    gemma: createOllamaClient(),
    nim: createNimClient({ apiKey: env.NVIDIA_API_KEY ?? '', model: env.NVIDIA_MODEL_ID, backupModel: env.NVIDIA_BACKUP_MODEL_ID, scan }),
    jev: createJevClient({ apiKey: env.AI_GATEWAY_API_KEY ?? '', scan }),
  };
}

// This entry point is only for the synthetic benchmark exception in product spec 7.3.
export async function createModelAdapters(options: { envFile?: string; models?: string[] } = {}) {
  const env = await modelEnvironment(options.envFile);
  const names = options.models ?? ['gemma-e4b', 'nim', 'jev'];
  if (names.some(name => !['gemma-e4b', 'gemma-e2b', 'nim', 'jev'].includes(name)) || new Set(names).size !== names.length) throw new Error('Unknown or duplicate benchmark model');
  if (names.includes('nim') && !env.NVIDIA_API_KEY || names.includes('jev') && !env.AI_GATEWAY_API_KEY) throw new Error('Benchmark provider credentials are missing');
  const clients = modelClients(env);
  let nextNimAt = 0;
  const nimComplete = clients.nim.complete.bind(clients.nim);
  clients.nim.complete = async request => {
    const delay = nextNimAt - Date.now();
    if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
    nextNimAt = Date.now() + 2200;
    return nimComplete(request);
  };
  const instructions = {
    T1: triageInstruction,
    T2: classificationInstruction,
    T3: extractionInstruction,
  };
  return names.map(name => {
    const route = name.startsWith('gemma-') ? 'gemma' as const : name as 'nim' | 'jev';
    const local = name === 'gemma-e2b' ? createOllamaClient({ model: 'gemma4:e2b' }) : clients.gemma;
    let attempts: any[] = [];
    const router = createRouter({ clients: { ...clients, gemma: local }, clock: { now: () => new Date() }, runId: 'synthetic-benchmark', append: async row => { attempts.push(row); } });
    const tasks = createTasks({ router, domains: { ats: [], oa: [], scheduling: [], agency: [] } });
    return {
      name, tasks: name === 'jev' ? ['T2'] : ['T1', 'T2', 'T3'], outputs: name === 'jev' ? ['label', 'stage'] : undefined, fixture: false,
      async infer(task: string, input: { subject: string; body: string; from: string; at: string }) {
        attempts = [];
        if (!(task in instructions) || name === 'jev' && task !== 'T2') throw new Error('Unsupported benchmark task');
        const identity = digest(input);
        const mail = { id: identity, messageId: `<${identity}@benchmark.example>`, threadId: identity, from: input.from, subject: input.subject, receivedAt: input.at, body: input.body };
        const schema = task === 'T1' ? 'triage' : task === 'T3' ? 'extract' : name === 'jev' ? 'decision' : 'classify';
        const request = tasks.request(mail, schema, task === 'T1' && route === 'gemma' ? 'unknown' : 'job', name==='jev'?decisionInstruction:instructions[task as keyof typeof instructions]);
        let reply;
        try { reply = await tasks.call(route, request, { property: task === 'T1' ? 'privacy_class' : 'accuracy_need' }); }
        catch (error: any) { error.benchmarkAttempts = attempts; throw error; }
        const effective=task==='T2'?applicationClassification(mail,reply.value):reply.value;
        return { value: name==='jev'?{label:effective.label,stage:effective.stage}:effective, raw_value: reply.value, model: reply.model, confidence: reply.confidence, attempts, tokens_in: reply.tokens_in, tokens_out: reply.tokens_out };
      },
    };
  });
}
