import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,readFile,mkdir,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ensureMaintenanceJobs,ensurePipelineJobs } from '../../deploy/gateway.ts';
import { reportDue } from '../../deploy/jobs.ts';
import { fixtureMail,classification,extraction } from '../fixtures/phase2/models.ts';
const run=promisify(execFile);
test('five stable declarations converge with command-only payloads, explicit timezone and bounded report slots',async()=>{
 const jobs=new Map(),rpc={async request(method:string,params:any){assert.equal(method,'cron.add');jobs.set(params.declarationKey,params);}};
 const options={deadline:Date.now()+10000,signal:new AbortController().signal,onRetry:async()=>{throw Error('Unexpected retry');}};
 for(let i=0;i<2;i++){await ensureMaintenanceJobs(rpc,options);await ensurePipelineJobs(rpc,options);}
 assert.equal(jobs.size,5);assert.equal(jobs.get('a3:poll').schedule.everyMs,600000);
 for(const job of jobs.values()){assert.equal(job.payload.kind,'command');assert.equal(job.delivery.mode,'none');assert.ok(!/jobapprove|writes\.ts/.test(job.payload.argv.join(' ')));}
 assert.equal(jobs.get('a3:briefing').schedule.tz,'America/Los_Angeles');
 for(const at of ['2026-10-30T14:30:00Z','2026-11-02T15:45:00Z','2026-11-02T16:15:00Z'])assert.equal(reportDue('briefing',new Date(at)),true);
 assert.equal(reportDue('briefing',new Date('2026-11-02T16:30:00Z')),false);
 assert.equal(reportDue('recap',new Date('2026-11-03T02:30:00Z')),true);
});
test('real job CLI uses explicit local fixtures, source clock and recording sinks with no write-capable adapters',async()=>{
 const root=await mkdtemp(join(tmpdir(),'p4-cli-'));try{
  const config=JSON.parse(await readFile('deploy/runtime.example.json','utf8'));
  config.paths={stateDir:join(root,'state'),bucketDir:join(root,'bucket'),workspaceDir:join(root,'bucket/workspace'),canaryFile:join(root,'canaries.json'),flagFile:join(root,'state/flag'),clockFile:join(root,'clock.txt')};
  await mkdir(config.paths.workspaceDir,{recursive:true});await writeFile(join(config.paths.workspaceDir,'USER.md'),'# USER\n');
  const runtime=join(root,'runtime.json'),fixture=join(root,'fixture.json');await writeFile(runtime,JSON.stringify(config));
  await writeFile(fixture,JSON.stringify({messages:[fixtureMail],responses:{classify:classification,extract:extraction}}));
  await writeFile(config.paths.clockFile,'2026-11-02T15:30:00Z');
  const env={...process.env,RUNTIME_CONFIG:runtime,A3_LOCAL_TEST:'1',A3_PHASE4_FIXTURE:fixture};
  const cli=async(...args:string[])=>run(process.execPath,[resolve('pipeline/run.ts'),...args],{env,windowsHide:true});
  assert.match((await cli('poll','--seeding')).stdout,/job_completed/);
  assert.match((await cli('briefing','--scheduled')).stdout,/job_completed/);
  assert.match((await readFile(join(config.paths.bucketDir,'briefing-2026-11-02.jsonl'),'utf8')),/briefing_sent/);
  await writeFile(config.paths.clockFile,'2026-11-02T16:30:00Z');assert.match((await cli('briefing','--scheduled')).stdout,/outside_report_slot/);
  await assert.rejects(run(process.execPath,[resolve('pipeline/run.ts'),'poll'],{env:{...env,A3_PHASE4_FIXTURE:''},windowsHide:true}));
 }finally{await rm(root,{recursive:true,force:true});}
});
