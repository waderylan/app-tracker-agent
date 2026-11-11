import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { pipelineJobs } from './jobs.ts';

export class GatewayRpcError extends Error {
  code: string;
  detailCode?: string;
  retryable?: boolean;
  constructor(error: any) {
    const code = typeof error?.code === 'string' && /^[A-Z_]+$/.test(error.code) ? error.code : 'UNKNOWN';
    super(`Gateway RPC rejected: ${code}`);
    this.code = code;
    this.detailCode = typeof error?.details?.code === 'string' && /^[A-Z0-9_]{1,120}$/.test(error.details.code) ? error.details.code : undefined;
    if (!this.detailCode && code === 'UNAVAILABLE' && typeof error?.message === 'string' && error.message.includes('SqliteWorkerAdmissionTimeoutError: SQLite host admission timed out; retry after transaction rollback: code=admission-timeout')) this.detailCode = 'SQLITE_ADMISSION_TIMEOUT';
    if (!this.detailCode && code === 'UNAVAILABLE' && typeof error?.message === 'string' && error.message.includes('SessionEntryChangedDuringReadError: Session entry changed during read')) this.detailCode = 'SESSION_ENTRY_CHANGED';
    this.retryable = typeof error?.retryable === 'boolean' ? error.retryable : undefined;
  }
}

type RegistrationOptions={deadline:number;signal:AbortSignal;onRetry:(job:string)=>Promise<void>};
export async function ensureMainSession(rpc:{request:(method:string,params:any)=>Promise<any>},options:RegistrationOptions) {
  while(true) {
    options.signal.throwIfAborted();
    if(Date.now()>=options.deadline)throw Error('Main session admission timed out');
    try {return await rpc.request('sessions.create',{key:'agent:main:main',agentId:'main'});}
    catch(error) {
      if(!(error instanceof GatewayRpcError)||error.retryable===false||!['SESSION_ENTRY_CHANGED','SQLITE_ADMISSION_TIMEOUT'].includes(error.detailCode ?? ''))throw error;
      await options.onRetry(error.detailCode!);
      await sleep(Math.min(5000,Math.max(0,options.deadline-Date.now())),undefined,{signal:options.signal});
    }
  }
}
async function ensureJobs(rpc: { request: (method: string, params: any) => Promise<any> }, jobs:{name:string;schedule:any;argv:string[]}[], options:RegistrationOptions) {
  for (const job of jobs) {
    while (true) {
      options.signal.throwIfAborted();
      if (Date.now() >= options.deadline) throw new Error('Maintenance registration timed out');
      try {
        await rpc.request('cron.add', { name: job.name, declarationKey: `a3:${job.name}`, schedule:job.schedule, sessionTarget: 'isolated', wakeMode: 'now', payload: { kind: 'command', argv:job.argv }, delivery: { mode: 'none' } });
        break;
      } catch (error) {
        if (!(error instanceof GatewayRpcError) || error.detailCode !== 'SQLITE_ADMISSION_TIMEOUT' || error.retryable === false) throw error;
        await options.onRetry(job.name);
        await sleep(Math.min(5000, Math.max(0, options.deadline - Date.now())), undefined, { signal: options.signal });
      }
    }
  }
}
export function ensureMaintenanceJobs(rpc:{request:(method:string,params:any)=>Promise<any>},options:RegistrationOptions) {
  return ensureJobs(rpc,['snapshot','logexport'].map(name=>({name,schedule:{kind:'every',everyMs:3600000},argv:[process.execPath,'/opt/a3/deploy/boot.ts',name]})),options);
}
export function ensurePipelineJobs(rpc:{request:(method:string,params:any)=>Promise<any>},options:RegistrationOptions) {
  return ensureJobs(rpc,pipelineJobs.map(job=>({...job,argv:[process.execPath,'/opt/a3/pipeline/run.ts',job.name,'--scheduled']})),options);
}

export async function connectGateway(password: string, url = 'ws://127.0.0.1:18789', timeoutMs = 120000) {
  const target = new URL(url);
  if (target.protocol !== 'ws:' || target.hostname !== '127.0.0.1' || target.username || target.password || !password) throw new Error('Gateway supervisor requires loopback and explicit credentials');
  const pending = new Map<string, { resolve: (value: any) => void; reject: (error: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  const socket = new WebSocket(target);
  let resolveReady: () => void, rejectReady: (error: Error) => void;
  const ready = new Promise<void>((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  const timer = setTimeout(() => fail(new Error('Gateway authentication timed out')), timeoutMs);
  function fail(error: Error) {
    clearTimeout(timer); rejectReady(error);
    for (const call of pending.values()) { clearTimeout(call.timer); call.reject(error); }
    pending.clear(); socket.close();
  }
  function request(method: string, params: any = {}) {
    return new Promise<any>((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) { reject(new Error('Gateway connection is closed')); return; }
      const id = randomUUID();
      const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Gateway RPC timed out: ${method}`)); }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      socket.send(JSON.stringify({ type: 'req', id, method, params }));
    });
  }
  let challenged = false;
  socket.addEventListener('message', event => {
    let frame: any;
    try { frame = JSON.parse(String(event.data)); } catch { fail(new Error('Invalid gateway response')); return; }
    if (frame.type === 'event' && frame.event === 'connect.challenge' && !challenged) {
      challenged = true;
      // Protocol 4 local CLI authentication uses the shared password; no device identity.
      void request('connect', { minProtocol: 4, maxProtocol: 4, client: { id: 'cli', version: 'phase1', platform: process.platform, mode: 'cli' }, role: 'operator', scopes: ['operator.admin', 'operator.read', 'operator.write', 'operator.approvals', 'operator.pairing'], caps: [], auth: { password } }).then(() => { clearTimeout(timer); resolveReady(); }, fail);
    } else if (frame.type === 'res') {
      const call = pending.get(frame.id);
      if (!call) return;
      pending.delete(frame.id); clearTimeout(call.timer);
      if (frame.ok === true) call.resolve(frame.payload);
      else call.reject(new GatewayRpcError(frame.error));
    }
  });
  socket.addEventListener('error', () => fail(new Error('Gateway transport failed')));
  socket.addEventListener('close', () => fail(new Error('Gateway connection closed')));
  await ready;
  return { request, close: () => { fail(new Error('Gateway supervisor disconnected')); } };
}
