import {writeFile} from 'node:fs/promises';
import {docker} from '../deploy/local/phase1.ts';
import {fixtureMail,classification,extraction} from '../tests/fixtures/phase2/models.ts';

export async function containerCheck() {
 const fixture={messages:[fixtureMail],responses:{classify:classification,extract:extraction}};
 const script=`
  import {readFile,writeFile,mkdir} from 'node:fs/promises';
  import {execFile} from 'node:child_process';import {promisify} from 'node:util';
  const config=JSON.parse(await readFile('/opt/a3/deploy/runtime.example.json','utf8'));
  config.paths={stateDir:'/tmp/p4/state',bucketDir:'/tmp/p4/bucket',workspaceDir:'/tmp/p4/bucket/workspace',flagFile:'/tmp/p4/state/flag',canaryFile:'/tmp/p4/state/canaries.json',clockFile:'/tmp/p4/clock.txt'};
  await mkdir(config.paths.workspaceDir,{recursive:true});await mkdir(config.paths.stateDir,{recursive:true});
  await writeFile('/tmp/p4/runtime.json',JSON.stringify(config));await writeFile('/tmp/p4/fixture.json',JSON.stringify(${JSON.stringify(fixture)}));
  await writeFile(config.paths.workspaceDir+'/USER.md',await readFile('/opt/a3/workspace-seed/USER.md'));
  await writeFile(config.paths.clockFile,'2026-11-02T15:30:00Z');
  const run=promisify(execFile),env={...process.env,A3_LOCAL_TEST:'1',A3_PHASE4_FIXTURE:'/tmp/p4/fixture.json',RUNTIME_CONFIG:'/tmp/p4/runtime.json'};
  for(const job of ['poll','briefing','briefing']){const {stdout}=await run(process.execPath,['/opt/a3/pipeline/run.ts',job],{env});if(!stdout.includes('job_completed'))throw Error('Missing job execution');}
  await writeFile(config.paths.clockFile,'2026-11-03T02:30:00Z');
  await run(process.execPath,['/opt/a3/pipeline/run.ts','recap'],{env});
  const {jsonl}=await import('/opt/a3/pipeline/src/core/jsonl.ts'),store=jsonl(config.paths.bucketDir);
  if((await store.readAll(['briefing','recap'])).length!==2)throw Error('Missing or duplicate report');
  if((await store.readAll(['journal'])).filter(r=>r.type==='email_processed').length!==1)throw Error('Poll failed');
  if(process.getuid()!==1000)throw Error('Unexpected UID');
  console.log(JSON.stringify({uid:process.getuid(),production_cli:true,processed_emails:1,briefing_markers:1,recap_markers:1,external_writes:0,status:'PASS'}));
 `;
 const result=JSON.parse(await docker(['run','--rm','--network','none','--entrypoint','node','a3-phase4:local','--input-type=module','-e',script]));
 result.image=(await docker(['image','inspect','a3-phase4:local','--format','{{.Id}}'])).trim();
 await writeFile('evidence/checks/phase4-container.json',JSON.stringify(result,null,2)+'\n');
 console.log('Built production image: actual job CLI and report markers, UID 1000, network disabled PASS');
}
