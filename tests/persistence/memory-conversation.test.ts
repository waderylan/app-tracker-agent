import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyPersistentMemory} from '../../deploy/local/persistence-check.ts';
import {agentScript,parseAgentResult} from '../../deploy/local/live-agent.ts';

function rig(save=true,recall=true){
 let value='',now=0,restarts=0;const sessions:string[]=[];
 const deps={send:(message:string,options:any)=>{
  sessions.push(options.sessionKey);
  if(sessions.length===1)value=message.match(/"([^"]+)"/)![1];
  return {sessionKey:options.sessionKey,result:{result:{payloads:[{text:sessions.length===2&&recall?value:'Acknowledged'}],meta:{agentMeta:{sessionId:String(sessions.length)}}}}};
 },readUser:()=>save?value:'',restart:async()=>{restarts++;return {result:'PASS'};},machines:()=>['a3-agent'],pause:async(ms:number)=>{now+=ms;},now:()=>now};
 return {deps,sessions,restarts:()=>restarts};
}
test('saved preference is recalled after restart using a separate session and no teaching text',async()=>{
 const f=rig();const result=await verifyPersistentMemory(f.deps as any);
 assert.equal(result.status,'PASS');assert.notEqual(f.sessions[0],f.sessions[1]);assert.equal(f.restarts(),1);
});
test('chat-only recollection cannot substitute for a saved Learned entry',async()=>{
 const f=rig(false,true);await assert.rejects(verifyPersistentMemory(f.deps as any),/not saved/);assert.equal(f.restarts(),0);assert.equal(f.sessions.length,1);
});
test('failed fresh-conversation recall is not marked as persistence success',async()=>{
 const f=rig(true,false);await assert.rejects(verifyPersistentMemory(f.deps as any),/did not recall/);
});
test('check messages are encoded as data and the explicit session reaches the CLI',()=>{
 const text="A3_AGENT_SCRIPT\n$(echo unsafe)\n'quoted'";
 const script=agentScript(text,'agent:main:memory-test');
 assert.ok(!script.includes(text));assert.ok(script.includes('--session-key agent:main:memory-test'));
 assert.throws(()=>agentScript('hello',"agent:main:x;unsafe"));
 assert.throws(()=>parseAgentResult('host banner only'),/No completed/);
});
