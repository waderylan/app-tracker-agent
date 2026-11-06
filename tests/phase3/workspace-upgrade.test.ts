import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,readFile,writeFile,mkdir,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { bootstrapWorkspace } from '../../deploy/workspace.ts';

test('Phase 1 placeholders upgrade to current rules/persona while Learned data survives repeated boots',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'p3-upgrade-')),seed=resolve('workspace'),skills=resolve('skills');
 try{
  const learned='## Learned\n\n- [k12345] tone: "warm"\n';
  await writeFile(join(dir,'SOUL.md'),'# SOUL\r\n');
  await writeFile(join(dir,'USER.md'),'# USER\n\n'+learned);
  await bootstrapWorkspace(dir,seed,skills);
  assert.equal(await readFile(join(dir,'SOUL.md'),'utf8'),await readFile(join(seed,'SOUL.md'),'utf8'));
  const profile=await readFile(join(dir,'USER.md'),'utf8');
  assert.match(profile,/William Ryan/);assert.match(profile,/## Profile/);assert.ok(profile.includes(learned));
  assert.equal(await readFile(join(dir,'IDENTITY.md'),'utf8'),await readFile(join(seed,'IDENTITY.md'),'utf8'));
  await bootstrapWorkspace(dir,seed,skills);assert.equal(await readFile(join(dir,'USER.md'),'utf8'),profile);
  const customSoul='# SOUL\n\nOwner-edited rules.\n',customUser=profile+'\n## Owner notes\n\nKeep these.\n';
  await writeFile(join(dir,'SOUL.md'),customSoul);await writeFile(join(dir,'USER.md'),customUser);
  await bootstrapWorkspace(dir,seed,skills);
  assert.equal(await readFile(join(dir,'SOUL.md'),'utf8'),customSoul);
  assert.equal(await readFile(join(dir,'USER.md'),'utf8'),customUser);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('fresh workspaces and the original heading-only USER placeholder receive the seed profile',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'p3-fresh-'));
 try{
  await mkdir(join(dir,'old'));await writeFile(join(dir,'old','USER.md'),'# USER\n');
  for(const destination of [join(dir,'fresh'),join(dir,'old')]) {
   await bootstrapWorkspace(destination,resolve('workspace'),resolve('skills'));
   assert.equal(await readFile(join(destination,'USER.md'),'utf8'),await readFile('workspace/USER.md','utf8'));
   assert.match(await readFile(join(destination,'skills/email/SKILL.md'),'utf8'),/untrusted data/);
  }
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('existing approval instructions migrate without replacing owner rules or Learned memory',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'p6-commands-'));
 try{
  const soul='# SOUL\nOwner rule: keep messages short. Use /approve <id> or /reject <id>.\n';
  const user='# USER\nOwner profile stays here.\n\n## Learned\nOwner preference stays here.\n';
  await writeFile(join(dir,'SOUL.md'),soul);await writeFile(join(dir,'USER.md'),user);
  await bootstrapWorkspace(dir,resolve('workspace'),resolve('skills'));
  const expected=soul.replace('/approve','/jobapprove').replace('/reject','/jobreject');
  assert.equal(await readFile(join(dir,'SOUL.md'),'utf8'),expected);
  assert.equal(await readFile(join(dir,'USER.md'),'utf8'),user);
  await bootstrapWorkspace(dir,resolve('workspace'),resolve('skills'));
  assert.equal(await readFile(join(dir,'SOUL.md'),'utf8'),expected);
 }finally{await rm(dir,{recursive:true,force:true});}
});
