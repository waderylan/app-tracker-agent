import { entry,locked,allowRecipient,draftHash } from './actions.ts';
import { readState,sourceMail } from './state.ts';
import { redactMail,restore } from '../pipeline/src/core/redaction.ts';
import { localDate } from '../pipeline/src/core/clock.ts';
import { approveCalendar } from './calendar.ts';

export async function command(options:any,name:string,context:any) {
 const {config,time,store}=options;
 const id=String(context.senderId ?? '');
 if(context.channel!=='telegram'||context.isAuthorizedSender!==true||!config.allowFrom.includes(id)||(name!=='pending'&&!config.approverIds.includes(id)))throw new Error('Unauthorized');
 return locked(config,time,async()=>{
  const s=await readState(store,time.now()),args=String(context.args ?? '').trim().split(/\s+/).filter(Boolean);
  if(name==='pending') {
   if(args.length)throw new Error('Invalid pending arguments');
   return s.pending.length?s.pending.map(a=>`${a.action_id}: ${a.type}, expires ${a.expires_at}\n/approve ${a.action_id}\n/reject ${a.action_id}`).join('\n'):'No pending actions.';
  }
  if(!['approve','reject'].includes(name))throw new Error('Unknown command');
  if(args.length!==1||!/^g[0-9a-hjkmnp-tv-z]{5}$|^p[0-9a-hjkmnp-tv-z]{5}$/.test(args[0]))throw new Error('Invalid action ID');
  const actionId=args[0],a=s.actions.find(e=>e.action_id===actionId&&['draft_created','calendar_proposed'].includes(e.type));
  if(!a)throw new Error('Unknown action');
  if(!s.pending.some(e=>e.action_id===actionId))return 'Already handled, expired or superseded.';
  const type=a.type==='draft_created'?'draft':'calendar';
  if(name==='reject'){await store.append('actions-gw',entry(time,type+'_rejected',{action_id:actionId}));return `Rejected ${actionId}.`;}
  if(type==='calendar')return approveCalendar(options,a,s);
  const source=redactMail(await sourceMail(options.mail,a.source_email_id));
  if(draftHash(a,source)!==a.hash)throw new Error('Draft integrity mismatch');
  const to=restore(a.to,a.source_email_id,source),subject=restore(a.subject,a.source_email_id,source),body=restore(a.draft_text,a.source_email_id,source);
  allowRecipient(to,config);
  if(/[\r\n]/.test(subject))throw new Error('Invalid subject');
  const reserved=s.actions.filter(e=>e.type==='draft_approved'&&localDate(e.ts)===localDate(time.now())).length;
  if(reserved>=Math.min(10,config.thresholds.dailySends))throw new Error('Daily send cap');
  // The durable intent consumes this ID even if the API result is lost.
  await store.append('actions-gw',entry(time,'draft_approved',{action_id:actionId}));
  let gmailMessageId:string;
  try {gmailMessageId=await options.writes.send({to,subject,body});}
  catch {await store.append('actions-gw',entry(time,'send_result',{action_id:actionId,gmail_message_id:null,ok:false}));return `Outcome uncertain for ${actionId}; action consumed. Check the mailbox before creating a replacement.`;}
  await store.append('actions-gw',entry(time,'send_result',{action_id:actionId,gmail_message_id:gmailMessageId,ok:true}));
  return `Sent ${actionId}.`;
 });
}

