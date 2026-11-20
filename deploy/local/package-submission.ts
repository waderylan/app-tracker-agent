// Builds the submission ZIP and checks it (PRODUCT_SPEC 12.6, L62).
//
//   node deploy/local/package-submission.ts [--dry-run]
//
// The ZIP holds the Git-tracked files selected by submission-manifest.txt, with README.md at its
// root, so ignored files (account registry, .env, scratch) cannot enter it. Before it is
// accepted, every included text file is searched for the literal secret values in the owner's
// ignored deploy/.env, for secret-shaped strings, for Tailscale share links and for email
// addresses other than the test account and placeholder, vendor or service-account addresses.
// Every relative Markdown link in an included document must resolve inside the ZIP.
//
// Output: scratch/submission/rylan_wade_a3.zip and evidence/checks/submission-checklist.txt.
// --dry-run runs the checks and lists the files without writing either.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { root } from './live-agent.ts';
import { ownerSecrets } from './owner-env.ts';

const ZIP_NAME = 'rylan_wade_a3.zip';
const MANIFEST = 'submission-manifest.txt';
const SHAPES: [string, RegExp][] = [
  ['Tailscale auth key', /tskey-[A-Za-z0-9-]{10,}/],
  ['Tailscale share link', /login\.tailscale\.com\/admin\/invite\/[A-Za-z0-9]+/],
  ['NVIDIA key', /nvapi-[A-Za-z0-9_-]{20,}/],
  ['Tavily key', /tvly-[A-Za-z0-9_-]{16,}/],
  ['Google API key', /AIza[0-9A-Za-z_-]{30,}/],
  ['Telegram bot token', /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/],
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
// Gmail and Google Message-ID hosts, vendor senders and the project's service account are not personal addresses.
const ALLOWED_EMAIL_DOMAINS = /(^|\.)(example|test|invalid|localhost)$|^example\.(com|net|org)$|^(mail\.gmail|notifications\.google|google)\.com$|\.iam\.gserviceaccount\.com$/i;
const ALLOWED_EMAILS = new Set(['williamryan22usc@gmail.com', 'team@company.com']);
const personalEmails = (text: string) => [...text.matchAll(/[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g)]
  .filter(([address, domain]) => !ALLOWED_EMAIL_DOMAINS.test(domain) && !ALLOWED_EMAILS.has(address.toLowerCase()));

const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// Relative link targets in a Markdown document, resolved against the repository root. Fenced code is skipped.
function markdownLinks(file: string, text: string): { href: string; target: string }[] {
  const prose = text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '');
  return [...prose.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)]
    .map(([, href]) => href)
    .filter(href => !/^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('#'))
    .map(href => ({ href, target: posix.normalize(posix.join(posix.dirname(file), decodeURI(href.split('#')[0]))).replace(/\/$/, '') }));
}

// A manifest entry ending in / selects every tracked file under it; any other entry selects one file.
function selectFiles(entries: string[], tracked: string[]) {
  const matches = (entry: string, file: string) => entry.endsWith('/') ? file.startsWith(entry) : file === entry;
  return { files: tracked.filter(file => entries.some(entry => matches(entry, file))), missing: entries.filter(entry => !tracked.some(file => matches(entry, file))) };
}

function brokenLinks(texts: Map<string, string>, files: string[]) {
  const included = new Set(files);
  const resolves = (target: string) => included.has(target) || files.some(file => file.startsWith(`${target}/`));
  return [...texts].filter(([file]) => file.endsWith('.md'))
    .flatMap(([file, text]) => markdownLinks(file, text).filter(({ target }) => !resolves(target)).map(({ href }) => `${file}: ${href}`));
}

