import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { root, onInstance } from './live-agent.ts';

export function currentLearnedHash() {
  const output = onInstance(`node --input-type=module <<'A3_MEMORY_HASH'\n` + String.raw`
import fs from 'node:fs';import crypto from 'node:crypto';
const env=Object.fromEntries(fs.readFileSync('/proc/1/environ','utf8').split('\0').filter(v=>v.includes('=')).map(v=>{const i=v.indexOf('=');return [v.slice(0,i),v.slice(i+1)]}));
const config=JSON.parse(fs.readFileSync(env.RUNTIME_CONFIG,'utf8'));
const user=fs.readFileSync(config.paths.workspaceDir+'/USER.md','utf8');
if(!user.includes('## Learned'))throw Error('Missing memory projection');
console.log('A3_MEMORY_HASH='+crypto.createHash('sha256').update(user.slice(user.indexOf('## Learned')).trim()).digest('hex'));
A3_MEMORY_HASH`, 120000);
  const hash = output.split(/\r?\n/).find(line => line.startsWith('A3_MEMORY_HASH='))?.slice('A3_MEMORY_HASH='.length);
  if (!/^[0-9a-f]{64}$/.test(hash ?? '')) throw Error('No pre-restart memory hash');
  return hash!;
}

// Read actual restored configuration through the gateway, without loading the full CLI.
export function deployedHealth(label: string, priorMemory?: string,paths={privateDir:join(root,'scratch/run-v1'),evidenceDir:join(root,'evidence/checks'),prefix:'phase6-run-v1-health-'}) {
  const script = `node --input-type=module <<'A3_ATTEMPT_HEALTH'\n` + String.raw`
import fs from 'node:fs'; import crypto from 'node:crypto';
for(const entry of fs.readFileSync('/proc/1/environ','utf8').split('\0')) {
 const i=entry.indexOf('=');if(i>0)process.env[entry.slice(0,i)]=entry.slice(i+1);
}
const {connectGateway}=await import('/opt/a3/deploy/gateway.ts');
const {loadRuntime}=await import('/opt/a3/deploy/config.ts');
const {jsonl}=await import('/opt/a3/pipeline/src/core/jsonl.ts');
const config=loadRuntime(), client=await connectGateway(process.env.GATEWAY_PASSWORD);
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
try {
 const tools=await client.request('tools.effective',{sessionKey:'agent:main:main'});
 const jobs=await client.request('cron.list',{includeDisabled:true});
 const channels=await client.request('channels.status',{probe:true,timeoutMs:10000});
 const oc=JSON.parse(fs.readFileSync('/home/node/.openclaw/openclaw.json','utf8'));
 const user=fs.readFileSync(config.paths.workspaceDir+'/USER.md','utf8');
 const learned=user.slice(user.indexOf('## Learned')).trim();
 const journal=await jsonl(config.paths.bucketDir).readAll(['journal']);
 const alerts=journal.filter(row=>row.type==='alert_sent'&&!row.suppressed&&!row.superseded);
 const duplicateAlerts=alerts.length-new Set(alerts.map(row=>row.key)).size;
 const freeze={runtime:config,model:oc.agents.defaults.model,modelParams:oc.agents.defaults.models,providers:Object.fromEntries(Object.entries(oc.models.providers).map(([key,p])=>[key,{baseUrl:p.baseUrl,api:p.api,models:p.models}])),tools:oc.tools};
 console.log('A3_V1_HEALTH='+JSON.stringify({ts:new Date().toISOString(),tools:tools.toolAccess.tools.filter(t=>t.status==='available').map(t=>t.name??t.id),jobs:jobs.jobs.map(j=>({name:j.name,enabled:j.enabled,kind:j.payload?.kind})),channels,duplicate_alerts:duplicateAlerts,learned_sha256:hash(learned),configuration_sha256:hash(JSON.stringify(freeze)),no_fault:!fs.existsSync(config.paths.flagFile),no_replay:config.paths.clockFile===null,primary:oc.agents.defaults.model,jev_disabled:config.jev.gatePassed===false}));
} finally {client.close()}
A3_ATTEMPT_HEALTH`;
  mkdirSync(paths.privateDir,{recursive:true});mkdirSync(paths.evidenceDir,{recursive:true});
  const output = onInstance(script, 180000);
  const line = output.split(/\r?\n/).find(line => line.startsWith('A3_V1_HEALTH='));
  if (!line) throw Error('No deployed health receipt');
  const actual = JSON.parse(line.slice('A3_V1_HEALTH='.length));
  writeFileSync(join(paths.privateDir,`health-${label}-private.json`), JSON.stringify(actual, null, 2));
  const before = priorMemory ? '' : readFileSync(join(paths.privateDir,'user-before.md'), 'utf8');
  const learned = before.slice(before.indexOf('## Learned')).trim();
  const expectedLearned = priorMemory ?? createHash('sha256').update(learned).digest('hex');
  const freezeFile = join(paths.privateDir,'frozen-configuration.txt');
  const telegram = actual.channels.channelAccounts?.telegram ?? [];
  const checks = {
    tools: actual.tools.length === 11,
    jobs: actual.jobs.filter((j: any) => j.enabled && j.kind === 'command').map((j: any) => j.name).sort().join(',') === 'briefing,logexport,poll,recap,snapshot',
    owner_memory: actual.learned_sha256 === expectedLearned,
    no_fault: actual.no_fault, no_replay: actual.no_replay, jev_disabled: actual.jev_disabled,
    telegram: telegram.length === 1 && telegram[0].running === true && telegram[0].probe?.ok === true,
    configuration: !existsSync(freezeFile) || readFileSync(freezeFile, 'utf8').trim() === actual.configuration_sha256,
    no_duplicate_alerts: actual.duplicate_alerts === 0,
  };
  const result = { ts: actual.ts, checks, learned_sha256: actual.learned_sha256, configuration_sha256: actual.configuration_sha256, status: Object.values(checks).every(Boolean) ? 'PASS' : 'FAIL' };
  writeFileSync(join(paths.evidenceDir,paths.prefix+label+'.json'), JSON.stringify(result, null, 2) + '\n');
  if (result.status !== 'PASS') throw Error('Deployed restored-state check failed; inspect its saved receipt');
  if (!existsSync(freezeFile)) writeFileSync(freezeFile, actual.configuration_sha256 + '\n');
  return result;
}
