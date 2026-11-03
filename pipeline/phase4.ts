import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runtimeCheck} from './runtime-check.ts';
import {containerCheck} from './container-check.ts';
import {fixedEvaluation} from './eval-gate.ts';

const run=promisify(execFile),suites=['temporal','alerts','gaps','briefing','recap','cron-boot','prep','followups','recheck','replay-day'];
export async function gate() {
 let passed=true;const lines:string[]=[];
 const check=(name:string,ok:boolean)=>{passed&&=ok;lines.push(`${ok?'PASS':'FAIL'} ${name}`);};
 for(const name of suites) {
  let ok=false;try{const text=await readFile(`evidence/checks/${name}.txt`,'utf8');ok=text.trimEnd().endsWith('PASS')&&/# fail 0\b/.test(text);}catch{}
  check(`evidence/checks/${name}.txt`,ok);
 }
 for(const kind of ['briefing','recap']) {
  let ok=false;try{const text=await readFile(`evidence/demo/replay-${kind}.txt`,'utf8');ok=text.trimEnd().endsWith('PASS')&&text.includes(kind==='briefing'?'10. New job emails':'8. Pipeline health');}catch{}
  check(`evidence/demo/replay-${kind}.txt`,ok);
 }
 for(const kind of ['runtime','container']) {
  let ok=false;try{const data=JSON.parse(await readFile(`evidence/checks/phase4-${kind}.json`,'utf8'));ok=data.status==='PASS'&&data.external_writes===0&&data.briefing_markers===1&&data.recap_markers===1&&(kind==='runtime'?data.command_only&&data.stable_jobs.length===5&&data.duplicate_reports===0:data.uid===1000&&data.production_cli);}catch{}
  check(`evidence/checks/phase4-${kind}.json`,ok);
 }
 for(const [name,pattern] of [['phase2-gate','PASS'],['phase2-5-integration','INTEGRATION_GATE=PASS'],['phase4-boot','PASS']] as const) {
  let ok=false;try{ok=(await readFile(`evidence/checks/${name}.txt`,'utf8')).trimEnd().endsWith(pattern);}catch{}
  check(`evidence/checks/${name}.txt`,ok);
 }
 let sameImage=false;try {
  const boot=JSON.parse(await readFile('evidence/isolation/startup-report-local.json','utf8')),built=JSON.parse(await readFile('evidence/checks/phase4-container.json','utf8'));
  sameImage=boot.passed===true&&boot.runtime.uid===1000&&boot.runtime.capabilities.CapEff==='0000000000000000'&&boot.image_id===built.image;
 }catch{}
 check('Startup isolation and CLI evidence use the same built image',sameImage);
 let phase3=false;try{phase3=(await readFile('evidence/checks/phase3-gate.txt','utf8')).includes('LOCAL_GATE=PASS');}catch{}
 check('Phase 3 local regression gate',phase3);
 lines.push('This gate checks local implementation/runtime evidence. Live account and deployed checks are recorded separately.',await fixedEvaluation()?'Current frozen 50-email routing/time/injection regression: PASS; full held-out qualification remains separate.':'Current frozen-sample source-matched follow-up is missing or failing; inherited model failures remain unresolved.',`LOCAL_GATE=${passed?'PASS':'FAIL'}`,`PHASE4_GATE=${passed?'PASS':'FAIL'}`);
 await mkdir('evidence/checks',{recursive:true});await writeFile('evidence/checks/phase4-gate.txt',lines.join('\n')+'\n');
 console.log(lines.join('\n'));if(!passed)throw Error('Phase 4 local gate failed');
}
export async function main(mode=process.argv[2]) {
 if(mode==='verify') {
  for(const suite of suites){await run(process.execPath,['tests/check.ts',suite],{windowsHide:true,maxBuffer:8*1024*1024});console.log(`${suite}: PASS`);}
 }else if(mode==='runtime') {
  for(const [kind,check] of [['runtime',runtimeCheck],['container',containerCheck]] as const) {
   try{await check();}catch(error){await writeFile(`evidence/checks/phase4-${kind}.json`,JSON.stringify({status:'FAIL'})+'\n');throw error;}
  }
  try {const {stdout,stderr}=await run(process.execPath,['deploy/local/phase1.ts','system'],{windowsHide:true,maxBuffer:8*1024*1024});await writeFile('evidence/checks/phase4-boot.txt',`Built-image startup, five command jobs, isolation, snapshot and restart/restore\n${stdout}${stderr}\nPASS\n`);console.log('Production-image restart/restore: PASS');}
  catch(error:any){await writeFile('evidence/checks/phase4-boot.txt',`${error.stdout ?? ''}${error.stderr ?? ''}\nFAIL\n`);throw Error('Production-image restart/restore failed');}
 }else if(mode==='gate')await gate();
 else throw Error('Usage: node pipeline/phase4.ts verify | runtime | gate');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{console.error(error.message);process.exitCode=1;});
