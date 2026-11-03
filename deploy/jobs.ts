export const pipelineJobs=[
  {name:'poll',schedule:{kind:'every',everyMs:600000}},
  {name:'briefing',schedule:{kind:'cron',expr:'15,30,45 7,8 * * *',tz:'America/Los_Angeles'}},
  {name:'recap',schedule:{kind:'cron',expr:'15,30,45 18,19 * * *',tz:'America/Los_Angeles'}},
] as const;
export function reportDue(job:'briefing'|'recap',now:Date) {
  const value=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Los_Angeles',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  return (job==='briefing'?['07:30','07:45','08:15']:['18:30','18:45','19:15']).includes(value);
}
