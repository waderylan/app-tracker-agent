import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Mail } from '../core/linking.ts';

export interface MailSource { list(since: string): Promise<string[]>; get(id: string): Promise<Mail> }
export type CalendarEvent = { id: string; title: string; description: string; start: string; end: string; allDay?: boolean; transparent?: boolean; location?: string };
export interface CalendarSource { list(start: string, end: string): Promise<CalendarEvent[]>; get?(id:string):Promise<CalendarEvent|null>; create(event: Omit<CalendarEvent,'id'>): Promise<string> }
export class SourceError extends Error {
  kind: 'auth'|'unavailable'|'invalid'|'read_only';
  constructor(kind: SourceError['kind']) {super(`Source failed: ${kind}`);this.kind=kind;}
}
function instant(value: string): string {
  const time=new Date(value); if (!Number.isFinite(time.getTime())) throw new SourceError('invalid');return time.toISOString();
}
function validateMail(mail: Mail): Mail {
  if (!mail || ['id','messageId','from','subject','receivedAt','body','threadId'].some(key=>typeof (mail as any)[key]!=='string') || !mail.id || !mail.messageId.trim()) throw new SourceError('invalid');
  instant(mail.receivedAt); return mail;
}
function validateEvent(event: CalendarEvent): CalendarEvent {
  if (!event.id || typeof event.title!=='string' || typeof event.description!=='string' || Date.parse(instant(event.end))<=Date.parse(instant(event.start))) throw new SourceError('invalid');
  return event;
}
export function createFixtureSources(messages: Mail[], events: CalendarEvent[] = []) {
  const mailRows=messages.map(row=>validateMail(structuredClone(row))),calendarRows=events.map(row=>validateEvent(structuredClone(row)));
  const mail:MailSource={
    async list(since) {const time=Date.parse(instant(since));return mailRows.filter(row=>Date.parse(row.receivedAt)>=time).sort((a,b)=>Date.parse(a.receivedAt)-Date.parse(b.receivedAt)).map(row=>row.id);},
    async get(id) {const row=mailRows.find(row=>row.id===id);if (!row) throw new SourceError('unavailable');return structuredClone(row);},
  };
  const calendar:CalendarSource={
    async get(id) {return structuredClone(calendarRows.find(row=>row.id===id) ?? null);},
    async list(start,end) {instant(start);instant(end);return structuredClone(calendarRows.filter(row=>Date.parse(row.start)<Date.parse(end)&&Date.parse(row.end)>Date.parse(start)));},
    async create(event) {const id=`fixture-event-${calendarRows.length+1}`;calendarRows.push(validateEvent({...structuredClone(event),id}));return id;},
  };
  return {mail,calendar};
}
export type GogExecutor=(args:string[])=>Promise<any>;
export function gogExecutor(options:{account:string;client?:string;executable?:string;env?:NodeJS.ProcessEnv}): GogExecutor {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(options.account)) throw new SourceError('invalid');
  const run=promisify(execFile);
  return async args=>{
    const listing=args[0]==='api'&&args[1]==='call'&&args[2]==='gmail'&&args[3]==='v1'&&args[4]==='gmail.users.messages.list';
    const allowed=listing || (args[0]==='gmail'&&((args[1]==='messages'&&args[2]==='search')||args[1]==='get')) || (args[0]==='calendar'&&['events','event'].includes(args[1]));
    if (!allowed) throw new SourceError('read_only');
    try {
      const result=await run(options.executable ?? 'gog',['--account',options.account,'--client',options.client ?? 'pipeline','--json','--no-input','--readonly','--gmail-no-send',...args],{env:options.env ?? process.env,encoding:'utf8',maxBuffer:16*1024*1024,timeout:60000,windowsHide:true});
      return JSON.parse(result.stdout);
    } catch(error:any) {
      if(args[0]==='calendar'&&args[1]==='event'&&/\b404\b/.test(String(error.stderr ?? '')))return null;
      const auth=/invalid_grant|unauthorized|not authenticated|no token|authentication|reauth|credentials/i.test(String(error.stderr ?? ''));
      throw new SourceError(auth?'auth':'unavailable');
    }
  };
}
function headerMap(data:any): Map<string,string> {
  const headers=new Map<string,string>();
  for (const row of data.message?.payload?.headers ?? []) if (typeof row.name==='string'&&typeof row.value==='string') headers.set(row.name.toLowerCase().replace(/_/g,'-'),row.value);
  for (const [key,value] of Object.entries(data.headers ?? {})) if (typeof value==='string') headers.set(key.toLowerCase().replace(/_/g,'-'),value);
  return headers;
}
function mimeText(payload:any): string {
  if (!payload || payload.filename) return '';
  if (payload.parts) {
    const plain=payload.parts.filter((part:any)=>part.mimeType!=='text/html').map(mimeText).filter(Boolean).join('\n');
    return plain || payload.parts.map(mimeText).filter(Boolean).join('\n');
  }
  if (!payload.body?.data) return '';
  const text=Buffer.from(payload.body.data,'base64url').toString('utf8');
  return payload.mimeType==='text/html' ? text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>') : payload.mimeType==='text/plain' ? text : '';
}
export function normalizeGogMail(id:string,data:any): Mail {
  const headers=headerMap(data), message=data.message;
  if (!message || typeof message.threadId!=='string') throw new SourceError('invalid');
  const received=Number(message.internalDate);
  const references=headers.get('references') ?? '';
  return validateMail({id,messageId:headers.get('message-id') ?? '',threadId:message.threadId,from:headers.get('from') ?? '',subject:headers.get('subject') ?? '',receivedAt:Number.isFinite(received)&&received>0?new Date(received).toISOString():instant(headers.get('date') ?? ''),inReplyTo:headers.get('in-reply-to'),references:references.match(/<[^>]+>/g) ?? references.split(/\s+/).filter(Boolean),body:typeof data.body==='string'?data.body:mimeText(message.payload)});
}
export function zonedMidnight(date:string,zone='America/Los_Angeles'): string {
  const target=Date.parse(`${date}T00:00:00Z`); if (!Number.isFinite(target)) throw new SourceError('invalid');
  let candidate=target;
  const format=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  for (let i=0;i<3;i++) {
    const fields=Object.fromEntries(format.formatToParts(new Date(candidate)).map(part=>[part.type,part.value]));
    const represented=Date.parse(`${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}:${fields.second}Z`);
    candidate+=target-represented;
  }
  return new Date(candidate).toISOString();
}
export function normalizeGogEvent(data:any): CalendarEvent | null {
  if (data.status==='cancelled' || data.eventType==='workingLocation') return null;
  const start=data.start?.dateTime ?? (data.start?.date ? zonedMidnight(data.start.date,data.start.timeZone) : null);
  const end=data.end?.dateTime ?? (data.end?.date ? zonedMidnight(data.end.date,data.end.timeZone) : null);
  if (!start || !end) throw new SourceError('invalid');
  return validateEvent({id:data.id,title:data.summary ?? '',description:data.description ?? '',start:instant(start),end:instant(end),allDay:!!data.start.date,transparent:data.transparency==='transparent',...(typeof data.location==='string'&&data.location?{location:data.location}:{})});
}
async function pages(run:GogExecutor,args:string[],key:string):Promise<any[]> {
  const rows:any[]=[],seen=new Set<string>(); let page:string|undefined;
  for (let index=0;index<1000;index++) {
    const data=await run([...args,...(page?['--page',page]:[])]);
    if (!Array.isArray(data[key])) throw new SourceError('invalid');
    rows.push(...data[key]);
    const next=data.nextPageToken;
    if (!next) {if(data.has_more===true)throw new SourceError('invalid');return rows;}
    if (typeof next!=='string'||seen.has(next)) throw new SourceError('invalid');
    seen.add(next);page=next;
  }
  throw new SourceError('invalid');
}
export function createGogSources(options:{run:GogExecutor;calendarId:string}) {
  if (!options.calendarId || options.calendarId.startsWith('-')) throw new SourceError('invalid');
  // Graders and outside invitations add events to the primary calendar; the test calendar holds approved proposals.
  const calendars=[...new Set([options.calendarId,'primary'])];
  const mail:MailSource={
    async list(since) {
      const epoch=Math.max(0,Math.floor(Date.parse(instant(since))/1000)-1);
      const query=epoch===0?'in:inbox':`in:inbox after:${epoch}`;
      const rows:any[]=[],tokens=new Set<string>();let pageToken:string|undefined;
      for(let page=0;page<1000;page++) {
        const params={userId:'me',q:query,maxResults:500,...(pageToken?{pageToken}:{})};
        const data=await options.run(['api','call','gmail','v1','gmail.users.messages.list','--scope','https://www.googleapis.com/auth/gmail.readonly','--params',JSON.stringify(params)]);
        if(data.messages!==undefined&&!Array.isArray(data.messages))throw new SourceError('invalid');
        const messages=data.messages ?? [];
        if(messages.some((row:any)=>typeof row.id!=='string'||!row.id))throw new SourceError('invalid');
        rows.push(...messages);
        if(!data.nextPageToken)return [...new Set(rows.map(row=>row.id))];
        if(typeof data.nextPageToken!=='string'||tokens.has(data.nextPageToken))throw new SourceError('invalid');
        tokens.add(data.nextPageToken);pageToken=data.nextPageToken;
      }
      throw new SourceError('invalid');
    },
    async get(id) {if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new SourceError('invalid');return normalizeGogMail(id,await options.run(['gmail','get',id,'--format','full']));},
  };
  const calendar:CalendarSource={
    async get(id) {
      if(!/^[a-zA-Z0-9_][a-zA-Z0-9_-]*$/.test(id))throw new SourceError('invalid');
      for(const calendarId of calendars) {
        const data=await options.run(['calendar','event',calendarId,id]);
        if(data!==null)return normalizeGogEvent(data.event ?? data);
      }
      return null;
    },
    async list(start,end) {
      instant(start);instant(end);
      const events=new Map<string,CalendarEvent>();
      for(const calendarId of calendars)for(const row of await pages(options.run,['calendar','events',calendarId,'--from',start,'--to',end,'--max','100'],'events')){const event=normalizeGogEvent(row);if(event&&!events.has(event.id))events.set(event.id,event);}
      return [...events.values()];
    },
    async create() {throw new SourceError('read_only');},
  };
  return {mail,calendar};
}
