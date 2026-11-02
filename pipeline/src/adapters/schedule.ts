import { localDate } from '../core/clock.ts';
import { zonedMidnight,type CalendarEvent } from './sources.ts';
export function freeBlocks(events:CalendarEvent[],since:string,until:string) {
 const result:{start:string;end:string}[]=[];
 // Iterate local dates using UTC day arithmetic; construct local work hours per date.
 let day=localDate(since),last=localDate(until),iterations=0;
 while(day<=last) {
  if(++iterations>370)throw new Error('Calendar range exceeds one year');
  const weekday=new Date(day+'T12:00:00Z').getUTCDay();
  if(weekday!==0&&weekday!==6) {
   const midnight=Date.parse(zonedMidnight(day));
   const from=Math.max(midnight+9*3600000,Date.parse(since)),to=Math.min(midnight+18*3600000,Date.parse(until));
   const busy=events.filter(e=>!e.transparent&&Date.parse(e.start)<to&&Date.parse(e.end)>from).map(e=>({start:Math.max(from,Date.parse(e.start)),end:Math.min(to,Date.parse(e.end))})).sort((a,b)=>a.start-b.start);
   let cursor=from;
   for(const e of [...busy,{start:to,end:to}]) {
    if(e.start-cursor>=3600000)result.push({start:new Date(cursor).toISOString(),end:new Date(e.start).toISOString()});
    cursor=Math.max(cursor,e.end);
   }
  }
  day=new Date(Date.parse(day+'T12:00:00Z')+86400000).toISOString().slice(0,10);
 }
 return result;
}

