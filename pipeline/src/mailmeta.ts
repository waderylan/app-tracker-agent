import type { MailSource } from './adapters/sources.ts';
import { bodyHash } from './core/linking.ts';
import type { Mail } from './core/linking.ts';
import { emailId } from './core/ids.ts';

export type MailMeta = Omit<Mail, 'body' | 'inReplyTo' | 'references'> & {bodyHash?:string};

// Gmail's per-minute quota cannot cover reading the whole inbox on every poll or tool call.
// Each message is read once; its metadata and time review are kept in the journal as mail_seen rows.
export function seenMail(journal: any[]) {
  const seen = new Map<string, { meta: MailMeta; review: string[] }>();
  for (const row of journal) if (row.type === 'mail_seen') seen.set(row.email_id, { meta: { id: row.gmail_id, messageId: row.message_id, threadId: row.thread_id, from: row.sender, subject: row.subject, receivedAt: row.received_at, bodyHash:row.body_hash }, review: row.review });
  return seen;
}

export function seenFields(mail: MailMeta & {body?:string}, review: string[]) {
  return { email_id: emailId(mail.messageId), gmail_id: mail.id, message_id: mail.messageId, thread_id: mail.threadId, sender: mail.from, subject: mail.subject, received_at: mail.receivedAt, review, ...(typeof mail.body==='string'?{body_hash:bodyHash(mail.body)}:{}) };
}

// IDs are cheap to list; receipt dates cannot identify messages newly moved into the inbox.
export async function unseenMail(mail: MailSource, seen: ReturnType<typeof seenMail>) {
  const known = new Set([...seen.values()].map(item => item.meta.id));
  return (await mail.list('1970-01-01T00:00:00.000Z')).filter(id => !known.has(id));
}
