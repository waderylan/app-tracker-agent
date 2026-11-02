import { open, readFile, mkdir, unlink, readdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

function alive(pid:number):boolean {try {process.kill(pid,0);return true;}catch(error:any){return error.code==='EPERM';}}
export async function acquirePollLock(stateDir:string, now:Date, staleMinutes=15) {
  await mkdir(stateDir,{recursive:true});
  const path=join(stateDir,'poll.lock'), token=randomUUID();
  const guard=new DatabaseSync(join(stateDir,'poll-lock.sqlite'));
  try {guard.exec('PRAGMA busy_timeout=0; BEGIN IMMEDIATE');}
  catch(error:any){guard.close();if(/database is (?:locked|busy)/i.test(error.message))return null;throw error;}
  let held=false,temp:string|undefined;
  try {
    let current:any;
    try {current=JSON.parse(await readFile(path,'utf8'));}catch(error:any){if(error.code!=='ENOENT'){if(error instanceof SyntaxError)return null;throw error;}}
    if(current) {
      if (!Number.isFinite(Date.parse(current.ts)) || now.getTime()-Date.parse(current.ts)<staleMinutes*60000 || !Number.isInteger(current.pid) || alive(current.pid)) return null;
      await unlink(path);
    }
    for(const name of await readdir(stateDir))if(/^poll\.lock\.[a-f0-9-]+\.tmp$/.test(name))await unlink(join(stateDir,name));
    temp=`${path}.${token}.tmp`;
    const handle=await open(temp,'wx',0o600);
    try {await handle.writeFile(JSON.stringify({token,pid:process.pid,ts:now.toISOString()}));}finally{await handle.close();}
    await rename(temp,path);held=true;
    return {
      async assertOwned() {const current=JSON.parse(await readFile(path,'utf8'));if(current.token!==token)throw new Error('Poll lock ownership lost');},
      async release() {
        try {try{if(JSON.parse(await readFile(path,'utf8')).token===token)await unlink(path);}catch(error:any){if(error.code!=='ENOENT')throw error;}}
        finally{guard.exec('ROLLBACK');guard.close();}
      },
    };
  } finally {
    if(!held){try{if(temp)await unlink(temp);}catch(error:any){if(error.code!=='ENOENT')throw error;}finally{guard.exec('ROLLBACK');guard.close();}}
  }
}
export async function recordSkippedRun(stateDir:string,runId:string) {
  const dir=join(stateDir,'poll-skips');await mkdir(dir,{recursive:true});await (await open(join(dir,`${runId}.json`),'wx',0o600)).close();
}
export async function skippedRuns(stateDir:string):Promise<string[]> {
  const dir=join(stateDir,'poll-skips');try{return (await readdir(dir)).filter(name=>/^[a-f0-9-]+\.json$/.test(name)).map(name=>join(dir,name));}catch(error:any){if(error.code==='ENOENT')return [];throw error;}
}
