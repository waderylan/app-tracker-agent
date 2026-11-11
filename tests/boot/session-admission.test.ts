import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ensureMainSession,GatewayRpcError} from '../../deploy/gateway.ts';
const conflict=()=>new GatewayRpcError({code:'UNAVAILABLE',message:'SessionEntryChangedDuringReadError: Session entry changed during read'});
test('an orphan-recovery conflict retries the same main identity then succeeds',async()=>{
 const calls:any[]=[],retries:string[]=[];
 const result=await ensureMainSession({request:async(method,params)=>{calls.push({method,params});if(calls.length===1)throw conflict();return {sessionId:'restored-main'};}},{deadline:Date.now()+10000,signal:new AbortController().signal,onRetry:async reason=>{retries.push(reason);}});
 assert.equal(result.sessionId,'restored-main');assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);assert.deepEqual(retries,['SESSION_ENTRY_CHANGED']);
});
test('permission failures and explicitly non-retryable conflicts are not retried',async()=>{
 for(const error of [new GatewayRpcError({code:'FORBIDDEN'}),new GatewayRpcError({code:'UNAVAILABLE',retryable:false,message:'SessionEntryChangedDuringReadError: Session entry changed during read'})]){
  let calls=0;await assert.rejects(ensureMainSession({request:async()=>{calls++;throw error;}},{deadline:Date.now()+10000,signal:new AbortController().signal,onRetry:async()=>{throw Error('must not retry');}}));assert.equal(calls,1);
 }
});
test('repeated admission conflict stops at the startup deadline and cancellation stops immediately',async()=>{
 let calls=0;const rpc={request:async()=>{calls++;throw conflict();}};
 await assert.rejects(ensureMainSession(rpc,{deadline:Date.now()+30,signal:new AbortController().signal,onRetry:async()=>{}}),/timed out/);assert.equal(calls,1);
 await assert.rejects(ensureMainSession(rpc,{deadline:Date.now()+10000,signal:AbortSignal.abort(),onRetry:async()=>{}}));assert.equal(calls,1);
});
