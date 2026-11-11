import { mkdirSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { gcloud } from './gcloud.ts';
import { plannedRestart } from './planned-restart.ts';
import { root, sleep, sendAgentTurn, tailscaleExecutable } from './live-agent.ts';

const user = () => gcloud('storage','cat','gs://csci-599-hw3-agent-state/workspace/USER.md','--project=csci-599-hw3');
const agentNames = () => Object.values<any>(JSON.parse(execFileSync(tailscaleExecutable(),['status','--json'],{encoding:'utf8'})).Peer).filter(peer=>peer.HostName==='a3-agent'&&peer.Online).map(peer=>peer.HostName);
const defaults = { send: sendAgentTurn, readUser: user, restart: () => plannedRestart('persistence-test'), machines: agentNames, pause: sleep, now: Date.now };

export async function verifyPersistentMemory(deps = defaults) {
  const value = 'Regards, ' + [...randomBytes(6)].map(byte=>String.fromCharCode(65+byte%26)).join('');
  const teachSession = `agent:main:memory-teach-${randomUUID()}`, recallSession = `agent:main:memory-recall-${randomUUID()}`;
  const before = deps.machines();
  if (before.length !== 1 || deps.readUser().includes(value)) throw Error('Invalid memory-test baseline');
  const taught = deps.send(`Remember my preferred email sign-off is "${value}". Save this preference with kb_propose.`, {sessionKey:teachSession});
  const deadline = deps.now()+20*60000;
  while (!deps.readUser().includes(value) && deps.now()<deadline) await deps.pause(30000);
  if (!deps.readUser().includes(value)) throw Error('Preference was not saved; restart/recall not attempted');
  const restart = await deps.restart();
  if (restart.result !== 'PASS' || !deps.readUser().includes(value)) throw Error('Saved preference did not survive restart');
  const recalled = deps.send('Which email sign-off do I prefer? Reply with just the saved sign-off.', {sessionKey:recallSession});
  const teachBody = taught.result.result ?? taught.result, recallBody = recalled.result.result ?? recalled.result;
  const text = (recallBody.payloads ?? []).map((p:any)=>p.text ?? '').join('\n');
  const taughtId = teachBody.meta?.agentMeta?.sessionId, recalledId = recallBody.meta?.agentMeta?.sessionId;
  if (taught.sessionKey !== teachSession || recalled.sessionKey !== recallSession || taughtId && recalledId && taughtId === recalledId) throw Error('Recall reused the teaching conversation');
  if (!text.includes(value)) throw Error('Separate conversation did not recall the saved preference');
  if (JSON.stringify(before)!==JSON.stringify(deps.machines())) throw Error('Agent machine identity changed');
  return {ts:new Date(deps.now()).toISOString(),status:'PASS',value,teach_session:teachSession,recall_session:recallSession,teach_session_id:taughtId,recall_session_id:recalledId,saved_before_restart:true,saved_after_restart:true,recalled:true,restart};
}

export async function persistenceCheck() {
  const output = join(root,'evidence/persistence/restart-test.txt');
  mkdirSync(join(root,'evidence/persistence'),{recursive:true});
  const original = join(root,'evidence/persistence/restart-test-before-fixes.txt');
  if (existsSync(output) && !existsSync(original)) copyFileSync(output,original);
  try {
    const result = await verifyPersistentMemory();
    writeFileSync(output,JSON.stringify(result,null,2)+'\nPASS\n');
    console.log(JSON.stringify(result));
    return result;
  } catch(error:any) {
    writeFileSync(output,JSON.stringify({ts:new Date().toISOString(),status:'FAIL',error:error.message},null,2)+'\nFAIL\n');
    throw error;
  }
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\','/')}`).href) persistenceCheck().catch(error=>{console.error(error.message);process.exitCode=1;});
