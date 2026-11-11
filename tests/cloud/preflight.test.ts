import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyPrimaryTurn,verifyLatestPoll} from '../../deploy/local/preflight.ts';

test('only a completed intended-model reply without failed attempts proves cloud health',()=>{
 const turn={sessionKey:'fresh',result:{status:'ok',runId:'request',result:{payloads:[{text:'Four.'}],meta:{agentMeta:{provider:'openai',model:'gpt-5.6-sol'},executionTrace:{fallbackUsed:false,attempts:[{result:'success'}]}}}}};
 assert.match(verifyPrimaryTurn(turn),/request/);
 for(const change of [t=>t.result.status='error',t=>t.result.result.meta.agentMeta.model='gpt-5.6-luna',t=>t.result.result.meta.agentMeta.provider='ollama',t=>t.result.result.meta.executionTrace.fallbackUsed=true,t=>t.result.result.meta.executionTrace.attempts[0].result='failed',t=>t.result.result.payloads=[]]){
  const altered=structuredClone(turn);change(altered);assert.throws(()=>verifyPrimaryTurn(altered));
 }
 assert.throws(()=>verifyPrimaryTurn({result:{route:'cloud',ok:true}}));
});
test('future seed rows cannot hide source failure and stale polls fail',()=>{
 const now=Date.parse('2026-11-10T12:00:00Z');
 const good={type:'poll_summary',ts:'2026-11-10T11:55:00Z',active_flags:[]};
 assert.match(verifyLatestPoll([good],now),/11:55/);
 assert.throws(()=>verifyLatestPoll([{...good,active_flags:['mail_source_failure']},{...good,ts:'2026-11-10T13:00:00Z'}],now),/mail_source_failure/);
 assert.throws(()=>verifyLatestPoll([{...good,ts:'2026-11-10T11:00:00Z'}],now),/25 minutes/);
 assert.throws(()=>verifyLatestPoll([],now));
});
