import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { clock } from './src/core/clock.ts';
import { createJobOptions } from './src/runtime.ts';
import { poll } from './src/poll.ts';
import { report } from './src/reports.ts';
import { reportDue } from '../deploy/jobs.ts';

export async function main(args=process.argv.slice(2)) {
  const [job,...flags]=args;
  if(!['poll','briefing','recap'].includes(job)||flags.some(flag=>!['--scheduled','--seeding'].includes(flag))||new Set(flags).size!==flags.length)throw Error('Usage: node pipeline/run.ts poll|briefing|recap [--scheduled] [--seeding]');
  const options={...await createJobOptions(),seeding:flags.includes('--seeding')},now=options.clock.now();
  if(job!=='poll'&&flags.includes('--scheduled')&&!reportDue(job as 'briefing'|'recap',now)) {
    console.log(JSON.stringify({event:'job_skipped',job,ts:now.toISOString(),reason:'outside_report_slot'}));return;
  }
  const result=job==='poll'?await poll(options):await report(job as 'briefing'|'recap',options);
  console.log(JSON.stringify({event:'job_completed',job,ts:options.clock.now().toISOString(),skipped:result.skipped,reason:result.reason,run_id:result.run_id,summary:result.summary,seeding:options.seeding}));
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(()=>{console.error(JSON.stringify({event:'job_failed',job:process.argv[2],ts:clock().now().toISOString()}));process.exitCode=1;});
