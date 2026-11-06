import { fixture } from '../tests/phase3/fixture.ts';
import { mkdir,writeFile } from 'node:fs/promises';
export async function attended() {
 const f=await fixture();
 try {
  const record=(await f.tool('jobs_list'))[0];
  const a=await f.tool('email_draft',{record_id:record.id,to:f.config.allowlist[0],subject:'Synthetic Phase 3 acceptance',body:'Synthetic test reply. Best, William'});
  const nonowner=await f.command('approve',a.action_id,{senderId:'1000000002'});
  const owner=await f.command('approve',a.action_id),repeat=await f.command('approve',a.action_id);
  if(!nonowner.includes('refused')||!owner.startsWith('Sent')||!repeat.includes('Already')||f.effects.length!==1)throw new Error('Attended flow dry-run failed');
  const calendar=await f.tool('calendar_propose',{record_id:record.id,title:'Fable synthetic acceptance',start:'2026-11-05T18:00:00Z',end:'2026-11-05T19:00:00Z'});
  if(!(await f.command('reject',calendar.action_id)).startsWith('Rejected'))throw new Error('Calendar rejection dry-run failed');
  const output=[
   'Phase 3 attended-check preparation; DRY RUN ONLY',
   'Prerequisites for future live check: separate authorization for Phase 3 deployment and real test-account writes; working gog v0.47.1 and account/calendar runtime environment; two allowed Telegram IDs, only the owner in approverIds.',
   '1. Process a new synthetic application email. Ask for its redacted text and an allowlisted reply. Inspect the complete restored owner notice.',
   '2. The reader account issues /pending then /jobapprove <new-id>. Confirm refusal and zero mailbox delivery.',
   '3. The owner issues /jobapprove <new-id>. Confirm exactly one delivery in test account 2. Repeat the command and confirm already handled and no second delivery.',
   '4. Ask for another draft. Reject it with /jobreject <new-id>. Confirm no delivery.',
   '5. Propose a future synthetic calendar event in an empty slot. Add a conflict only under separate write authorization, then confirm approval refuses. Use a new clear-slot proposal for a single approved creation and verify repeat refusal.',
   '6. Exercise /jobstatus and /forget from the reader and owner. Only owner actions may be folded by the next poll.',
   'Dry-run evidence: registered handlers, non-approver refusal, one recording-sink effect, repeated approval consumed, calendar rejected.',
   'No live account identity, real mail send, calendar write, Telegram delivery or deployment performed.',
   'PASS'
  ].join('\n')+'\n';
  await mkdir('evidence/checks',{recursive:true});await writeFile('evidence/checks/phase3-attended-dry-run.txt',output);console.log(output);
 }finally{await f.close();}
}
