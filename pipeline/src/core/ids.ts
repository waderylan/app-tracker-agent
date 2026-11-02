import { createHash, randomBytes } from 'node:crypto';

export const alphabet = '0123456789abcdefghjkmnpqrstvwxyz';
export function emailId(messageId: string): string {
  if (!messageId.trim()) throw new Error('Message-ID is required');
  return createHash('sha256').update(messageId.trim().replace(/[<>]/g, '').toLowerCase()).digest('hex').slice(0, 16);
}
export function actionId(writer: 'g' | 'p' | 'k'): string {
  return writer + [...randomBytes(5)].map(byte => alphabet[byte & 31]).join('');
}
export function recordId(): string {
  return 'r' + [...randomBytes(6)].map(byte => alphabet[byte & 31]).join('');
}
