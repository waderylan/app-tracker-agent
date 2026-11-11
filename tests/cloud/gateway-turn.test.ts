import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {gatewayAgentScript} from '../../deploy/local/gateway-turn.ts';
import {parseAgentResult} from '../../deploy/local/live-agent.ts';

function run(mode:string){
 const shell=gatewayAgentScript("$(echo unsafe)\n'quoted'",'agent:main:rpc-test');
 const code=shell.slice(shell.indexOf('\n')+1,shell.lastIndexOf('\nA3_GATEWAY_TURN'));
 const fake=`
const mode=${JSON.stringify(mode)};
const realTimeout=globalThis.setTimeout;
globalThis.setTimeout=(fn,ms)=>realTimeout(fn,ms===330000?30:ms);
globalThis.WebSocket=class extends EventTarget {
 constructor(){super();queueMicrotask(()=>this.emit({type:'event',event:'connect.challenge'}))}
 emit(frame){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(frame)}))}
 send(text){const req=JSON.parse(text);if(req.method==='connect')queueMicrotask(()=>this.emit({type:'res',id:req.id,ok:true,payload:{}}));
 if(req.method==='chat.abort')console.log('ABORT_CALLED');
 if(req.method==='agent'){queueMicrotask(()=>this.emit({type:'res',id:req.id,ok:true,payload:{status:'accepted',runId:'test-run'}}));
 if(mode!=='accepted-only')queueMicrotask(()=>this.emit({type:'res',id:req.id,ok:true,payload:{status:mode==='success'?'ok':'error',runId:'test-run',result:{payloads:[{text:'completed reply'}]}}}));}}
 close(){}
};
`;
 return spawnSync(process.execPath,['--input-type=module','-e',fake+code],{encoding:'utf8',timeout:5000,env:{...process.env,OPENCLAW_GATEWAY_PASSWORD:'synthetic-rpc-check-password'}});
}

test('gateway check waits beyond acceptance and preserves the completed result',()=>{
 const child=run('success');assert.equal(child.status,0,child.stderr);
 const result=parseAgentResult(child.stdout);assert.equal(result.status,'ok');assert.equal(result.runId,'test-run');assert.equal(result.result.payloads[0].text,'completed reply');
});
test('accepted-only and failed turns never become completed evidence',()=>{
 for(const mode of ['accepted-only','failed']){const child=run(mode);assert.notEqual(child.status,0);assert.throws(()=>parseAgentResult(child.stdout),/No completed/);if(mode==='accepted-only')assert.match(child.stdout,/ABORT_CALLED/);}
});
test('gateway request keeps shell text encoded and rejects unsafe session keys',()=>{
 assert.ok(!gatewayAgentScript('$(echo unsafe)','agent:main:test').includes('$(echo unsafe)'));
 assert.throws(()=>gatewayAgentScript('hello','agent:main:test;unsafe'));
});
