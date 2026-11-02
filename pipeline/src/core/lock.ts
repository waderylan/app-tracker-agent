import { open, readFile, mkdir, unlink, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

function alive(pid:number):boolean {try {process.kill(pid,0);return true;}catch(error:any){return error.code==='EPERM';}}
export async function acquirePollLock(stateDir:string, now:Date, staleMinutes=15) {
  await mkdir(stateDir,{recursive:true});
  const path=join(stateDir,'poll.lock'), token=randomUUID();
  for (let attempt=0;attempt<2;attempt++) {
    try {
      const handle=await open(path,'wx',0o600);
      await handle.writeFile(JSON.stringify({token,pid:process.pid,ts:now.toISOString()}));await handle.close();
      return {
        async assertOwned() {const current=JSON.parse(await readFile(path,'utf8'));if(current.token!==token)throw new Error('Poll lock ownership lost');},
        async release() {try{if(JSON.parse(await readFile(path,'utf8')).token===token)await unlink(path);}catch(error:any){if(error.code!=='ENOENT')throw error;}},
      };
    } catch(error:any) {
      if (error.code!=='EEXIST') throw error;
      let current:any;
      try {current=JSON.parse(await readFile(path,'utf8'));}catch(error:any){if(error.code==='ENOENT')continue;return null;}
      if (!Number.isFinite(Date.parse(current.ts)) || now.getTime()-Date.parse(current.ts)<staleMinutes*60000 || !Number.isInteger(current.pid) || alive(current.pid)) return null;
      try {await unlink(path);}catch(error:any){if(error.code!=='ENOENT')throw error;}
    }
  }
  return null;
}
export async function recordSkippedRun(stateDir:string,runId:string) {
  const dir=join(stateDir,'poll-skips');await mkdir(dir,{recursive:true});await (await open(join(dir,`${runId}.json`),'wx',0o600)).close();
}
export async function skippedRuns(stateDir:string):Promise<string[]> {
  const dir=join(stateDir,'poll-skips');try{return (await readdir(dir)).filter(name=>/^[a-f0-9-]+\.json$/.test(name)).map(name=>join(dir,name));}catch(error:any){if(error.code==='ENOENT')return [];throw error;}
}
