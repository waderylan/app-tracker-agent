// Restart test for persistent memory (PRODUCT_SPEC 9.5; assignment: write a harmless memory,
// restart the instance, retrieve it).
//
//   node deploy/local/persistence-check.ts
//
// 1. Tell the deployed agent a harmless preference (sign-off "Cheers"). The agent calls
//    kb_propose; the next poll folds it into the Learned section of USER.md in the bucket.
// 2. Wait for that entry to appear in the bucket's USER.md.
// 3. Run one planned clean restart (deploy/local/planned-restart.ts).
// 4. Ask in a new conversation which sign-off the user prefers; the reply must contain "Cheers".
// 5. Confirm the Tailscale machine kept its name across the restart.
//
// Run outside the 48-hour window. Evidence: evidence/persistence/restart-test.txt.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gcloud } from './gcloud.ts';
import { plannedRestart } from './planned-restart.ts';
import { root, sleep, sendOnInstance } from './live-agent.ts';
import { execFileSync } from 'node:child_process';

const BUCKET = 'gs://csci-599-hw3-agent-state';
const FACT = 'Cheers, William';
const learnedEntry = () => { try { return gcloud('storage', 'cat', `${BUCKET}/workspace/USER.md`, '--project=csci-599-hw3').includes('Cheers'); } catch { return false; } };
const machines = () => JSON.parse(execFileSync('tailscale', ['status', '--json'], { encoding: 'utf8' })).Peer;
const agentNames = () => Object.values<any>(machines()).filter(peer => /^a3-agent/.test(peer.HostName) && peer.Online).map(peer => peer.HostName).sort();

export async function persistenceCheck() {
  const log: string[] = [];
  const note = (line: string) => { log.push(line); console.log(line); };
  const before = agentNames();
  note(`UTC ${new Date().toISOString()}: online agent machines before: ${before.join(', ')}`);

  sendOnInstance(`Remember that my preferred sign-off is "${FACT}".`);
  note('taught the preference: sign-off Cheers, William');
  for (let waited = 0; waited < 20 * 60000 && !learnedEntry(); waited += 30000) await sleep(30000);
  if (!learnedEntry()) throw new Error('The preference did not reach USER.md within 20 minutes');
  note(`UTC ${new Date().toISOString()}: Learned entry present in bucket USER.md`);

  const restart = await plannedRestart('persistence-test');
  note(`restart ${restart.result}: old boot ${restart.old_boot_id}, new boot ${restart.new_boot_id}, state_restored ${restart.state_restored}`);
  await sleep(60000);

  const reply = sendOnInstance('Which sign-off do I prefer for emails? Reply with just the sign-off.');
  const recalled = reply.includes('Cheers');
  note(`new conversation recalls the preference: ${recalled}`);
  const after = agentNames();
  note(`online agent machines after: ${after.join(', ')}`);
  const sameMachine = JSON.stringify(before) === JSON.stringify(after);

  const status = restart.result === 'PASS' && recalled && sameMachine ? 'PASS' : 'FAIL';
  note(status);
  mkdirSync(join(root, 'evidence/persistence'), { recursive: true });
  writeFileSync(join(root, 'evidence/persistence/restart-test.txt'), log.join('\n') + '\n');
  if (status !== 'PASS') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) persistenceCheck().catch(error => { console.error(error.message); process.exitCode = 1; });
