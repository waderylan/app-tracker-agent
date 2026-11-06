import { mkdir,readFile,copyFile,readdir,writeFile,rename,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { COMMAND_NAMES } from '../plugin/command-names.ts';

export async function bootstrapWorkspace(workspaceDir:string,seedDir:string,skillsDir:string) {
  await mkdir(workspaceDir,{recursive:true});
  const learned=/^## Learned[ \t]*\r?\n[\s\S]*?(?=^## |$(?![\s\S]))/m;
  for(const name of ['SOUL','USER','IDENTITY']) {
    const source=join(seedDir,name+'.md'),target=join(workspaceDir,name+'.md');
    try {await copyFile(source,target,1);continue;}
    catch(error:any){if(error.code!=='EEXIST')throw error;}
    const existing=await readFile(target,'utf8');
    let replacement=name==='SOUL'?existing.replace(/\/(approve|reject)\b/g,(_,command)=>'/'+COMMAND_NAMES[command]):existing;
    const preserved=name==='USER'?existing.match(learned)?.[0]:undefined;
    const remainder=preserved?existing.replace(learned,''):existing;
    if(remainder.trim()==='# '+name) {
      replacement=await readFile(source,'utf8');
      if(preserved)replacement=learned.test(replacement)?replacement.replace(learned,()=>preserved):replacement.trimEnd()+'\n\n'+preserved;
    }
    if(replacement===existing)continue;
    const temporary=target+'.'+randomUUID()+'.tmp';
    try{await writeFile(temporary,replacement,{mode:0o600});await rename(temporary,target);}
    finally{await rm(temporary,{force:true});}
  }
  for(const dir of await readdir(skillsDir,{withFileTypes:true}))if(dir.isDirectory()) {
    await mkdir(join(workspaceDir,'skills',dir.name),{recursive:true});
    await copyFile(join(skillsDir,dir.name,'SKILL.md'),join(workspaceDir,'skills',dir.name,'SKILL.md'));
  }
}
