// Delivers the morning briefing or end-of-day recap now, through the same report job the
// scheduler runs, without the report-slot check (assignment video steps 13 and 15).
//
//   node deploy/local/run-report.ts briefing|recap
//
// The job runs inside the instance with the gateway's environment, as scheduled jobs do.
// A report already delivered today is skipped (reason already_sent).
import { onInstance } from './live-agent.ts';

const job = process.argv[2];
if (job !== 'briefing' && job !== 'recap') throw Error('Usage: node deploy/local/run-report.ts briefing|recap');
const script = `node --input-type=module <<'A3_REPORT'
import fs from 'node:fs';import {spawnSync} from 'node:child_process';
const nul=String.fromCharCode(0),read=(pid,file)=>fs.readFileSync('/proc/'+pid+'/'+file,'utf8').split(nul);
const pid=fs.readdirSync('/proc').filter(p=>/^[0-9]+$/.test(p)).find(p=>{try{return read(p,'cmdline')[0]==='openclaw-gateway';}catch{return false;}});
if(!pid)throw Error('Gateway process not found');
const env=Object.fromEntries(read(pid,'environ').filter(Boolean).map(e=>[e.slice(0,e.indexOf('=')),e.slice(e.indexOf('=')+1)]));
const r=spawnSync(process.execPath,['/opt/a3/pipeline/run.ts','${job}'],{cwd:'/opt/a3',env,encoding:'utf8',timeout:240000});
process.stdout.write(r.stdout??'');process.stdout.write(r.stderr??'');
A3_REPORT`;
const line = onInstance(script, 300000).split(/\r?\n/).find(row => row.includes('"event":"job_'));
const result = line ? JSON.parse(line.slice(line.indexOf('{'))) : null;
if (result?.event !== 'job_completed') { console.error(`${job} failed`); process.exit(1); }
console.log(result.skipped ? `${job} skipped: ${result.reason}` : `${job} delivered at ${result.ts}`);
