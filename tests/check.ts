import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const suite = process.argv[2];
if (!suite || !/^[a-z0-9-]+$/.test(suite)) throw new Error('Usage: node tests/check.ts <suite>');
const dir = join(root, 'tests', suite);
const files = readdirSync(dir).filter(name => name.endsWith('.test.ts')).map(name => join(dir, name));
if (!files.length) throw new Error(`No tests for ${suite}`);
const result = spawnSync(process.execPath, ['--test', ...files], { cwd: root, encoding: 'utf8', env: { ...process.env, NODE_NO_WARNINGS: '1' }, maxBuffer: 8 * 1024 * 1024 });
const status = result.status === 0 && !result.error ? 'PASS' : 'FAIL';
const output = `Suite: ${suite}\nNode: ${process.version}\n${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}\n${status}\n`;
mkdirSync(join(root, 'evidence/checks'), { recursive: true });
writeFileSync(join(root, 'evidence/checks', `${suite}.txt`), output);
process.stdout.write(output);
process.exitCode = status === 'PASS' ? 0 : 1;
