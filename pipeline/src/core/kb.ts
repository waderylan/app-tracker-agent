import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { localDate } from './clock.ts';

export function validPreference(key:string,value:any):boolean {
  const values=Array.isArray(value)?value:[value];
  if (!values.length || values.some(v=>typeof v!=='string'||/[\r\n]/.test(v))) return false;
  if (key==='role_focus')return values.every(v=>['applied_ai','swe_new_grad','forward_deployed','ml_research','mts','other'].includes(v));
  if (key==='location')return values.every(v=>v.trim().length>0&&v.length<=40);
  if (typeof value!=='string')return false;
  if (key==='start_window')return /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value);
  if (key==='tone')return ['concise','warm','formal'].includes(value);
  if (key==='signoff')return value.length>0&&value.length<=24&&/^[A-Za-z ,. !]+$/.test(value);
  return key==='briefing_detail'&&['short','standard'].includes(value);
}
export function learnedPreferences(journal:any[]):Map<string,any> {
  const entries=new Map<string,any>();
  for(const row of journal) {
    if(row.type==='kb_written')entries.set(row.kb_id,row);
    if(row.type==='kb_removed')entries.delete(row.kb_id);
  }
  return entries;
}
export function kbActionEntries(action:any,journal:any[],dailyCap=5):any[] {
  const active=learnedPreferences(journal);
  if (action.type==='kb_proposed') {
    if (!validPreference(action.key,action.value)) throw new Error('Invalid bounded knowledge preference');
    if (journal.some(row=>row.type==='kb_written'&&row.kb_id===action.kb_id))return [];
    const count=journal.filter(row=>row.type==='kb_written'&&localDate(row.ts)===localDate(action.ts)).length;
    if (count>=dailyCap)return [];
    return [{type:'kb_written',kb_id:action.kb_id,key:action.key,value:action.value}];
  }
  if(action.type==='kb_forgotten') {
    const row=active.get(action.kb_id);return row?[{type:'kb_removed',kb_id:row.kb_id,key:row.key,value:row.value}]:[];
  }
  return [];
}
export async function writeLearned(file:string,journal:any[]) {
  let body:string;try{body=await readFile(file,'utf8');}catch(error:any){if(error.code!=='ENOENT')throw error;body='# USER\n';}
  const active=[...learnedPreferences(journal).values()];
  const latest=new Map(active.map(row=>[row.key,row.kb_id]));
  const rows=active.filter(row=>['role_focus','location'].includes(row.key)||latest.get(row.key)===row.kb_id);
  const guidance=rows.length?'For single-value preferences, these current owner values override matching seed preferences above. Role and location entries are additions.':'No learned overrides; use the seed preferences above.';
  const learned='## Learned\n\n'+guidance+'\n\n'+rows.map(row=>`- [${row.kb_id}] ${row.key}: ${JSON.stringify(row.value).replace(/</g,'&lt;').replace(/>/g,'&gt;')}`).join('\n')+'\n';
  const marker=/^## Learned\s*\r?\n[\s\S]*?(?=^## |$(?![\s\S]))/m;
  const output=marker.test(body)?body.replace(marker,learned+'\n'):body.trimEnd()+'\n\n'+learned;
  if(output===body)return;
  await mkdir(dirname(file),{recursive:true});const temp=file+'.poll-tmp';await writeFile(temp,output,{encoding:'utf8',mode:0o600});await rename(temp,file);
}
