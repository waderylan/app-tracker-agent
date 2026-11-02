import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir,writeFile } from 'node:fs/promises';
const run=promisify(execFile);
export async function check(name:string) {
 await mkdir('evidence/checks',{recursive:true});
 let output:string;
 try {
  const r=await run(process.execPath,['--test',`tests/phase3/${name}.test.ts`],{encoding:'utf8',maxBuffer:8*1024*1024,windowsHide:true,env:{...process.env,NODE_NO_WARNINGS:'1'}});
  output=`Phase 3: ${name}; synthetic local fixtures only\n${r.stdout}\nPASS\n`;
 }catch(e:any){output=`${e.stdout ?? ''}${e.stderr ?? ''}\nFAIL\n`;await writeFile(`evidence/checks/${name}.txt`,output);throw new Error(output);}
 await writeFile(`evidence/checks/${name}.txt`,output);console.log(output);
}
for(const name of process.argv.slice(2))await check(name);

