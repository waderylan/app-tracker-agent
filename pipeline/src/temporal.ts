import * as chrono from 'chrono-node';
import { Temporal } from '@js-temporal/polyfill';
import type { Mail } from './core/linking.ts';
import { factualBody } from './evidence.ts';

const zonePattern=/\b(?:UTC|GMT)[+-]\d{1,2}(?::?\d{2})?\b|\b[A-Z][A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?\b|\b(?:Pacific|Eastern|Central|Mountain) (?:Standard |Daylight )?Time\b|\b(?:PT|ET|CT|MT|UTC|GMT|PST|PDT|EST|EDT|CST|CDT|MST|MDT)\b/g;
const aliases:Record<string,string>={'Pacific Time':'America/Los_Angeles',PT:'America/Los_Angeles','Eastern Time':'America/New_York',ET:'America/New_York','Central Time':'America/Chicago',CT:'America/Chicago','Mountain Time':'America/Denver',MT:'America/Denver',UTC:'UTC',GMT:'UTC',PST:'-08:00',PDT:'-07:00',EST:'-05:00',EDT:'-04:00',CST:'-06:00',CDT:'-05:00',MST:'-07:00',MDT:'-06:00','Pacific Standard Time':'-08:00','Pacific Daylight Time':'-07:00','Eastern Standard Time':'-05:00','Eastern Daylight Time':'-04:00'};
const offsetZone=(minutes:number)=>`${minutes<0?'-':'+'}${String(Math.floor(Math.abs(minutes)/60)).padStart(2,'0')}:${String(Math.abs(minutes)%60).padStart(2,'0')}`;
const clockText=/\b\d{1,2}:\d{2}|\b\d{1,2}\s*(?:am|pm|a\.m\.|p\.m\.)\b|\b(?:noon|midnight)\b/i;
const deadlineText=/\b(?:deadline|expir(?:es|y|ation)|due|cutoff|submit|(?:complete|respond|reply|decision|provide|confirm|send|upload|return|sign).{0,40}by|requested work by)\b/i;
type Candidate={index:number;last:number;start:string|null;end:string|null;deadline:boolean;invalid:boolean;dateCertain:boolean;components:chrono.ParsedComponents;zone:string|null};
function zoneName(text:string) {
  return [...new Set([...text.matchAll(zonePattern)].map(m=>{const offset=m[0].match(/^(?:UTC|GMT)([+-])(\d{1,2})(?::?(\d{2}))?$/);return offset?`${offset[1]}${offset[2].padStart(2,'0')}:${offset[3] ?? '00'}`:aliases[m[0]] ?? m[0];}))];
}
function instant(parts:chrono.ParsedComponents,zone:string,date?:{year:number;month:number;day:number}) {
  const value={year:date?.year ?? parts.get('year')!,month:date?.month ?? parts.get('month')!,day:date?.day ?? parts.get('day')!,hour:parts.get('hour')!,minute:parts.get('minute') ?? 0,second:parts.get('second') ?? 0,millisecond:parts.get('millisecond') ?? 0,timeZone:zone};
  return Temporal.ZonedDateTime.from(value,{disambiguation:'reject',overflow:'reject'}).toInstant().toString({smallestUnit:'millisecond'});
}
function sourceCandidates(mail:Mail) {
  const text=factualBody(mail),allZones=zoneName(text),referenceZone=allZones.length===1?allZones[0]:'UTC';
  let referenceOffset=0;try{referenceOffset=Temporal.Instant.from(mail.receivedAt).toZonedDateTimeISO(referenceZone).offsetNanoseconds/60e9;}catch{}
  const parsed=chrono.parse(text,{instant:new Date(mail.receivedAt),timezone:referenceOffset}),result:Candidate[]=[];
  for(let i=0;i<parsed.length;i++) {
    const item=parsed[i];if(!item.start.isCertain('hour')||!clockText.test(item.text))continue;
    const last=item.index+item.text.length,before=text.slice(Math.max(0,item.index-140),item.index).split(/[\n.!?]/).at(-1) ?? '';
    const nearby=zoneName(text.slice(last,Math.min(parsed[i+1]?.index ?? text.length,last+70)).split(/[\n.!?]/)[0]);
    const explicit=item.start.isCertain('timezoneOffset')?offsetZone(item.start.get('timezoneOffset')!):null;
    const zone=explicit ?? (nearby.length===1?nearby[0]:allZones.length===1?allZones[0]:null);
    let start:string|null=null,end:string|null=null,invalid=false;
    try {if(!zone)throw Error('Missing timezone');start=instant(item.start,zone);if([...zoneName(item.text),...nearby].some(other=>instant(item.start,other)!==start))throw Error('Contradictory timezones');if(item.end)end=instant(item.end,item.end.isCertain('timezoneOffset')?offsetZone(item.end.get('timezoneOffset')!):zone);}
    catch{invalid=true;}
    if(!item.start.isCertain('day')&&!item.start.isCertain('weekday')&&!/\b(?:today|tomorrow|tonight|next|this)\b/i.test(item.text)&&!result.length)invalid=true;
    result.push({index:item.index,last,start,end,deadline:deadlineText.test(before),invalid,dateCertain:item.start.isCertain('day')||item.start.isCertain('weekday'),components:item.start,zone});
  }
  return {text,candidates:result};
}
export function sourceTimes(mail:Mail,value:{label:string;stage:string|null;deadline?:string|null;event_start?:string|null;event_end?:string|null}) {
  const {text,candidates}=sourceCandidates(mail),review:string[]=[];
  const hasDeadline=['deadline_reminder','offer','info_request'].includes(value.label)||value.label==='invite'&&['oa','take_home'].includes(value.stage!);
  const cancellation=value.label==='scheduling_update'&&/cancel(?:led|ed|lation)?/i.test(text)&&!/reschedul|replacement (?:time|meeting)|new (?:time|date)/i.test(text);
  const hasEvent=!cancellation&&['invite','scheduling_update'].includes(value.label);
  let deadline:string|null=null,event_start:string|null=null,event_end:string|null=null;
  if(hasDeadline) {
    let deadlines=candidates.filter(c=>c.deadline);
    if(!deadlines.length&&value.deadline&&text.includes(value.deadline)){const at=text.indexOf(value.deadline);deadlines=candidates.filter(c=>c.index<at+value.deadline!.length&&c.last>at);}
    const distinct=[...new Set(deadlines.map(c=>c.start))];
    if(deadlines.length&&distinct.length===1&&!deadlines.some(c=>c.invalid))deadline=distinct[0];
    else if(deadlines.length||value.deadline||deadlineText.test(text))review.push('deadline');
  }
  if(hasEvent) {
    const events=candidates.filter(c=>!c.deadline);
    if(events.length===1&&!events[0].invalid) {event_start=events[0].start;event_end=events[0].end;}
    else if(events.length===2&&!/\bor\b|either|alternatively/i.test(text.slice(events[0].last,events[1].index))&&/(?:through|until|\bto\b|ends?|[–—-])/i.test(text.slice(events[0].last,events[1].index))) {
      const [first,second]=events;
      if(!first.invalid&&!second.invalid) {
        event_start=first.start;event_end=second.start;
        if(!second.dateCertain&&first.start&&second.zone) {
          const date=Temporal.Instant.from(first.start).toZonedDateTimeISO(second.zone).toPlainDate();
          try{event_end=instant(second.components,second.zone,date);if(Date.parse(event_end)<=Date.parse(first.start))event_end=instant(second.components,second.zone,date.add({days:1}));}catch{event_end=null;}
        }
      }
    }
    if(events.some(c=>c.invalid)||events.length>2||event_start&&event_end&&Date.parse(event_end)<=Date.parse(event_start)){event_start=null;event_end=null;review.push('event');}
    else if(!event_start&&(events.length||value.event_start||value.event_end||value.label==='invite'&&!hasDeadline||value.label==='scheduling_update'&&!/cancel(?:led|ed|lation)?/i.test(text)))review.push('event');
  }
  return {deadline,event_start,event_end,...(review.length?{review:[...new Set(review)]}:{})};
}
