import {randomUUID} from 'node:crypto';
import {onInstance,parseAgentResult} from './live-agent.ts';

// Use the gateway RPC directly so a live check does not load a second OpenClaw runtime.
export function gatewayAgentScript(message:string,sessionKey:string,thinking?:string) {
  if(!/^agent:main:[a-zA-Z0-9:_-]+$/.test(sessionKey))throw Error('Invalid check session');
  if(thinking!==undefined&&!['off','low','medium','high'].includes(thinking))throw Error('Invalid thinking level');
  const params={agentId:'main',sessionKey,message,...(thinking?{thinking}:{}),deliver:false,timeout:300,idempotencyKey:randomUUID()};
  return `node --input-type=module <<'A3_GATEWAY_TURN'\n`+String.raw`
import fs from 'node:fs';import {randomUUID} from 'node:crypto';
const password=process.env.OPENCLAW_GATEWAY_PASSWORD??fs.readFileSync('/proc/1/environ','utf8').split('\0').find(v=>v.startsWith('GATEWAY_PASSWORD='))?.slice('GATEWAY_PASSWORD='.length);
if(!password)throw Error('Gateway password unavailable');
const params=JSON.parse(Buffer.from(PARAMS,'base64').toString('utf8'));
const socket=new WebSocket('ws://127.0.0.1:18789');const connectId=randomUUID(),turnId=randomUUID();let accepted;
await new Promise((resolve,reject)=>{
 const timer=setTimeout(()=>{if(accepted)socket.send(JSON.stringify({type:'req',id:randomUUID(),method:'chat.abort',params:{sessionKey:params.sessionKey,runId:accepted.runId}}));reject(Error('Gateway turn deadline'));},330000);
 const fail=error=>{clearTimeout(timer);reject(error)};
 socket.addEventListener('error',()=>fail(Error('Gateway transport failed')));
 socket.addEventListener('close',()=>fail(Error('Gateway closed before final response')));
 socket.addEventListener('message',event=>{
  try{
   const frame=JSON.parse(String(event.data));
   if(frame.type==='event'&&frame.event==='connect.challenge')socket.send(JSON.stringify({type:'req',id:connectId,method:'connect',params:{minProtocol:4,maxProtocol:4,client:{id:'cli',version:'phase6-pre-run',platform:process.platform,mode:'cli'},role:'operator',scopes:['operator.admin','operator.read','operator.write'],caps:[],auth:{password}}}));
   if(frame.type!=='res')return;
   if(frame.id===connectId){if(!frame.ok)throw Error('Gateway authentication refused');socket.send(JSON.stringify({type:'req',id:turnId,method:'agent',params}));}
   if(frame.id!==turnId)return;
   if(!frame.ok)throw Error('Agent RPC refused: '+String(frame.error?.code));
   if(frame.payload?.status==='accepted'){accepted=frame.payload;return;}
   if(frame.payload?.status!=='ok'||!frame.payload?.result?.payloads?.some(p=>typeof p.text==='string'&&p.text.trim()))throw Error('No completed agent reply');
   clearTimeout(timer);console.log('A3_AGENT_RESULT='+JSON.stringify(frame.payload));resolve();
  }catch(error){fail(error)}
 });
}).finally(()=>socket.close());
`.replace('PARAMS',JSON.stringify(Buffer.from(JSON.stringify(params)).toString('base64')))+'\nA3_GATEWAY_TURN';
}

export function gatewayAgentTurn(message:string,options:{sessionKey?:string;thinking?:string}={}) {
  const sessionKey=options.sessionKey??`agent:main:check-${randomUUID()}`;
  return {sessionKey,result:parseAgentResult(onInstance(gatewayAgentScript(message,sessionKey,options.thinking),390000))};
}
