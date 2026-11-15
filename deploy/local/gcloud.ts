// Runs gcloud on Windows without cmd.exe quoting problems: `>=`, `<` and double quotes in a
// log filter are mangled by cmd.exe, so every argument goes to PowerShell as a single-quoted string.
import { boundedProcess } from './bounded-process.ts';

export function gcloud(...args: string[]): string {
  // Windows PowerShell 5.1 drops embedded double quotes when starting a native command; a backslash keeps them.
  const quoted = args.map(arg => `'${arg.replaceAll("'", "''").replaceAll('"', '\\"')}'`).join(' ');
  return boundedProcess('powershell', ['-NoProfile', '-Command', `gcloud ${quoted}`], 120000);
}

// Read-only requests can refresh an unauthorized short-lived token once; caller checks the final status.
export async function refreshUnauthorized(token: string, send: (token: string) => Promise<Response>, renew: () => string) {
  let response = await send(token);
  if (response.status !== 401) return { response, token, refreshed: false };
  await response.body?.cancel();
  token = renew();
  response = await send(token);
  return { response, token, refreshed: true };
}
