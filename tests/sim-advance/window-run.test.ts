import { test } from 'node:test';
import assert from 'node:assert/strict';
import { windowPaths, seedWindow } from '../../deploy/local/seed-window.ts';

test('placements use separate state, mirror and clock paths and resume canonically', () => {
 const a=windowPaths('2026-11-10T06:30:00Z'),b=windowPaths('2026-11-11T06:30:00Z');
 assert.notEqual(a.state,b.state); assert.notEqual(a.mirror,b.mirror); assert.notEqual(a.clock,b.clock);
 assert.deepEqual(a,windowPaths('2026-11-10T06:30:00.000Z'));
 assert.throws(()=>windowPaths('not-a-time'));
});
test('bad input or mismatched existing state cannot stop the instance',async()=>{
 let stopped=false;
 await assert.rejects(seedWindow('2026-11-11T06:30:00Z',{prepare:async()=>{throw Error('Run configuration changed');},restart:async()=>{stopped=true;},seed(){},upload(){}} as any),/configuration changed/);
 assert.equal(stopped,false);
});
test('seed and upload failures are propagated and never reported complete',async()=>{
 for(const failing of ['seed','upload']){
 const calls:string[]=[];
 await assert.rejects(seedWindow('2026-11-11T06:30:00Z',{prepare:async()=>{calls.push('prepare');},restart:async(_n:any,fn:any)=>{calls.push('stop');await fn();calls.push('start');},seed(){calls.push('seed');if(failing==='seed')throw Error('seed failed');},upload(){calls.push('upload');if(failing==='upload')throw Error('upload failed');}} as any),/failed/);
 assert.equal(calls.includes('start'),false);assert.deepEqual(calls.slice(0,3),['prepare','stop','seed']);
 }
});
