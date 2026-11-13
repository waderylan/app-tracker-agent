// The owner's ignored environment file lives in the main checkout, not in worktrees.
// A3_ENV_FILE overrides the path. Values are returned to callers and never printed.
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join,dirname } from 'node:path';
import { root } from './live-agent.ts';

export const ENV_FILE = process.env.A3_ENV_FILE ?? join(dirname(execFileSync('git',['rev-parse','--path-format=absolute','--git-common-dir'],{cwd:root,encoding:'utf8',windowsHide:true}).trim()),'deploy/.env');

function entries(): Map<string, string> {
  if (!existsSync(ENV_FILE)) throw new Error(`Owner environment file not found: ${ENV_FILE} (set A3_ENV_FILE)`);
  const map = new Map<string, string>();
  for (const line of readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) map.set(match[1], match[2].trim());
  }
  return map;
}

export function ownerEnv(name: string): string {
  const value = entries().get(name);
  if (!value) throw new Error(`${name} is not set in ${ENV_FILE}`);
  return value;
}

export function ownerSecrets(): string[] {
  return [...entries()].filter(([key, value]) => /(KEY|SECRET|TOKEN|PASSWORD)/.test(key) && value.length >= 12).map(([, value]) => value);
}
