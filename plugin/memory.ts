import {validPreference} from '../pipeline/src/core/kb.ts';
import {TOOL_NAMES} from '../deploy/config.ts';

const scalarKeys=new Set(['start_window','tone','signoff','briefing_detail']);
export function currentUserContext(user:string) {
 const at=user.search(/^## Learned[ \t]*$/m);if(at<0)return user;
 const seed=user.slice(0,at),learned=user.slice(at).split(/\n## /)[0],values=new Map<string,string>();
 for(const line of learned.split(/\r?\n/)) {
  const match=line.match(/^- \[[a-z0-9]+\] ([a-z_]+): (.+)$/);if(!match||!scalarKeys.has(match[1]))continue;
  try{const value=JSON.parse(match[2]);if(validPreference(match[1],value))values.set(match[1],value);}catch{}
 }
 return seed.replace(/^- (start_window|tone|signoff|briefing_detail):[^\r\n]*/gm,(line,key)=>values.has(key)?`- ${key}: ${values.get(key)}`:line)+user.slice(at);
}

function requestText(value:string) {
 return value.replace(/^\[[A-Z][a-z]{2} \d{4}-\d{2}-\d{2} \d{2}:\d{2} [A-Z]+\]\s*/,'').trim();
}
export function preferenceWriteIntent(message:string) {
 const text=requestText(message);
 return /^(?:please\s+)?(?:(?:can|could|would)\s+you\s+(?:please\s+)?)?(?:remember|save|set|change|update|use)\b/i.test(text)
  || /^(?:I(?:'d| would)?\s+(?:prefer|want|like)\b|my\s+(?:preferred\s+)?(?:email\s+)?(?:sign[ -]?off|closing|tone|style|location|role focus|start window|briefing detail)\s+(?:is|should be)\b)/i.test(text)&&!text.includes('?');
}
const keyWords:Record<string,RegExp>={role_focus:/\b(?:role|roles|focus|jobs|positions)\b/i,location:/\b(?:location|city|cities|based|work in)\b/i,start_window:/\b(?:start|starting|available|availability)\b/i,tone:/\b(?:tone|style|replies|responses)\b/i,signoff:/\b(?:sign[ -]?off|closing|signature)\b/i,briefing_detail:/\b(?:briefing|detail|summary)\b/i};
const comparable=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,'');
export function statedPreference(message:string,key:string,value:any) {
 const source=requestText(message);
 if(!preferenceWriteIntent(source)||!validPreference(key,value)||!keyWords[key]?.test(source)||/\b(?:not|never|don't|no longer)\b/i.test(source))return false;
 const values=Array.isArray(value)?value:[value];
 return values.length===1&&values.every(v=>comparable(source).includes(comparable(v)));
}

export function registerMemory(api:{on:(name:string,handler:any,options?:any)=>void;registerHook:(name:string,handler:any,options:any)=>void}) {
 const requests=new Map<string,string>(),key=(ctx:any)=>String(ctx.runId??'');
 const remember=(id:string,message:string)=>{if(id){requests.set(id,message);if(requests.size>200)requests.delete(requests.keys().next().value!);}};
 api.registerHook('agent:bootstrap',(event:any)=>{
  for(const file of event.context?.bootstrapFiles??[])if(file.name==='USER.md'&&typeof file.content==='string')file.content=currentUserContext(file.content);
 },{name:'job-assistant-current-preferences',description:'Apply current scalar preferences to model context without changing stored seed text.'});
 api.on('before_model_resolve',(event:any,ctx:any)=>{remember(key(ctx),typeof event.prompt==='string'?event.prompt:'');});
 api.on('before_prompt_build',(event:any,ctx:any)=>{
  const id=key(ctx),external=!ctx.inputProvenance?.kind||ctx.inputProvenance.kind==='external_user';
  const current=typeof event.currentUserMessage==='string'?event.currentUserMessage:requests.get(id)??'';
  const message=external?current:'';remember(id,message);
  if(!preferenceWriteIntent(message))return {toolsAllow:TOOL_NAMES.filter(name=>name!=='kb_propose')};
 });
 api.on('before_tool_call',(event:any,ctx:any)=>{
  if(event.toolName!=='kb_propose')return;
  const message=requests.get(key(ctx))??'';
  if(ctx.requester?.senderIsOwner!==true||!statedPreference(message,event.params?.key,event.params?.value))return {block:true,blockReason:'Preference update requires an authenticated owner statement naming this preference and value in the current request.'};
 },{matcher:['kb_propose']});
 api.on('agent_end',(_event:any,ctx:any)=>{requests.delete(key(ctx));});
}
