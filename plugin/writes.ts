import { spawn } from 'node:child_process';
export function approvedWrites(options:{account:string;calendarId:string;executable?:string;env?:NodeJS.ProcessEnv;run?:(args:string[],body?:string)=>Promise<any>}) {
 if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(options.account)||!options.calendarId||options.calendarId.startsWith('-'))throw new Error('Invalid writer configuration');
 const run=options.run ?? ((args:string[],body?:string)=>new Promise<any>((resolve,reject)=>{
   const child=spawn(options.executable ?? 'gog',['--account',options.account,'--client','pipeline','--json','--no-input',...args],{env:options.env ?? process.env,windowsHide:true,stdio:['pipe','pipe','pipe']});
   let stdout='',size=0,done=false;
   const timer=setTimeout(()=>{child.kill();finish();},60000);
   function finish(data?:any) {if(done)return;done=true;clearTimeout(timer);if(data)resolve(data);else reject(new Error('External write outcome uncertain; do not retry this action'));}
   child.on('error',()=>finish());child.stderr.resume();
   child.stdout.on('data',chunk=>{size+=chunk.length;if(size>1024*1024){child.kill();finish();}else stdout+=chunk;});
   child.on('close',code=>{if(code!==0){finish();return;}try{finish(JSON.parse(stdout));}catch{finish();}});
   child.stdin.on('error',()=>{});child.stdin.end(body);
 }));
 return {
  async send(input:{to:string;subject:string;body:string}) {
   if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(input.to)||/[\r\n]/.test(input.subject))throw new Error('Invalid send');
   const data=await run(['gmail','send','--to',input.to,'--subject',input.subject,'--body-file','-'],input.body);
   const id=data.messageId ?? data.id;if(typeof id!=='string'||!id)throw new Error('External write outcome uncertain');return id;
  },
  async draft(input:{to:string;subject:string;body:string;replyTo:string}) {
   if(!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(input.to)||/[\r\n]/.test(input.subject)||!/^[a-zA-Z0-9_-]+$/.test(input.replyTo))throw new Error('Invalid draft');
   const data=await run(['--gmail-no-send','gmail','drafts','create','--to',input.to,'--subject',input.subject,'--body-file','-','--reply-to-message-id',input.replyTo],input.body);
   const id=data.draftId ?? data.id ?? data.draft?.id;if(typeof id!=='string'||!id)throw new Error('External write outcome uncertain');return id;
  },
  async deleteDraft(id:string) {
   if(!/^[a-zA-Z0-9_-]+$/.test(id))throw new Error('Invalid draft');
   await run(['--gmail-no-send','gmail','drafts','delete',id,'--force']);
  },
  async create(input:{title:string;start:string;end:string;description:string}) {
   const data=await run(['calendar','create',options.calendarId,'--summary',input.title,'--from',input.start,'--to',input.end,'--description',input.description,'--send-updates','none']);
   const id=data.event?.id ?? data.id;if(typeof id!=='string'||!id)throw new Error('External write outcome uncertain');return id;
  }
 };
}
