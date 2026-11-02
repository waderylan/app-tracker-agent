import { createConnection, createServer, isIP, type Socket } from 'node:net';

export function socksConnect(host: string, port: number, proxyPort = 1055, timeoutMs = 10000, signal?: AbortSignal): Promise<Socket> {
  if (!isIP(host) && !/^[a-z0-9.-]+\.ts\.net$/i.test(host)) throw new Error('Ollama host must be an IP or tailnet hostname');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid target port');
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new Error('SOCKS connection cancelled')); return; }
    const socket = createConnection({ host: '127.0.0.1', port: proxyPort });
    let pending = Buffer.alloc(0), phase = 0;
    const fail = (error: Error) => { socket.destroy(); reject(error); };
    const abort = () => fail(new Error('SOCKS connection cancelled'));
    signal?.addEventListener('abort', abort, { once: true });
    socket.once('close', () => signal?.removeEventListener('abort', abort));
    socket.setTimeout(timeoutMs, () => fail(new Error('SOCKS connection timed out')));
    socket.once('error', fail);
    socket.once('connect', () => socket.write(Buffer.from([5, 1, 0])));
    const onData = (chunk: Buffer) => {
      pending = Buffer.concat([pending, chunk]);
      if (phase === 0 && pending.length >= 2) {
        if (pending[0] !== 5 || pending[1] !== 0) return fail(new Error('SOCKS authentication refused'));
        pending = pending.subarray(2); phase = 1;
        const target = Buffer.from(host);
        socket.write(Buffer.concat([Buffer.from([5, 1, 0, 3, target.length]), target, Buffer.from([port >> 8, port & 255])]));
      }
      if (phase === 1 && pending.length >= 5) {
        const size = pending[3] === 1 ? 10 : pending[3] === 4 ? 22 : pending[3] === 3 ? 7 + pending[4] : -1;
        if (size === -1 || pending[0] !== 5 || pending[1] !== 0) return fail(new Error('SOCKS target refused'));
        if (pending.length < size) return;
        phase = 2;
        socket.pause(); socket.removeListener('data', onData); socket.removeListener('error', fail); socket.setTimeout(0);
        if (pending.length > size) socket.unshift(pending.subarray(size));
        resolve(socket);
      }
    };
    socket.on('data', onData);
    socket.once('close', () => { if (phase !== 2) reject(new Error('SOCKS connection closed')); });
  });
}

export async function startForwarder(options: { targetHost: string; targetPort?: number; listenPort?: number; proxyPort?: number }) {
  const sockets = new Set<Socket>();
  const lifetime = new AbortController();
  const server = createServer(async client => {
    let remote: Socket | undefined;
    sockets.add(client);
    client.on('error', () => remote?.destroy());
    client.once('close', () => { sockets.delete(client); remote?.destroy(); }); client.pause();
    try {
      remote = await socksConnect(options.targetHost, options.targetPort ?? 11434, options.proxyPort, 10000, lifetime.signal);
      if (client.destroyed) { remote.destroy(); return; }
      sockets.add(remote); remote.once('close', () => sockets.delete(remote));
      remote.on('error', () => client.destroy()); remote.on('close', () => client.destroy());
      client.pipe(remote); remote.pipe(client);
    } catch { client.destroy(); }
  });
  await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(options.listenPort ?? 11435, '127.0.0.1', resolve); });
  return { server, async close() { lifetime.abort(); for (const socket of sockets) socket.destroy(); await new Promise<void>(r => server.close(() => r())); } };
}
