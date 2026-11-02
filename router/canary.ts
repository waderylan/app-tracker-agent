import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

export type CanaryResult = { email_id: string | null; hit: boolean };
export class CanaryHit extends Error { constructor() { super('Outgoing payload blocked by canary scan'); } }
export function canaryGuard(canaries: string[], record: (result: CanaryResult) => void | Promise<void> = () => {}) {
  if (canaries.some(value => typeof value !== 'string' || !value)) throw new Error('Invalid canary list');
  return async (payload: unknown, emailId: string | null) => {
    const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
    const hit = canaries.some(value => serialized.includes(value) || serialized.includes(JSON.stringify(value).slice(1,-1)));
    await record({ email_id: emailId, hit });
    if (hit) throw new CanaryHit();
  };
}
export async function loadCanaries(file: string): Promise<string[]> {
  const data = JSON.parse(await readFile(file, 'utf8'));
  if (!Array.isArray(data) || data.some(value => typeof value !== 'string' || !value)) throw new Error('Invalid canary list');
  return data;
}
export function scanStoredText(texts: string[], canaries: string[]): { scanned: number; hits: number } {
  return { scanned: texts.length, hits: texts.filter(text => canaries.some(value => text.includes(value))).length };
}
export function scanSqliteFiles(files: string[], canaries: string[]): { databases: number; scanned: number; hits: number } {
  const result = { databases: 0, scanned: 0, hits: 0 };
  for (const file of files) {
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
      for (const table of tables) {
        const name = String(table.name).replace(/"/g, '""');
        for (const row of db.prepare(`SELECT * FROM "${name}"`).iterate()) {
          const texts = Object.values(row).map(value => value instanceof Uint8Array ? Buffer.from(value).toString('utf8') : String(value));
          const scan = scanStoredText(texts, canaries); result.scanned += scan.scanned; result.hits += scan.hits;
        }
      }
      result.databases++;
    } finally { db.close(); }
  }
  return result;
}