export function packageSubmission(dryRun: boolean) {
  const entries = readFileSync(join(root, MANIFEST), 'utf8').split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
  const { files, missing } = selectFiles(entries, git('ls-files').split('\n').filter(Boolean));
  const secrets = ownerSecrets();
  const findings: string[] = [];
  const texts = new Map<string, string>();
  let bytes = 0;
  for (const file of files) {
    const buffer = readFileSync(join(root, file));
    bytes += buffer.length;
    if (buffer.includes(0)) continue; // binary
    const text = buffer.toString('utf8');
    texts.set(file, text);
    if (secrets.some(value => text.includes(value))) findings.push(`${file}: contains a literal value from deploy/.env`);
    for (const [label, pattern] of SHAPES) if (pattern.test(text)) findings.push(`${file}: ${label}`);
    if (personalEmails(text).length) findings.push(`${file}: email address outside the allowed test and placeholder set`);
  }
  const broken = brokenLinks(texts, files);

  const read = (file: string) => texts.get(file) ?? '';
  const checks: [string, boolean][] = [
    [`Every ${MANIFEST} entry matches a tracked file`, missing.length === 0],
    ['README.md at the ZIP root', files.includes('README.md')],
    ['README states the private-task policy', /private-task policy:?\**\s*a private request is held/i.test(read('README.md'))],
    ['PROCESS_LOG.md has its five sections filled in by the owner', ['AI tools used', 'Development narrative', 'AI-generated code attribution', 'Verification narrative', 'What (you|I) learned'].every(heading => new RegExp(String.raw`^## ${heading}\s*\n+(?!#)\S`, 'im').test(read('PROCESS_LOG.md'))) && !/TODO|TEMPLATE|\[fill/i.test(read('PROCESS_LOG.md'))],
    ['security/AUDIT.md present', files.includes('security/AUDIT.md')],
    ['reports/performance-comparison.md present', files.includes('reports/performance-comparison.md')],
    ['Personalization files SOUL.md, USER.md, IDENTITY.md', ['SOUL', 'USER', 'IDENTITY'].every(name => files.includes(`workspace/${name}.md`))],
    ['deploy/.env.example holds placeholders only', files.includes('deploy/.env.example') && !secrets.some(value => read('deploy/.env.example').includes(value))],
    ['48-hour evidence present (coverage.md)', files.includes('evidence/48h-run/coverage.md')],
    ['No secret values, secret-shaped strings or share links in any included text file', findings.length === 0],
    ['Every relative Markdown link resolves inside the ZIP', broken.length === 0],
    ['Working tree has no uncommitted changes to tracked files', git('status', '--porcelain', '--untracked-files=no').trim() === ''],
  ];

  const lines = [`Submission package ${new Date().toISOString()}${dryRun ? ' (dry run)' : ''}`, `Commit ${git('rev-parse', 'HEAD').trim()}`, `Included: ${files.length} files, ${(bytes / 1048576).toFixed(2)} MiB uncompressed`];
  if (!dryRun) {
    const directory = join(root, 'scratch/submission');
    mkdirSync(directory, { recursive: true });
    const list = join(directory, 'files.txt');
    writeFileSync(list, files.join('\n') + '\n');
    const zip = join(directory, ZIP_NAME);
    execFileSync(join(process.env.SystemRoot ?? 'C:/Windows', 'System32/tar.exe'), ['-a', '-c', '-f', zip, '-C', root, '-T', list]); // Windows bsdtar writes ZIP; GNU tar in Git Bash would not
    lines.push(`${ZIP_NAME}: ${(statSync(zip).size / 1048576).toFixed(2)} MiB`);
  }
  for (const [name, ok] of checks) lines.push(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  for (const entry of missing) lines.push(`      missing: ${entry}`);
  for (const finding of findings) lines.push(`      finding: ${finding}`);
  for (const link of broken) lines.push(`      broken link: ${link}`);
  const failed = checks.filter(([, ok]) => !ok).length;
  lines.push(failed ? `FAIL (${failed} of ${checks.length})` : 'PASS');
  if (dryRun) console.log(files.join('\n'));
  else {
    mkdirSync(join(root, 'evidence/checks'), { recursive: true });
    writeFileSync(join(root, 'evidence/checks/submission-checklist.txt'), lines.join('\n') + '\n');
  }
  console.log(lines.join('\n'));
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) packageSubmission(process.argv.includes('--dry-run'));
