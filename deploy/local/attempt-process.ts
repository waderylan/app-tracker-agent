import { existsSync, readFileSync, renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export function reclaimDeadSimulatorLock(state: string, archive: string, alive = (pid: number) => {
  try { process.kill(pid, 0); return true; } catch (error: any) { if (error.code !== 'ESRCH') throw error; return false; }
}) {
  const lock = join(state, 'run.lock');
  if (!existsSync(lock)) return null;
  const owner = JSON.parse(readFileSync(lock, 'utf8'));
  if (!Number.isInteger(owner.pid) || owner.pid <= 0) throw Error('Unknown simulator lock owner');
  if (alive(owner.pid)) return null;
  mkdirSync(archive, { recursive: true });
  const preserved = join(archive, 'run-' + randomUUID() + '.lock');
  renameSync(lock, preserved);
  return { prior_pid: owner.pid, lock_ts: owner.ts, archived: preserved };
}
