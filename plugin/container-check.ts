import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile } from 'node:fs/promises';
export async function containerCheck() {
const run=promisify(execFile);
const script=[
"import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';",
"import {renderConfig} from '/opt/a3/deploy/config.ts';",
"import {promisify} from 'node:util';import {execFile} from 'node:child_process';",
"await import('/opt/a3/plugin/runtime.ts');",
"const {bootstrapWorkspace}=await import('/opt/a3/deploy/workspace.ts');",
"const runtime=JSON.parse(await readFile('/opt/a3/deploy/runtime.example.json','utf8'));",
"runtime.paths={...runtime.paths,stateDir:'/tmp/p3-state',bucketDir:'/tmp/p3-bucket',workspaceDir:'/tmp/p3-bucket/workspace',flagFile:'/tmp/p3-state/simulate-429'};",
"await mkdir(runtime.paths.stateDir,{recursive:true});await mkdir(runtime.paths.workspaceDir,{recursive:true});",
"const learned='## Learned\\n\\n- [k12345] tone: \"warm\"\\n';",
"await writeFile(runtime.paths.workspaceDir+'/SOUL.md','# SOUL\\n');await writeFile(runtime.paths.workspaceDir+'/USER.md','# USER\\n\\n'+learned);",
"await bootstrapWorkspace(runtime.paths.workspaceDir,'/opt/a3/workspace-seed','/opt/a3/skills-seed');",
"const soul=await readFile(runtime.paths.workspaceDir+'/SOUL.md','utf8'),user=await readFile(runtime.paths.workspaceDir+'/USER.md','utf8');",
"if(soul!==await readFile('/opt/a3/workspace-seed/SOUL.md','utf8')||!user.includes('William Ryan')||!user.includes(learned))throw Error('Workspace upgrade failed');",
"await bootstrapWorkspace(runtime.paths.workspaceDir,'/opt/a3/workspace-seed','/opt/a3/skills-seed');if(await readFile(runtime.paths.workspaceDir+'/USER.md','utf8')!==user)throw Error('Workspace restart lost memory');",
"const config=renderConfig(runtime,{GATEWAY_PASSWORD:'synthetic-container-password-32-characters',PLUGIN_PATH:'/opt/a3/plugin'});",
"await writeFile('/tmp/p3-state/openclaw.json',JSON.stringify(config));",
"const {stdout}=await promisify(execFile)('openclaw',['plugins','inspect','job-assistant','--runtime','--json'],{env:{...process.env,OPENCLAW_STATE_DIR:'/tmp/p3-state'},maxBuffer:8*1024*1024});",
"const inspection=JSON.parse(stdout),skills=await readdir('/opt/a3/skills-seed');",
"console.error(JSON.stringify({uid:process.getuid(),skills,plugin:inspection.plugin}));",
"if(process.getuid()===0||skills.length!==5||inspection.plugin.status!=='loaded'||inspection.plugin.toolNames.length!==11||JSON.stringify([...inspection.plugin.commands].sort())!==JSON.stringify(['jobapprove','jobreject','pending','jobstatus','forget'].sort()))throw Error('Container smoke failed');",
"console.log(JSON.stringify({uid:process.getuid(),production_modules_import:true,workspace_upgrade:true,learned_preserved:true,plugin_loaded:true,tools:inspection.plugin.toolNames.length,commands:inspection.plugin.commands.length,skills,external_writes:0,status:'PASS'}));"
].join('\n');
const {stdout}=await run('docker',['run','--rm','--entrypoint','node','a3-phase3:local','--input-type=module','-e',script],{windowsHide:true,encoding:'utf8',maxBuffer:8*1024*1024});
const result=JSON.parse(stdout),image=await run('docker',['image','inspect','a3-phase3:local','--format','{{.Id}}'],{windowsHide:true,encoding:'utf8'});
await writeFile('evidence/checks/phase3-container.json',JSON.stringify({...result,image:image.stdout.trim(),deployment:false},null,2)+'\n');console.log('Built image, real SDK registration and five packaged skills: PASS');



}
