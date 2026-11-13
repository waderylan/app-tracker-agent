// Runs gcloud on Windows without cmd.exe quoting problems: `>=`, `<` and double quotes in a
// log filter are mangled by cmd.exe, so every argument goes to PowerShell as a single-quoted string.
import { boundedProcess } from './bounded-process.ts';

export function gcloud(...args: string[]): string {
  // Windows PowerShell 5.1 drops embedded double quotes when starting a native command; a backslash keeps them.
  const quoted = args.map(arg => `'${arg.replaceAll("'", "''").replaceAll('"', '\\"')}'`).join(' ');
  return boundedProcess('powershell', ['-NoProfile', '-Command', `gcloud ${quoted}`], 120000);
}
