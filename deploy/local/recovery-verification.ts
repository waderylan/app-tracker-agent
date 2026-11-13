import { commandDeadline } from './bounded-process.ts';
import { randomUUID } from 'node:crypto';

export async function verifyRecovery(steps:{name:string;run:()=>any}[],save:(receipt:any)=>void,now=()=>new Date().toISOString(),timeoutMs=30*60000) {
  const receipt:any={attempt_id:randomUUID(),started_at:now(),status:'RUNNING',stages:[]};save(receipt);
  const deadline=Date.now()+timeoutMs,release=commandDeadline(deadline);
  try {
    for(const step of steps) {
      const stage:any={name:step.name,started_at:now(),status:'RUNNING'};receipt.stages.push(stage);save(receipt);
      let timer:ReturnType<typeof setTimeout>|undefined;
      try {stage.detail=await Promise.race([Promise.resolve().then(step.run),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Verification deadline exceeded')),Math.max(1,deadline-Date.now()));})]);stage.status='PASS';}
      catch(error:any) {stage.status='FAIL';stage.error={code:error.code ?? 'CHECK_FAILED',http_status:error.httpStatus ?? null,name:error.name};throw error;}
      finally {if(timer)clearTimeout(timer);stage.completed_at=now();save(receipt);}
    }
    receipt.status='PASS';return receipt;
  } catch(error) {receipt.status='FAIL';throw error;}
  finally {release();receipt.completed_at=now();save(receipt);}
}
