import { readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { Type } from 'typebox';
import { Check } from 'typebox/value';

export const PLUGIN_ID = 'job-assistant';
export const TOOL_NAMES = ['jobs_list', 'jobs_get', 'jobs_stats', 'email_list', 'email_get', 'email_draft', 'calendar_list', 'calendar_propose', 'kb_propose', 'weather_forecast', 'research_search'];
export const DENY = ['group:runtime', 'group:fs', 'group:web', 'gateway', 'session_status', 'presence'];
const obj = (fields: Record<string, any>) => Type.Object(fields, { additionalProperties: false });
const strings = Type.Array(Type.String({ minLength: 1 }), { uniqueItems: true });
const ids = Type.Array(Type.String({ pattern: '^[1-9][0-9]*$' }), { minItems: 1, uniqueItems: true });
const number = Type.Integer({ minimum: 1 });
const path = Type.String({ minLength: 1 });
export const runtimeSchema = obj({
  allowlist: Type.Array(Type.String({ pattern: '^[^\\s@,;<>]+@[^\\s@,;<>]+\\.[^\\s@,;<>]+$' }), { minItems: 1, maxItems: 1 }),
  approverIds: ids, allowFrom: ids,
  domains: obj({ ats: strings, oa: strings, scheduling: strings, agency: strings }),
  thresholds: obj({ followupDays: number, ghostDays: number, urgentHours: number, expiryHours: number, dailySends: number, dailyFollowups: number, dailyKb: number, healthFailures: number, backlogHours: number, lockMinutes: number, deadlineHours: Type.Array(number, { minItems: 1, uniqueItems: true }), interviewMinutes: number }),
  search: obj({ maxQueryLength: number, perCall: number, perPrep: number, daily: number }),
  jev: obj({ threshold: Type.Number({ minimum: 0, maximum: 1 }), gatePassed: Type.Boolean() }),
  paths: obj({ stateDir: path, bucketDir: path, workspaceDir: path, canaryFile: path, clockFile: Type.Union([path, Type.Null()]), flagFile: path }),
});

export function inside(parent: string, child: string): boolean {
  const rel = relative(resolve(parent), resolve(child));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}
export function validateRuntime(value: any): void {
  if (!Check(runtimeSchema, value)) throw new Error('Invalid runtime configuration');
  if (value.approverIds.some((id: string) => !value.allowFrom.includes(id))) throw new Error('Approver must be an allowed sender');
  for (const path of Object.values(value.paths)) if (path !== null && !isAbsolute(path as string)) throw new Error('Runtime paths must be absolute');
  const { stateDir, bucketDir, workspaceDir, flagFile } = value.paths;
  if (inside(bucketDir, stateDir) || inside(stateDir, bucketDir)) throw new Error('SQLite state and bucket must be separate');
  if (!inside(bucketDir, workspaceDir) || workspaceDir === bucketDir) throw new Error('Workspace must be a bucket subdirectory');
  if (!inside(stateDir, flagFile)) throw new Error('Flag must be on local state disk');
  if (value.thresholds.ghostDays <= value.thresholds.followupDays) throw new Error('Ghost threshold must follow followup threshold');
}
export function loadRuntime(file = process.env.RUNTIME_CONFIG): any {
  if (!file) throw new Error('RUNTIME_CONFIG is required');
  const config = JSON.parse(readFileSync(file, 'utf8'));
  validateRuntime(config);
  return config;
}
export function renderConfig(runtime: any, env: Record<string, string | undefined>): any {
  validateRuntime(runtime);
  if (!env.GATEWAY_PASSWORD || env.GATEWAY_PASSWORD.length < 32) throw new Error('A gateway password of at least 32 characters is required');
  const config = JSON.parse(readFileSync(new URL('./openclaw.template.json', import.meta.url), 'utf8'));
  config.gateway.auth.password = env.GATEWAY_PASSWORD;
  config.gateway.port = Number(env.PORT ?? 8080);
  config.gateway.publicOrigin = env.PUBLIC_ORIGIN ?? 'http://127.0.0.1:8080';
  config.gateway.controlUi.allowedOrigins = [config.gateway.publicOrigin];
  if (env.GRADER_ORIGIN) {
    config.gateway.controlUi.allowedOrigins.push(env.GRADER_ORIGIN);
    config.gateway.auth.allowTailscale = true;
    config.gateway.tailscale = { mode: 'serve' };
  }
  config.agents.defaults.workspace = runtime.paths.workspaceDir;
  config.channels.telegram.botToken = env.TELEGRAM_BOT_TOKEN ?? '';
  config.channels.telegram.enabled = !!env.TELEGRAM_BOT_TOKEN;
  config.channels.telegram.allowFrom = runtime.allowFrom;
  config.commands.ownerAllowFrom = runtime.approverIds.map((id: string) => `telegram:${id}`);
  if (env.PLUGIN_PATH) config.plugins.load.paths = [env.PLUGIN_PATH];
  validateOpenClaw(config, runtime, env.PLUGIN_PATH ?? '/opt/a3/plugin');
  return config;
}
export function validateOpenClaw(config: any, runtime: any, pluginPath = '/opt/a3/plugin'): void {
  const require = (value: unknown, reason: string) => { if (!value) throw new Error(`Unsafe OpenClaw configuration: ${reason}`); };
  const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  require(config.tools?.profile === 'minimal' && config.tools?.toolSearch === false, 'tool profile/search');
  require(config.agents?.defaults?.models?.['openai/gpt-5.6-sol']?.agentRuntime?.id === 'openclaw', 'OpenAI agent runtime');
  require(Object.hasOwn(config.agents.defaults.models, 'ollama/gemma4:e4b'), 'allowed Gemma fallback');
  const local = config.models?.providers?.ollama?.models?.find((model: any) => model.id === 'gemma4:e4b');
  require(local?.contextWindow === 29000 && local?.contextTokens === 29000 && local?.params?.think === false, 'local context/thinking');
  require(equal(config.tools?.alsoAllow, TOOL_NAMES) && config.tools.allow === undefined, 'explicit tool list');
  require(DENY.every(name => config.tools?.deny?.includes(name)), 'denied core tools');
  require(config.agents?.defaults?.utilityModel === '', 'automatic utility inference disabled');
  require(!config.agents?.entries && !config.agents?.list && !config.tools?.byProvider && !config.agents?.defaults?.tools, 'tool overrides');
  require(equal(config.plugins?.allow, [PLUGIN_ID]) && equal(config.plugins?.load?.paths, [pluginPath]), 'plugin source');
  require(config.plugins?.entries?.[PLUGIN_ID]?.enabled === true && config.plugins.entries[PLUGIN_ID].hooks?.allowConversationAccess === true, 'plugin enabled with routing hook access');
  require(Object.keys(config.plugins?.entries ?? {}).every(id => [PLUGIN_ID, 'memory-core'].includes(id)), 'extra plugin');
  require(config.plugins?.entries?.['memory-core']?.config?.dreaming?.enabled === false && config.agents?.defaults?.compaction?.memoryFlush?.enabled === false && config.hooks?.internal?.entries?.['session-memory']?.enabled === false, 'background writers');
  require(config.agents?.defaults?.heartbeat?.every === '0m', 'heartbeat cadence');
  require(config.gateway?.auth?.mode === 'password' && config.gateway.auth.password?.length >= 32, 'gateway authentication');
  require(equal(config.gateway?.trustedProxies, ['127.0.0.1']) && config.gateway?.allowRealIpFallback !== true, 'gateway proxy trust');
  require(config.gateway?.terminal?.enabled === false && config.gateway?.tls?.enabled === false, 'terminal/TLS');
  const origin = new URL(config.gateway?.publicOrigin);
  require(origin.origin === config.gateway.publicOrigin && (origin.protocol === 'https:' || ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname)), 'public origin');
  const graderOrigin = config.gateway?.controlUi?.allowedOrigins?.[1];
  require(equal(config.gateway?.controlUi?.allowedOrigins, graderOrigin === undefined ? [origin.origin] : [origin.origin, graderOrigin]), 'origin allowlist');
  const tailnetOrigin = /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/;
  const managedServe = config.gateway.tailscale?.mode === 'serve';
  require(graderOrigin === undefined ? config.gateway.auth.allowTailscale !== true && !config.gateway.tailscale : tailnetOrigin.test(graderOrigin) && config.gateway.auth.allowTailscale === true && managedServe, 'grader origin, Tailscale identity and managed Serve');
  require(Number.isInteger(config.gateway?.port) && config.gateway.port > 0 && config.gateway.port < 65536, 'port');
  require(config.agents?.defaults?.workspace === runtime.paths.workspaceDir, 'workspace');
  const telegram = config.channels?.telegram;
  require(telegram?.dmPolicy === 'allowlist' && telegram.groupPolicy === 'disabled' && telegram.capabilities?.inlineButtons === 'off', 'Telegram policy');
  require(equal(telegram.allowFrom, runtime.allowFrom) && equal(config.commands?.ownerAllowFrom, runtime.approverIds.map((id: string) => `telegram:${id}`)), 'sender policy');
}
export const STARTUP_TIMEOUT_MS = 600000;
