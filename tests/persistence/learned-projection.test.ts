import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {writeLearned,learnedPreferences} from '../../pipeline/src/core/kb.ts';

const row=(kb_id:string,key:string,value:string)=>({type:'kb_written',kb_id,key,value});
test('agent context shows one current scalar override without dropping additive preferences or history',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'a3-preference-projection-')),file=join(directory,'USER.md');
 try{
  await writeFile(file,'# USER\nOwner profile stays here.\n\n## Preferences\n- signoff: Best, William\n\n## Learned\n');
  const journal=[row('old','signoff','Regards, OLD'),row('role1','role_focus','applied_ai'),row('new','signoff','Regards, NEW'),row('role2','role_focus','forward_deployed')];
  await writeLearned(file,journal);const text=await readFile(file,'utf8'),learned=text.split('## Learned')[1];
  assert.match(learned,/override.*seed/i);assert.match(learned,/\[new\] signoff: "Regards, NEW"/);assert.doesNotMatch(learned,/Regards, OLD/);
  assert.match(learned,/applied_ai/);assert.match(learned,/forward_deployed/);assert.match(text,/Owner profile stays here/);assert.match(text,/- signoff: Best, William/);
  assert.equal(learnedPreferences(journal).size,4);
 }finally{await rm(directory,{recursive:true,force:true});}
});

test('forgetting the current scalar reveals its prior active value, then falls back to the seed',async()=>{
 const directory=await mkdtemp(join(tmpdir(),'a3-preference-forget-')),file=join(directory,'USER.md');
 try{
  await writeFile(file,'# USER\n\n## Preferences\n- signoff: Best, William\n\n## Learned\n');
  const journal=[row('old','signoff','Regards, OLD'),row('new','signoff','Regards, NEW')];
  await writeLearned(file,journal);journal.push({type:'kb_removed',kb_id:'new',key:'signoff',value:'Regards, NEW'});
  await writeLearned(file,journal);let text=await readFile(file,'utf8');assert.match(text,/Regards, OLD/);assert.doesNotMatch(text,/Regards, NEW/);
  journal.push({type:'kb_removed',kb_id:'old',key:'signoff',value:'Regards, OLD'});await writeLearned(file,journal);text=await readFile(file,'utf8');
  assert.doesNotMatch(text,/Regards, (OLD|NEW)/);assert.match(text,/- signoff: Best, William/);
 }finally{await rm(directory,{recursive:true,force:true});}
});
