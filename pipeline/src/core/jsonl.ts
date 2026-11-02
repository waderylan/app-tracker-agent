import { appendFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { localDate } from './clock.ts';
import { validate } from './contracts.ts';
import { streams, type Stream } from './enums.ts';

export function jsonl(root: string) {
  const pending = new Map<string, Promise<void>>();
  return {
    append(stream: Stream, entry: any): Promise<void> {
      if (!streams.includes(stream)) throw new Error('Unknown stream');
      validate(stream, entry);
      const path = join(root, `${stream}-${localDate(entry.ts)}.jsonl`);
      const line = JSON.stringify(entry) + '\n';
      const task = (pending.get(path) ?? Promise.resolve()).then(async () => {
        await mkdir(root, { recursive: true });
        await appendFile(path, line, { encoding: 'utf8', mode: 0o600 });
      });
      pending.set(path, task.catch(() => {}));
      return task;
    },
    async readAll(selected: Stream[], range: { since?: string; until?: string } = {}): Promise<any[]> {
      if (selected.some(stream => !streams.includes(stream))) throw new Error('Unknown stream');
      await Promise.all(pending.values());
      let files: string[];
      try { files = await readdir(root); } catch (error: any) { if (error.code === 'ENOENT') return []; throw error; }
      const entries = [];
      for (const file of files.sort()) {
        const stream = selected.find(name => new RegExp(`^${name}-\\d{4}-\\d{2}-\\d{2}\\.jsonl$`).test(file));
        if (!stream) continue;
        const body = await readFile(join(root, file), 'utf8');
        if (body && !body.endsWith('\n')) throw new Error(`Incomplete JSONL: ${file}`);
        for (const line of body.split('\n').filter(Boolean)) {
          const entry = JSON.parse(line);
          validate(stream, entry);
          if ((!range.since || Date.parse(entry.ts) >= Date.parse(range.since)) && (!range.until || Date.parse(entry.ts) <= Date.parse(range.until))) entries.push(entry);
        }
      }
      return entries.sort((a, b) => Date.parse(a.ts) - Date.parse(b.ts));
    },
  };
}
