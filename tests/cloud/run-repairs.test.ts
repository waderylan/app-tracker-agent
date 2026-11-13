import { reconcileScenario,assertScenarioIsolation } from '../../deploy/local/reconcile-scenario.ts';
import { claimSupervisor } from '../../deploy/local/supervisor-lock.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { boundedProcess } from '../../deploy/local/bounded-process.ts';
import { buildCoverage } from '../../deploy/local/coverage.ts';
import { windowDates } from '../../deploy/local/window-dates.ts';
import { verifyRecovery } from '../../deploy/local/recovery-verification.ts';

test('a hung helper and its descendant are terminated without printing their output',()=>{
 const directory=mkdtempSync(join(tmpdir(),'a3-timeout-')),file=join(directory,'pid');
 const script=`const {spawn}=require('node:child_process');const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});require('node:fs').writeFileSync(${JSON.stringify(file)},String(child.pid));console.log('PRIVATE_TEST_TOKEN');setInterval(()=>{},1000)`;
 try {
  const at=Date.now();assert.throws(()=>boundedProcess(process.execPath,['-e',script],2500),error=>error.code==='COMMAND_TIMEOUT'&&!error.message.includes('PRIVATE_TEST_TOKEN'));
  assert.ok(Date.now()-at<12000);
  const pid=Number(readFileSync(file,'utf8'));assert.throws(()=>process.kill(pid,0));
 }finally{rmSync(directory,{recursive:true,force:true});}
});

test('coverage includes empty hours and all three Pacific dates; boot causes use receipts',()=>{
 const start='2026-11-11T10:09:45.329Z',end='2026-11-13T10:14:17.388Z';
 assert.deepEqual(windowDates(start,end),['2026-11-11','2026-11-12','2026-11-13']);
 const {summary}=buildCoverage(start,end,{journal:[],reports:[],planned:[],routes:[],lifecycle:[{timestamp:'2026-11-11T11:00:00Z',jsonPayload:{event:'state_restored',boot_id:'unknown'}}]});
 assert.equal(summary.expectedPolls,289);assert.equal(summary.hourly.length,49);assert.equal(summary.hourly.find(h=>h.hour==='2026-11-11T20:00:00.000Z')?.polls,0);
 assert.equal(summary.boot_causes[0].cause,'unclassified');assert.deepEqual(summary.reports.map(r=>r.expected),[2,2]);
});

test('failed follow-up replaces stale acceptance with a fresh failed stage receipt',async()=>{
 const saves:any[]=[];
 await assert.rejects(verifyRecovery([{name:'cloud_recovery',run:()=>({new_boot_id:'new'})},{name:'restored_state',run:()=>{const error:any=Error('private details');error.httpStatus=503;throw error;}}],row=>saves.push(structuredClone(row))));
 const final=saves.at(-1);assert.equal(final.status,'FAIL');assert.ok(final.attempt_id);assert.equal(final.stages[0].detail.new_boot_id,'new');assert.equal(final.stages[1].error.http_status,503);assert.ok(!JSON.stringify(final).includes('private details'));
});

test('an existing live supervisor prevents a second writer for the same placement',()=>{
 const directory=mkdtempSync(join(tmpdir(),'a3-supervisor-')),file=join(directory,'lease');
 try {const first=claimSupervisor(file);assert.throws(()=>claimSupervisor(file),/already alive/);first.release();const resumed=claimSupervisor(file);resumed.release();}
 finally{rmSync(directory,{recursive:true,force:true});}
});

test('helper children do not inherit incompatible Python paths or expose raw stderr in errors',()=>{
 const before=process.env.PYTHONPATH;process.env.PYTHONPATH='PRIVATE_PATH_SENTINEL';
 try {
  assert.equal(boundedProcess(process.execPath,['-e','console.log(process.env.PYTHONPATH ?? "clean")']).trim(),'clean');
  assert.throws(()=>boundedProcess(process.execPath,['-e','console.error("PRIVATE_ERROR_SENTINEL");process.exit(2)']),error=>error.exitCode===2&&!JSON.stringify(error).includes('PRIVATE_ERROR_SENTINEL'));
 }finally{if(before===undefined)delete process.env.PYTHONPATH;else process.env.PYTHONPATH=before;}
});

test('new scenario admission detects older sources sharing an application record',()=>{
 const ts='2026-11-13T12:00:00.000Z';
 const plan={events:[{id:'event',app:'application'}],applications:[{id:'application',company:'Example',role:'Engineer'}]};
 const deliveries=[{type:'delivery',event_id:'event',email_id:'new'}];
 const created={type:'record_created',record_id:'r000001',origin:'applied',company:'Example',role:'Engineer',ts};
 const source=(id:string)=>({type:'email_processed',record_id:'r000001',email_id:id,triage:'job',label:'application_received',ts,duplicate_of:null});
 const mixed=reconcileScenario(plan,deliveries,[created,source('old'),source('new')]);
 assert.deepEqual(mixed.mixed_history_records[0].foreign_source_ids,['old']);assert.throws(()=>assertScenarioIsolation(mixed),/older fixture history/);
 assert.doesNotThrow(()=>assertScenarioIsolation(reconcileScenario(plan,deliveries,[created,source('new')])));
});
