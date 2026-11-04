import { randomUUID } from 'node:crypto';
import { readFile, realpath, stat, writeFile, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export function assertBucketMount(path: string, mountInfo: string, owner: { uid: number; mode: number }, uid: number) {
  const unescape = (value: string) => value.replace(/\\([0-7]{3})/g, (_, code) => String.fromCharCode(parseInt(code, 8)));
  const mount = mountInfo.split('\n').map(line => line.split(' ')).find(fields => unescape(fields[4] ?? '') === path);
  const separator = mount?.indexOf('-') ?? -1;
  if (!mount || separator < 0 || !/gcsfuse/.test(mount.slice(separator + 1, separator + 3).join(' '))) throw new Error('State bucket must be a GCS FUSE mount');
  if (!mount[5].split(',').includes('rw') || !mount[separator + 3]?.split(',').includes('rw')) throw new Error('State bucket mount must be writable');
  if (owner.uid !== uid || (owner.mode & 0o777) !== 0o700) throw new Error('State bucket requires runtime ownership and mode 700');
}

export async function verifyBucketMount(path: string, localTest = false) {
  if (!(await stat(path)).isDirectory() || (!localTest && await realpath(path) !== resolve(path))) throw new Error('State bucket path must be an existing directory without symlinks');
  if (!localTest) {
    const uid = process.getuid?.();
    if (uid === undefined || uid === 0) throw new Error('State bucket requires a non-root runtime');
    assertBucketMount(path, await readFile('/proc/self/mountinfo', 'utf8'), await stat(path), uid);
  }
  const probe = join(path, `.startup-probe-${randomUUID()}`), marker = randomUUID();
  await writeFile(probe, marker, { flag: 'wx', mode: 0o600 });
  try {
    if (await readFile(probe, 'utf8') !== marker) throw new Error('State bucket write was not visible');
    if (!localTest && ((await stat(probe)).mode & 0o777) !== 0o600) throw new Error('State bucket files require mode 600');
  } finally { await unlink(probe); }
}
