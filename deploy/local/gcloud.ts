// Runs gcloud on Windows without cmd.exe quoting problems: `>=`, `<` and double quotes in a
// log filter are mangled by cmd.exe, so every argument goes to PowerShell as a single-quoted string.
import { execFileSync } from 'node:child_process';

export function gcloud(...args: string[]): string {
  // Windows PowerShell 5.1 drops embedded double quotes when starting a native command; a backslash keeps them.
  const quoted = args.map(arg => `'${arg.replaceAll("'", "''").replaceAll('"', '\\"')}'`).join(' ');
  return execFileSync('powershell', ['-NoProfile', '-Command', `gcloud ${quoted}`], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
}
