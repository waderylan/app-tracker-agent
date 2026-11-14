import { pollFixture } from '../fixtures/phase2/poll.ts';
import { registerTools } from '../../plugin/definitions.ts';
import { COMMAND_NAMES } from '../../plugin/command-names.ts';
import { createService } from '../../plugin/service.ts';
export async function fixture(messages?:any[],events?:any[],overrides:any={}) {
  const f=await pollFixture(messages,events);await f.run();
  const effects:any[]=[];
  const gmailDrafts=new Map<string,any>();
  const writes={async send(data:any){effects.push({kind:'mail',...data});return 'recorded-mail-1';},async draft(data:any){const id='gmail-draft-'+(gmailDrafts.size+1);gmailDrafts.set(id,data);return id;},async deleteDraft(id:string){gmailDrafts.delete(id);},async create(data:any){const id=await f.options.calendar.create(data);effects.push({kind:'calendar',...data});return id;}};
  const service=createService({...f.options,writes,...overrides});
  const tools=new Map<string,any>(),commands=new Map<string,any>();
  registerTools({registerTool:t=>tools.set(t.name,t),registerCommand:c=>commands.set(c.name,c)},()=>service);
  const call=async(name:string,input:any={})=>tools.get(name).execute('fixture-call',input);
  const tool=async(name:string,input:any={})=>{const r=await call(name,input);if(r.isError)throw new Error(r.content[0].text);return JSON.parse(r.content[0].text);};
  const command=async(name:string,args='',context:any={})=>(await commands.get(COMMAND_NAMES[name] ?? name).handler({senderId:f.config.approverIds[0],isAuthorizedSender:true,channel:'telegram',args,...context})).text;
  return {...f,service,effects,gmailDrafts,writes,tools,commands,call,tool,command};
}
