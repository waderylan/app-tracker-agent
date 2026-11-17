import { connectGateway } from '../../../deploy/gateway.ts';
import type { TelegramSink } from './telegram.ts';

export const ALERTS_SESSION = 'agent:main:alerts';

export function createAlertsInjector(password: string, url = 'ws://127.0.0.1:18789', timeoutMs = 5000) {
  return async (text: string) => {
    const rpc = await connectGateway(password, url, timeoutMs);
    try {
      await rpc.request('sessions.create', { key: ALERTS_SESSION, agentId: 'main', displayName: 'Alerts', visibility: 'shared' });
      await rpc.request('chat.inject', { sessionKey: ALERTS_SESSION, message: text });
    } finally { rpc.close(); }
  };
}

// The web note mirrors a delivered Telegram message (L78); its failure never affects delivery.
export function mirrorToWebChat(sink: TelegramSink, inject: (text: string) => Promise<void>): TelegramSink {
  return {
    async send(text, key) {
      const id = await sink.send(text, key);
      await inject(text).catch(error => {
        const reason = error instanceof Error && /^Gateway [A-Za-z0-9 :_.]{1,80}$/.test(error.message) ? error.message : 'unknown';
        console.error(JSON.stringify({ event: 'webchat_mirror_failed', reason }));
      });
      return id;
    },
  };
}
