import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {withRig,docker} from '../deploy/local/phase1.ts';
import {assertNoBackgroundJobs,assertEffectiveTools} from '../deploy/selfcheck.ts';
import {fixtureMail,classification,extraction} from '../tests/fixtures/phase2/models.ts';
import {readFile} from 'node:fs/promises';
import {startStub} from '../tests/stub-model/server.ts';

export async function runtimeCheck() {
 const root=resolve(import.meta.dirname,'..'),scratch=join(root,'scratch/phase4-runtime');
 await mkdir(scratch,{recursive:true});
 const runtime=JSON.parse(await readFile(join(root,'deploy/runtime.example.json'),'utf8'));
 runtime.paths={stateDir:'/home/node/.openclaw',bucketDir:'/mnt/agent-state',workspaceDir:'/mnt/agent-state/workspace',flagFile:'/home/node/.openclaw/flag',canaryFile:'/home/node/.openclaw/canaries.json',clockFile:'/home/node/.openclaw/clock.txt'};
 const fixture={messages:[fixtureMail],responses:{classify:classification,extract:extraction}};
 for(const [name,value] of Object.entries({'runtime.json':JSON.stringify(runtime),'fixture.json':JSON.stringify(fixture),'clock.txt':'2026-11-02T15:30:00Z'}))await writeFile(join(scratch,name),value);
 const stub=await startStub(18912);
 try {await withRig(async({name,cli})=>{
  await docker(['exec','--user','root',name,'cp','-a','/home/node/.openclaw/app','/opt/a3']);
  const registration=`
   const {connectGateway,ensureMaintenanceJobs,ensurePipelineJobs}=await import('/opt/a3/deploy/gateway.ts');
   const rpc=await connectGateway('synthetic-phase1-password-32-characters','ws://127.0.0.1:8080');
   try { const options={deadline:Date.now()+120000,signal:new AbortController().signal,onRetry:async()=>{}};
    for(let i=0;i<2;i++){await ensureMaintenanceJobs(rpc,options);await ensurePipelineJobs(rpc,options);}
   }finally{rpc.close();}
  `;
  await docker(['exec',name,'node','-e',registration]);
  const inventory=await cli(['cron','list','--all','--json']);
  const jobs=inventory.jobs.filter((job:any)=>job.enabled!==false);
  assert.deepEqual(jobs.map((j:any)=>j.name).sort(),['briefing','logexport','poll','recap','snapshot']);
  assertNoBackgroundJobs(inventory);
  for(const job of jobs){assert.equal(job.payload.kind,'command');assert.equal(job.delivery.mode,'none');}
  await cli(['agent','--agent','main','--message','Synthetic Phase 4 isolation check','--json']);
  const modelRequests=stub.requests.length;
  const effective=await cli(['gateway','call','tools.effective','--params','{"sessionKey":"agent:main:main"}','--json']);
  assertEffectiveTools(effective);
  const force=async(job:string)=>{const result=await cli(['cron','run',jobs.find((j:any)=>j.name===job).id,'--wait','--json']);await writeFile(join(scratch,`${job}-run.json`),JSON.stringify(result,null,2));if(result.status==='error'||result.run?.status==='error')throw Error(`Scheduled ${job} failed: ${JSON.stringify(result)}`);return result;};
  await force('poll');await force('briefing');await force('briefing');
  await docker(['exec',name,'node','-e',"require('fs').writeFileSync('/home/node/.openclaw/clock.txt','2026-11-03T02:30:00Z')"]);
  await force('poll');await force('recap');await force('recap');
  const observed=JSON.parse(await docker(['exec',name,'node','-e',`
   const {jsonl}=await import('/opt/a3/pipeline/src/core/jsonl.ts');
   const store=jsonl('/mnt/agent-state');
   const journal=await store.readAll(['journal']);
   const markers=await store.readAll(['briefing','recap']);
   const {readFile}=await import('node:fs/promises');
   const messages=(await readFile('/home/node/.openclaw/pipeline-telegram.jsonl','utf8')).trim().split('\\n').map(JSON.parse);
   console.log(JSON.stringify({emails:journal.filter(r=>r.type==='email_processed').length,polls:journal.filter(r=>r.type==='poll_summary').length,markers,messages}));
  `]));
  assert.equal(observed.emails,1);assert.equal(observed.polls,2);
  assert.equal(observed.markers.filter((r:any)=>r.type==='briefing_sent').length,1);
  assert.equal(observed.markers.filter((r:any)=>r.type==='recap_sent').length,1);
  assert.equal(observed.messages.filter((r:any)=>r.text.includes('Morning briefing')).length,1);
  assert.equal(observed.messages.filter((r:any)=>r.text.includes('Evening recap')).length,1);
  assert.equal(stub.requests.length,modelRequests,'Command jobs must not create agent model turns');
  const result={environment:'pinned-openclaw-local-docker',version:'2026.10.9',scheduler:'actual command jobs, manually forced through cron run',stable_jobs:jobs.map((j:any)=>j.name).sort(),command_only:true,background_model_jobs:false,effective_tools:11,processed_emails:observed.emails,poll_runs:observed.polls,briefing_markers:1,recap_markers:1,duplicate_reports:0,models:'explicit synthetic fixture clients',external_writes:0,telegram_network_sends:0,status:'PASS'};
  await writeFile(join(root,'evidence/checks/phase4-runtime.json'),JSON.stringify(result,null,2)+'\n');
 },()=>{},{env:{A3_LOCAL_TEST:'1',A3_PHASE4_FIXTURE:'/home/node/.openclaw/fixture.json',A3_PHASE3_FIXTURE:'/home/node/.openclaw/fixture.json',RUNTIME_CONFIG:'/home/node/.openclaw/runtime.json'},prepare:async helper=>{
  for(const file of ['runtime.json','fixture.json','clock.txt'])await docker(['cp',join(scratch,file),helper+':/s/'+file]);
  await docker(['cp',join(root,'workspace/USER.md'),helper+':/mnt/agent-state/workspace/USER.md']);
 }});}finally{await stub.close();}
 console.log('Actual pinned scheduler: five converged command jobs; poll, briefing and recap execution and deduplication PASS');
}
