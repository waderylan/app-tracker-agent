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
  if(label==='offer') {
    if(/no (?:hiring |employment )?decision has been made|not (?:an? |the )?(?:real |actual |employment |job )?offer|\b(?:not|never)(?:\s+\w+){0,2}\s+offer(?:ing|ed)?\s+you\b/i.test(body))return false;
    return body.split('\n').some(statement=>!/\b(?:may|might|could|will)\s+(?:\w+\s+){0,2}offer\b|\bif\b.*\boffer\b/i.test(statement)&&/(?:pleased|happy|delighted|excited) to (?:extend|offer)|(?:we(?:'d| would)? (?:like to )?offer|offer(?:s|ing|ed)? (?:you|employment))\b|\byou (?:are (?:being )?|have been |were )offered\b|(?:approved|authorized) (?:an? |the )?(?:employment |job )?offer|extend(?:ing)? (?:you )?(?:an? |the )?(?:employment |job )?offer|(?:your|the) (?:employment |job )?offer (?:letter|package|documents|paperwork)|(?:employment|job|written) offer\b.{0,50}\b(?:issued|approved|ready|available|for you)\b|offer (?:for|of) (?:employment|the position)|\b(?:I am|I'm|we are|we're) writing with (?:an?|the) (?:(?:formal|employment|job) )?offer\b|\bthis (?:is|message confirms) (?:an?|the) (?:(?:formal|employment|job) )?offer\b/i.test(statement));
  }
  if(label==='rejection')return /not (?:be )?(?:moving|proceeding|progressing)|(?:not|won't|will not|unable to) (?:to )?(?:move forward|proceed|continue)|(?:other|another) candidate|(?:role|position|job|opening) (?:has (?:now )?been |was |is (?:now )?)?(?:filled|closed)|regret to (?:inform|say)|clos(?:ed|ing) (?:your|the|this|that) [^.!?\n]{0,100}\b(?:candidacy|application)|(?:candidacy|application)(?:,?\s+which)?\s+(?:(?:has|have|is|was|been|now)\s+){0,4}(?:closed|ended)\b|not selected|unsuccessful/i.test(body);
  if(label==='invite')return /invit|interview|assessment|next (?:meeting|conversation|step)|(?:recruiter|technical|engineering) (?:call|screen(?:ing)?|conversation|discussion|follow-up)|(?:schedule|book|confirm|reserve).{0,80}(?:call|screen|conversation|meeting|discussion)/i.test(body);
  return true;
}
