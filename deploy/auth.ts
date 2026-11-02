import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function openAIProfiles(seed: unknown): Array<[string, Record<string, any>]> {
  const profiles = seed && typeof seed === 'object' ? (seed as any).profiles : undefined;
  if (!profiles || typeof profiles !== 'object' || Array.isArray(profiles)) throw new Error('Invalid OAuth seed');
  const selected = Object.entries(profiles).filter(([, value]: any) => value?.provider === 'openai' && value.type === 'oauth') as Array<[string, Record<string, any>]>;
  if (!selected.length || selected.some(([id, profile]) => !id.startsWith('openai:') || typeof profile.access !== 'string' || !profile.access || typeof profile.refresh !== 'string' || !profile.refresh || !Number.isFinite(profile.expires))) throw new Error('OpenAI OAuth seed is incomplete');
  return selected;
}

async function seedAuth(path: string, stateDir: string) {
  const profiles = openAIProfiles(JSON.parse(await readFile(path, 'utf8')));
  // Public provider-auth API in the pinned OpenClaw image owns canonical SQLite writes.
  const sdk = await import('/app/dist/plugin-sdk/provider-auth.js');
  const agentDir = join(stateDir, 'agents/main/agent');
  for (const [profileId, credential] of profiles) {
    if (!await sdk.upsertAuthProfileWithLock({ profileId, credential, agentDir, stateDir })) throw new Error('OAuth store write failed');
  }
  const store = sdk.ensureAuthProfileStore(agentDir, { allowKeychainPrompt: false });
  for (const [id, profile] of profiles) {
    const saved = store.profiles[id];
    if (saved?.access !== profile.access || saved?.refresh !== profile.refresh) throw new Error('OAuth store verification failed');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (!process.argv[2] || !process.env.OPENCLAW_STATE_DIR) throw new Error('OAuth seed inputs are required');
    await seedAuth(process.argv[2], process.env.OPENCLAW_STATE_DIR);
    process.stdout.write('OpenAI OAuth seed stored and verified\n');
  } catch {
    process.stderr.write('OpenAI OAuth seed failed; credential details suppressed\n');
    process.exitCode = 1;
  }
}
