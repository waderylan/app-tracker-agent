import { randomUUID } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { clock } from '../core/clock.ts';

export interface TelegramSink {
  send(text: string, key: string): Promise<string>;
}

export class TelegramSendError extends Error {
  status: number | undefined;
  retryAfterSeconds: number | undefined;

  constructor(status?: number, retryAfterSeconds?: number) {
    super(status ? `Telegram send failed (${status})` : 'Telegram send failed');
    this.name = 'TelegramSendError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function validateMessage(text: string, key: string) {
  if (!text.trim() || text.length > 4096) throw new Error('Telegram text must contain 1-4096 characters');
  if (!key.trim()) throw new Error('Telegram message key is required');
}

export function createTelegramSink(options: { token: string; chatId: string; baseUrl?: string; timeoutMs?: number }): TelegramSink {
  const { token, chatId, timeoutMs = 10_000 } = options;
  if (!/^[A-Za-z0-9_:-]+$/.test(token) || !/^-?\d+$/.test(chatId)) throw new Error('Invalid Telegram configuration');
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('Invalid Telegram timeout');
  const base = new URL(options.baseUrl ?? 'https://api.telegram.org');
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if ((base.protocol !== 'https:' && !(base.protocol === 'http:' && loopback)) || base.username || base.password || base.search || base.hash || base.pathname !== '/') throw new Error('Invalid Telegram API origin');
  const endpoint = new URL(`/bot${token}/sendMessage`, base);

  return {
    async send(text, key) {
      validateMessage(text, key);
      let response: Response;
      let body: any;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        body = await response.json();
      } catch {
        throw new TelegramSendError();
      }
      if (!response.ok || body?.ok !== true || !Number.isSafeInteger(body.result?.message_id) || body.result.message_id <= 0) {
        const retry = body?.parameters?.retry_after ?? Number(response.headers.get('retry-after'));
        const status = response.ok && Number.isInteger(body?.error_code) ? body.error_code : response.status;
        throw new TelegramSendError(status, Number.isFinite(retry) && retry > 0 ? retry : undefined);
      }
      return String(body.result.message_id);
    },
  };
}

export function createFileTelegramSink(path: string, options: { clock?: { now(): Date } } = {}): TelegramSink {
  const time = options.clock ?? clock();
  let pending = Promise.resolve();
  return {
    send(text, key) {
      validateMessage(text, key);
      const messageId = `file-${randomUUID()}`;
      const line = JSON.stringify({ v: 1, ts: time.now().toISOString(), key, text, message_id: messageId }) + '\n';
      const write = pending.then(async () => {
        await mkdir(dirname(path), { recursive: true });
        await appendFile(path, line, { encoding: 'utf8', mode: 0o600 });
      });
      pending = write.catch(() => {});
      return write.then(() => messageId);
    },
  };
}
