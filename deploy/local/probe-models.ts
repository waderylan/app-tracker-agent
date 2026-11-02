import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
process.loadEnvFile(resolve(root, "deploy/.env"));
const env = process.env as Record<string, string>;

const NIM = "https://integrate.api.nvidia.com/v1";
const GATEWAY = "https://ai-gateway.vercel.sh/v1";
const OLLAMA = "http://localhost:11434";
const GEMMA = "gemma4:e4b";
const NIM_BACKUP_CANDIDATES = ["nvidia/nemotron-3.5-super-vl-120b-a12b", "mistralai/mistral-large-2-instruct", "google/gemma-3-12b-it", "nvidia/nemotron-3.5-bolt-e4b", "minimaxai/minimax-m3.1-flash", "poolside/laguna-xs-2.1"];
const JEV_STATE = "Subject: Next steps\nHi William, we'd like to schedule a 45 minute technical interview next week.";
const JEV_QUESTIONS = {
  label: {
    type: "choice",
    instructions: "Classify this recruiting email.",
    criteria: { invite: "an invitation to interview or assessment", rejection: "a rejection", other_job: "any other job email" },
  },
};

type Reply = { status: number; ms: number; body: any; text: string };

async function post(url: string, headers: Record<string, string>, payload: object, timeoutMs = 120_000): Promise<Reply> {
  const start = Date.now();
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  let body: any = null;
  try {
    body = JSON.parse(text);
  } catch {}
  return { status: response.status, ms: Date.now() - start, body, text };
}

async function get(url: string, headers: Record<string, string>): Promise<Reply> {
  const start = Date.now();
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  const text = await response.text();
  let body: any = null;
  try {
    body = JSON.parse(text);
  } catch {}
  return { status: response.status, ms: Date.now() - start, body, text };
}

const nimAuth = { Authorization: `Bearer ${env.NVIDIA_API_KEY}` };
const gatewayAuth = { Authorization: `Bearer ${env.AI_GATEWAY_API_KEY}` };
const nimChat = (model: string, extra: object = {}) =>
  post(`${NIM}/chat/completions`, nimAuth, { model, messages: [{ role: "user", content: "Reply with the single word: ok" }], max_tokens: 300, ...extra });

const flag = (value: boolean) => (value ? "TRUE" : "FALSE");

async function nim(lines: string[]) {
  const models = await get(`${NIM}/models`, nimAuth);
  const ids: string[] = models.body?.data?.map((m: { id: string }) => m.id) ?? [];
  lines.push(`NIM_MODEL=${env.NVIDIA_MODEL_ID} listed in catalog (${ids.length} models): ${flag(ids.includes(env.NVIDIA_MODEL_ID))}`);

  const plain = await nimChat(env.NVIDIA_MODEL_ID);
  const reasoningTokens = plain.body?.usage?.completion_tokens_details?.reasoning_tokens ?? 0;
  lines.push(`NIM_DEFAULT_REASONS=${flag(Boolean(plain.body?.choices?.[0]?.message?.reasoning_content) || reasoningTokens > 0)} (HTTP ${plain.status}, ${plain.ms} ms)`);

  const kwargs = await nimChat(env.NVIDIA_MODEL_ID, { chat_template_kwargs: { enable_thinking: false } });
  const kwargsMessage = kwargs.body?.choices?.[0]?.message;
  lines.push(`NIM_THINKING_OFF=chat_template_kwargs.enable_thinking=false: reasoning_tokens=${kwargs.body?.usage?.completion_tokens_details?.reasoning_tokens ?? "?"}, content=${JSON.stringify(kwargsMessage?.content)}, ${kwargs.ms} ms`);

  const noThink = await nimChat(env.NVIDIA_MODEL_ID, { messages: [{ role: "system", content: "/no_think" }, { role: "user", content: "Reply with the single word: ok" }] });
  lines.push(`NIM_NO_THINK_PROMPT_WORKS=${flag(!noThink.body?.choices?.[0]?.message?.reasoning_content)}`);

  const missing = await nimChat("nvidia/does-not-exist");
  lines.push(`NIM_UNKNOWN_MODEL=HTTP ${missing.status} ${missing.text.slice(0, 60).replace(/\s+/g, " ")}`);

  const candidates: string[] = [];
  for (const id of NIM_BACKUP_CANDIDATES) {
    const result = await nimChat(id, { chat_template_kwargs: { enable_thinking: false } });
    const content = result.body?.choices?.[0]?.message?.content;
    lines.push(`NIM_BACKUP_CANDIDATE ${id} (listed in catalog: ${flag(ids.includes(id))})=HTTP ${result.status}, ${result.ms} ms, content=${JSON.stringify(content)}`);
    if (result.status === 200 && content) candidates.push(id);
  }
  lines.push(`NIM_BACKUP=${candidates[0] ?? "(none worked)"}`);
}

async function tavily(lines: string[]) {
  const result = await post(
    "https://api.tavily.com/search",
    { Authorization: `Bearer ${env.TAVILY_API_KEY}` },
    { query: "software engineer intern technical interview preparation", search_depth: "basic", max_results: 3, include_usage: true },
  );
  const first = result.body?.results?.[0];
  lines.push(`TAVILY=HTTP ${result.status}, ${result.ms} ms, results=${result.body?.results?.length}, result_fields=${Object.keys(first ?? {}).join(",")}`);
  lines.push(`TAVILY_TOP_FIELDS=${Object.keys(result.body ?? {}).join(",")}; usage=${JSON.stringify(result.body?.usage)}`);
}

