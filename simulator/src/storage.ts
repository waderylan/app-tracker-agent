import { appendFile, mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

export async function readJson(path: string, fallback?: any) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error: any) { if (error.code === 'ENOENT' && fallback !== undefined) return fallback; throw error; }
}
export async function saveJson(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
  await rename(temporary, path);
}
export async function append(path: string, value: unknown) {
  await mkdir(dirname(path), { recursive: true });
  await appendFile(path, JSON.stringify(value) + '\n', { mode: 0o600 });
}
export async function readLines(path: string) {
  try {
    const text = await readFile(path, 'utf8');
    if (text && !text.endsWith('\n')) throw new Error(`Incomplete JSONL: ${path}`);
    return text.split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch (error: any) { if (error.code === 'ENOENT') return []; throw error; }
}
export async function locked<T>(path: string, action: () => Promise<T>): Promise<T> {
  await mkdir(dirname(path), { recursive: true });
  let file;
  try { file = await open(path, 'wx'); } catch (error: any) { if (error.code === 'EEXIST') throw new Error('Another simulator operation holds the run lock; inspect the process before removing a stale lock'); throw error; }
  try { await file.writeFile(JSON.stringify({ pid: process.pid, ts: new Date().toISOString() })); return await action(); }
  finally { await file.close(); await unlink(path); }
}
