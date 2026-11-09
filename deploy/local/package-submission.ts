// Builds the submission ZIP and checks it (PRODUCT_SPEC 12.6, L62).
//
//   node deploy/local/package-submission.ts
//
// The ZIP holds exactly the Git-tracked files of the current checkout, with README.md at its
// root, so ignored files (account registry, .env, scratch) cannot enter it. Before it is
// accepted, every text file is searched for the literal secret values in the owner's ignored
// deploy/.env, for secret-shaped strings and for Tailscale share links.
//
// Output: scratch/submission/rylan_wade_a3.zip and evidence/checks/submission-checklist.txt.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './live-agent.ts';

const ZIP_NAME = 'rylan_wade_a3.zip';
const ENV_FILE = join(root, '../../hw3/deploy/.env');
const SHAPES: [string, RegExp][] = [
  ['Tailscale auth key', /tskey-[A-Za-z0-9-]{10,}/],
  ['Tailscale share link', /login\.tailscale\.com\/admin\/invite\/[A-Za-z0-9]+/],
  ['NVIDIA key', /nvapi-[A-Za-z0-9_-]{20,}/],
  ['Tavily key', /tvly-[A-Za-z0-9_-]{16,}/],
  ['Google API key', /AIza[0-9A-Za-z_-]{30,}/],
  ['Telegram bot token', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function secretValues(): string[] {
  if (!existsSync(ENV_FILE)) throw new Error('The owner\'s deploy/.env is needed to search for literal secrets: ' + ENV_FILE);
  return readFileSync(ENV_FILE, 'utf8').split('\n').map(line => line.match(/^[A-Z0-9_]*(KEY|SECRET|TOKEN|PASSWORD)[A-Z0-9_]*=(.+)$/)?.[2]?.trim()).filter((value): value is string => !!value && value.length >= 12);
}

export function packageSubmission() {
  const files = git('ls-files').split('\n').filter(Boolean);
  const secrets = secretValues();
  const findings: string[] = [];
  const texts = new Map<string, string>();
  for (const file of files) {
    const buffer = readFileSync(join(root, file));
    if (buffer.includes(0)) continue; // binary
    const text = buffer.toString('utf8');
    texts.set(file, text);
    if (secrets.some(value => text.includes(value))) findings.push(`${file}: contains a literal value from deploy/.env`);
    // The instructor's documents and scripts carry example keys and links; only literal values are checked there.
    if (!file.startsWith('docs/assignment/')) for (const [label, pattern] of SHAPES) if (pattern.test(text)) findings.push(`${file}: ${label}`);
  }

  const read = (file: string) => texts.get(file) ?? '';
  const checks: [string, boolean][] = [
    ['README.md at the ZIP root', files.includes('README.md')],
    ['README states the private-task policy', /private-task policy \(L60\)/i.test(read('README.md'))],
    ['PROCESS_LOG.md has its five sections filled in by the owner', ['AI tools used', 'Development narrative', 'AI-generated code attribution', 'Verification narrative', 'What you learned'].every(heading => new RegExp(heading, 'i').test(read('PROCESS_LOG.md'))) && !/TODO|TEMPLATE|\[fill/i.test(read('PROCESS_LOG.md'))],
    ['security/AUDIT.md present', files.includes('security/AUDIT.md')],
    ['reports/performance-comparison.md present', files.includes('reports/performance-comparison.md')],
    ['Personalization files SOUL.md, USER.md, IDENTITY.md', ['SOUL', 'USER', 'IDENTITY'].every(name => files.includes(`workspace/${name}.md`))],
    ['deploy/.env.example holds placeholders only', files.includes('deploy/.env.example') && !secrets.some(value => read('deploy/.env.example').includes(value))],
    ['48-hour evidence present (coverage.md)', files.includes('evidence/48h-run/coverage.md')],
    ['No secret values, secret-shaped strings or share links in any tracked text file', findings.length === 0],
    ['Working tree has no uncommitted changes to tracked files', git('status', '--porcelain', '--untracked-files=no').trim() === ''],
  ];

  const directory = join(root, 'scratch/submission');
  mkdirSync(directory, { recursive: true });
  const list = join(directory, 'files.txt');
  writeFileSync(list, files.join('\n') + '\n');
  const zip = join(directory, ZIP_NAME);
  execFileSync(join(process.env.SystemRoot ?? 'C:/Windows', 'System32/tar.exe'), ['-a', '-c', '-f', zip, '-C', root, '-T', list]); // Windows bsdtar writes ZIP; GNU tar in Git Bash would not

  const lines = [`Submission package ${new Date().toISOString()}`, `Commit ${git('rev-parse', 'HEAD').trim()}`, `${ZIP_NAME}: ${files.length} files, ${(statSync(zip).size / 1048576).toFixed(2)} MiB`];
  for (const [name, ok] of checks) lines.push(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  for (const finding of findings) lines.push(`      finding: ${finding}`);
  const failed = checks.filter(([, ok]) => !ok).length;
  lines.push(failed ? `FAIL (${failed} of ${checks.length})` : 'PASS');
  mkdirSync(join(root, 'evidence/checks'), { recursive: true });
  writeFileSync(join(root, 'evidence/checks/submission-checklist.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) packageSubmission();
