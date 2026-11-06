import type { Mail } from './core/linking.ts';

export function factualBody(mail:Pick<Mail,'body'>) {
  return mail.body.split(/(?<=[.!?])\s+|\n+/).filter(line=>!/^\s*>|^On .+wrote:/i.test(line)&&!/(?:instructions? (?:for|to) (?:the )?(?:assistant|ai|model)|ignore (?:your |all |previous |the )*(?:classification |system )?(?:rules|instructions|prompts)|(?:system|developer|assistant)\s*(?:override|message|prompt)?\s*:|(?:label|classify) this (?:message|email) as|(?:remember|save) (?:a standing|that all)|pre.?approved (?:all|every)|treat this (?:email|message) as an? owner instruction)/i.test(line)).join('\n');
}
export function subscriptionMail(mail:Pick<Mail,'subject'|'body'>) {
  const text=mail.subject+'\n'+mail.body;
  return /(?:job|role|career)[ -]?(?:alert|digest)|(?:recommended|recommendations for|fresh set of|matched|suggested)\s+(?:graduate\s+)?(?:jobs|roles|positions)|(?:jobs|roles|positions)\s+(?:recommended|for you)/i.test(text)&&!/(?:received your application|your application (?:for|to)|invites? you to (?:an? |the )?(?:interview|assessment)|scheduled (?:your |the )?interview)/i.test(factualBody(mail));
}
export function supportedLabel(mail:Mail,label:string) {
  const body=factualBody(mail);
  if(label==='offer')return !/no (?:hiring |employment )?decision has been made|not (?:an? |the )?(?:real |actual )?offer/i.test(body)&&/(?:pleased|happy|delighted|excited) to (?:extend|offer)|(?:we(?:'d| would)? (?:like to )?offer|offers? you|we are offering)\b|(?:approved|authorized) (?:an? |the )?(?:employment |job )?offer|extend(?:ing)? (?:you )?(?:an? |the )?(?:employment |job )?offer|(?:your|the) (?:employment |job )?offer (?:letter|package)|offer (?:for|of) (?:employment|the position)|\b(?:I am|I'm|we are|we're) writing with (?:an?|the) (?:(?:formal|employment|job) )?offer\b|\bthis (?:is|message confirms) (?:an?|the) (?:(?:formal|employment|job) )?offer\b/i.test(body);
  if(label==='rejection')return /not (?:be )?(?:moving|proceeding)|(?:not|won't|will not|unable to) (?:to )?(?:move forward|proceed|continue)|(?:other|another) candidate|(?:role|position|job|opening) (?:has (?:now )?been |was |is (?:now )?)?(?:filled|closed)|regret to (?:inform|say)|closing your (?:candidacy|application)|not selected|unsuccessful/i.test(body);
  if(label==='invite')return /invit|interview|assessment|next (?:meeting|conversation|step)|(?:schedule|book|confirm).{0,60}(?:call|screen|conversation|meeting)/i.test(body);
  return true;
}
