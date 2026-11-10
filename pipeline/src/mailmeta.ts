import type { MailSource } from './adapters/sources.ts';
import type { Mail } from './core/linking.ts';
import { emailId } from './core/ids.ts';

export type MailMeta = Omit<Mail, 'body' | 'inReplyTo' | 'references'>;

// Gmail's per-minute quota cannot cover reading the whole inbox on every poll or tool call.
// Each message is read once; its metadata and time review are kept in the journal as mail_seen rows.
export function seenMail(journal: any[]) {
  const seen = new Map<string, { meta: MailMeta; review: string[] }>();
  for (const row of journal) if (row.type === 'mail_seen') seen.set(row.email_id, { meta: { id: row.gmail_id, messageId: row.message_id, threadId: row.thread_id, from: row.sender, subject: row.subject, receivedAt: row.received_at }, review: row.review });
  return seen;
}

export function seenFields(mail: MailMeta, review: string[]) {
  return { email_id: emailId(mail.messageId), gmail_id: mail.id, message_id: mail.messageId, thread_id: mail.threadId, sender: mail.from, subject: mail.subject, received_at: mail.receivedAt, review };
}

// Gmail ids of listed messages that have no mail_seen row. The listing starts two days before the newest known message.
export async function unseenMail(mail: MailSource, seen: ReturnType<typeof seenMail>) {
  const known = new Set([...seen.values()].map(item => item.meta.id));
  const newest = Math.max(0, ...[...seen.values()].map(item => Date.parse(item.meta.receivedAt)));
  const since = new Date(newest ? newest - 2 * 86400000 : 0).toISOString();
  return (await mail.list(since)).filter(id => !known.has(id));
}