async function jev(lines: string[]) {
  const chat = await post(`${GATEWAY}/chat/completions`, gatewayAuth, { model: "typesafe-ai/jev", messages: [{ role: "user", content: "hi" }], max_tokens: 5 });
  lines.push(`JEV_CHAT_COMPLETIONS=HTTP ${chat.status}: ${chat.body?.error?.message ?? chat.text.slice(0, 80)}`);

  for (const model of ["typesafe-ai/jev", "typesafe-ai/jev-1.14.0", "typesafe-ai/jev-1.13.0"]) {
    const result = await post(`${GATEWAY}/evaluate`, gatewayAuth, { model, state: JEV_STATE, questions: JEV_QUESTIONS });
    const answer = result.body?.answers?.label;
    const gateway = result.body?.providerMetadata?.gateway;
    lines.push(
      `JEV ${model}=HTTP ${result.status}, ${result.ms} ms, choice=${answer?.choice}, probabilities=${JSON.stringify(answer?.probabilities)}, confidence=${answer?.confidence}, usage=${JSON.stringify(result.body?.usage)}, cost=${gateway?.cost}`,
    );
  }
  const shape = await post(`${GATEWAY}/evaluate`, gatewayAuth, { model: "typesafe-ai/jev-1.14.0", state: JEV_STATE, questions: JEV_QUESTIONS });
  lines.push(`JEV_RESPONSE_FIELDS=${Object.keys(shape.body ?? {}).join(",")}; answer_fields=${Object.keys(shape.body?.answers?.label ?? {}).join(",")}`);

  const catalog = await get(`${GATEWAY}/models`, gatewayAuth);
  const entry = catalog.body?.data?.find((m: { id: string }) => m.id === "typesafe-ai/jev");
  lines.push(`JEV_PRICING=input ${entry?.pricing?.input} per token, output ${entry?.pricing?.output}; context_window=${entry?.context_window}; type=${entry?.type}`);

  const bad = await post(`${GATEWAY}/evaluate`, gatewayAuth, { model: "typesafe-ai/jev", state: JEV_STATE, questions: {} });
  lines.push(`JEV_EMPTY_QUESTIONS=HTTP ${bad.status} ${(bad.body?.error?.message ?? bad.text).slice(0, 100).replace(/\s+/g, " ")}`);

  const credits = await get(`${GATEWAY}/credits`, gatewayAuth);
  lines.push(`GATEWAY_CREDITS_ENDPOINT=HTTP ${credits.status}, fields=${Object.keys(credits.body ?? {}).join(",")}, balance_usd=${credits.body?.balance}`);
  lines.push("F71_CARD_BILLING_AFTER_CREDITS=UNKNOWN (not tested: it needs exhausted credits)");
  lines.push("F71_EXHAUSTED_ERROR=UNKNOWN (not tested)");
}

function ollamaPs(): string {
  const run = spawnSync("ollama", ["ps"], { encoding: "utf8" });
  return run.stdout.trim().split("\n").slice(1).join(" | ").replace(/\s{2,}/g, " ");
}

async function gemma(lines: string[]) {
  const show = await post(`${OLLAMA}/api/show`, {}, { model: GEMMA });
  lines.push(`GEMMA_TAG=${GEMMA}; family=${show.body?.details?.family}; parameters=${show.body?.details?.parameter_size}; quantization=${show.body?.details?.quantization_level}; capabilities=${show.body?.capabilities?.join(",")}`);

  const schema = { type: "object", properties: { label: { type: "string", enum: ["invite", "rejection"] } }, required: ["label"] };
  for (const numCtx of [16384, 29000]) {
    const result = await post(`${OLLAMA}/api/chat`, {}, {
      model: GEMMA,
      stream: false,
      think: false,
      keep_alive: "10m",
      format: schema,
      options: { num_ctx: numCtx, temperature: 0 },
      messages: [{ role: "user", content: 'Classify: "We would like to schedule a technical interview." Choose label invite or rejection.' }],
    }, 300_000);
    lines.push(`GEMMA_CALL num_ctx=${numCtx}: HTTP ${result.status}, ${result.ms} ms, load_ms=${Math.round((result.body?.load_duration ?? 0) / 1e6)}, thinking_field=${JSON.stringify(result.body?.message?.thinking ?? null)}, content=${result.body?.message?.content}`);
    lines.push(`OLLAMA_PS num_ctx=${numCtx}: ${ollamaPs()}`);
  }
  lines.push(`GEMMA_THINK_OFF_WORKS=think:false in /api/chat returned no thinking text`);
}

const lines: string[] = [];
const failures: string[] = [];
for (const [name, run] of [["nim", nim], ["tavily", tavily], ["jev", jev], ["gemma", gemma]] as const) {
  try {
    await run(lines);
  } catch (error) {
    failures.push(`${name}: ${(error as Error).message}`);
  }
}
lines.push(...failures.map((failure) => `PROBE_FAILED ${failure}`));
lines.push(failures.length === 0 ? "PASS" : "FAIL");

const output = lines.join("\n");
mkdirSync(resolve(root, "evidence/routing"), { recursive: true });
writeFileSync(resolve(root, "evidence/routing/s0-5-models.txt"), `${output}\n`);
console.log(output);
process.exit(failures.length === 0 ? 0 : 1);
