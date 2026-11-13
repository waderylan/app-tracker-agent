import { createHash } from 'node:crypto';
import { emailId } from './ids.ts';

export type Mail = {
  id: string; messageId: string; threadId: string; from: string; subject: string; receivedAt: string;
  inReplyTo?: string; references?: string[]; body: string;
};
export type LinkMessage = { emailId: string; recordId: string | null; messageId: string; threadId: string; subject: string; label: string; receivedAt: string; duplicateOf?: string | null; bodyHash?: string };
export type LinkRecord = { id: string; company: string; role: string; since?: string };
export function normalizeCompany(value: string): string {
  return value.toLowerCase().replace(/\b(?:incorporated|inc|llc|ltd|corp|corporation)\b/g, '').replace(/[^a-z0-9]/g, '');
}
export function senderAddress(from: string): string {
  return (from.match(/<([^>]+)>/)?.[1] ?? from).trim().toLowerCase();
}
export function domainMatch(domain: string, list: string[]): boolean {
  return list.some(allowed => domain === allowed.toLowerCase() || domain.endsWith(`.${allowed.toLowerCase()}`));
}
export function senderCompany(from: string, ats: string[] = []): string {
  const address = senderAddress(from), domain = address.split('@')[1] ?? '';
  const display = from.includes('<') ? from.slice(0, from.indexOf('<')).replace(/["']/g, '').trim() : '';
  if (display && !/^(?:greenhouse|lever|workday|recruiter|recruiting|talent|careers|no.?reply|hiring team)$/i.test(display)) return display.replace(/\s+(?:Recruiting|Talent|Careers)(?: Team)?$/i, '');
  if (domainMatch(domain, ats)) {
    const vendor = ats.find(v => domain === v || domain.endsWith(`.${v}`))!;
    const tenant = domain.slice(0, -(vendor.length + 1));
    return tenant || address.split('@')[0].replace(/(?:no.?reply|notifications?|jobs|recruiting)[+._-]?/gi, '').trim();
  }
  return domain.split('.').slice(0, -1).join('.') || domain;
}
export function similarRole(a: string, b: string): boolean {
  const normalize = (s: string) => s.toLowerCase().replace(/\b(?:position|role)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const x = normalize(a), y = normalize(b);
  if (!x || !y || ['unknown','unspecified'].includes(x) || ['unknown','unspecified'].includes(y)) return false;
  if (x === y) return true;
  const left = new Set(x.split(' ')), right = new Set(y.split(' '));
  return [...left].filter(word => right.has(word)).length / new Set([...left,...right]).size >= 0.8;
}
export function linkMail(mail: Mail, company: string, role: string, messages: LinkMessage[], records: LinkRecord[]): { recordId: string; by: 'header' | 'thread' | 'company_role' } | null {
  const linked = messages.filter(m => m.recordId && !m.duplicateOf);
  const parents=mail.inReplyTo ? mail.inReplyTo.match(/<[^>]+>/g) ?? [mail.inReplyTo] : [];
  const refs = [...parents, ...[...(mail.references ?? [])].reverse()];
  for (const ref of refs) {
    const hit = linked.find(m => m.emailId === emailId(ref));
    if (hit) return { recordId: hit.recordId!, by:'header' };
  }
  const thread = mail.threadId && linked.filter(m => m.threadId === mail.threadId).sort((a,b) => Date.parse(b.receivedAt)-Date.parse(a.receivedAt))[0];
  if (thread) return { recordId:thread.recordId!, by:'thread' };
  const key = normalizeCompany(company);
  if(['','unknown','unspecified'].includes(key))return null;
  const candidates = records.filter(r => key && normalizeCompany(r.company) === key && similarRole(r.role,role) && (!r.since || Date.parse(mail.receivedAt) >= Date.parse(r.since)));
  return candidates.length === 1 ? { recordId:candidates[0].id, by:'company_role' } : null;
}
export function normalizedSubject(value: string): string {
  return value.replace(/^(?:(?:re|fw|fwd):\s*)+/i, '').trim().replace(/\s+/g, ' ').toLowerCase();
}
export function bodyHash(body:string) {return createHash('sha256').update(body.replace(/\r\n/g,'\n').trim()).digest('hex');}
export function duplicateMail(mail: Mail, label: string, messages: LinkMessage[]): string | null {
  if (!mail.threadId) return null;
  return messages.find(m => !m.duplicateOf && m.emailId !== emailId(mail.messageId) && m.threadId === mail.threadId && m.label === label && m.bodyHash === bodyHash(mail.body) && normalizedSubject(m.subject) === normalizedSubject(mail.subject) && Math.abs(Date.parse(m.receivedAt)-Date.parse(mail.receivedAt)) <= 86400000)?.emailId ?? null;
}
