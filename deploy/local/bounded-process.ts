import { env } from 'node:process';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

let deadline=Infinity;
export function commandDeadline(value:number) {const before=deadline;deadline=Math.min(before,value);return ()=>{deadline=before;};}
export function commandTimeout(maxMs:number) {
  const remaining=Math.min(maxMs,deadline-Date.now());
  if(remaining<=0)throw Error('Operation deadline exceeded');
  return Math.max(1,Math.floor(remaining));
}
export function boundedProcess(command:string,args:string[],maxMs=60000) {
  const timeout=commandTimeout(maxMs),began=Date.now();
  const environment={...env};delete environment.PYTHONHOME;delete environment.PYTHONPATH;
  const process=spawnSync('python',[fileURLToPath(new URL('./bounded-process.py',import.meta.url))],{
    env:environment,input:JSON.stringify({argv:[command,...args],timeout_ms:timeout}),encoding:'utf8',windowsHide:true,
    timeout:timeout+7000,maxBuffer:32*1024*1024,stdio:['pipe','pipe','pipe'],
  });
  if(process.error||process.status!==0)throw Error(`Helper transport failed after ${Date.now()-began}ms`);
  const result=JSON.parse(process.stdout);
  if(result.timed_out||result.status!==0) {
    const error:any=new Error(`Command ${result.timed_out?'timed out':'failed'} (exit ${result.status}, ${Date.now()-began}ms)`);
    error.code=result.timed_out?'COMMAND_TIMEOUT':'COMMAND_FAILED';error.exitCode=result.status;Object.defineProperty(error,'stderr',{value:result.stderr});Object.defineProperty(error,'stdout',{value:result.stdout});throw error;
  }
  return result.stdout as string;
}
