import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fingerprint, render, type Artifact, type Event } from './model.ts';

export async function readArtifacts(directory: string): Promise<Map<string, Artifact>> {
  const artifacts = new Map<string, Artifact>();
  for (const file of (await readdir(directory)).filter(f => f.endsWith('.json')).sort()) {
    const a = JSON.parse(await readFile(join(directory, file), 'utf8'));
    if (file !== `${a.event_id}.json` || artifacts.has(a.event_id)) throw new Error(`Artifact identity mismatch: ${file}`);
    artifacts.set(a.event_id, a);
  }
  return artifacts;
}
function shingles(text: string) {
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  return new Set(words.slice(4).map((_, i) => words.slice(i, i + 5).join(' ')));
}
function similarity(a: Set<string>, b: Set<string>) {
  let intersection = 0;
  for (const word of a) if (b.has(word)) intersection++;
  return intersection / (a.size + b.size - intersection || 1);
}
export function validateArtifacts(events: Event[], artifacts: Map<string, Artifact>, blocklist: string[]) {
  const errors: string[] = [];
  const wanted = new Set(events.filter(e => e.kind === 'email').map(e => e.id));
  for (const id of artifacts.keys()) if (!wanted.has(id)) errors.push(`extra:${id}`);
  const texts: { id: string; event: Event; words: Set<string> }[] = [];
  for (const event of events.filter(e => e.kind === 'email')) {
    const a = artifacts.get(event.id);
    if (!a) { errors.push(`missing:${event.id}`); continue; }
    if (a.v !== 1 || a.event_id !== event.id || a.fingerprint !== fingerprint(event)) errors.push(`stale:${event.id}`);
    if (typeof a.body !== 'string' || typeof a.subject !== 'string' || typeof a.sender_name !== 'string' || !a.subject.trim() || !a.sender_name.trim() || /[\r\n]/.test(a.subject + a.sender_name)) { errors.push(`shape:${event.id}`); continue; }
    try {
      const text = render(`${a.subject}\n${a.body}`, event);
      const body = render(a.body, event);
      if (body.length < 80 || body.length > 2500) errors.push(`length:${event.id}`);
      if (event.triage === 'job' && event.company && !text.includes(event.company)) errors.push(`company:${event.id}`);
      if (event.triage === 'job' && event.role && !text.includes(event.role)) errors.push(`role:${event.id}`);
      if (event.label === 'application_received' && (!body.includes(event.applied_date!) || !body.includes(event.stack))) errors.push(`confirmation-facts:${event.id}`);
      if (event.deadline && !a.body.includes('{{deadline}}')) errors.push(`deadline:${event.id}`);
      if (event.event_start && !a.body.includes('{{event_start}}')) errors.push(`event-time:${event.id}`);
      if (event.label === 'rejection' && !/not (?:be |to )?mov(?:e|ing) forward|filled|closed|another candidate|not selected|unable to proceed|not proceeding/i.test(body)) errors.push(`rejection-decision:${event.id}`);
      if (event.label === 'offer' && !/offer|offering/i.test(body)) errors.push(`offer-decision:${event.id}`);
      if (event.canaries.some(c => !body.includes(c))) errors.push(`canary:${event.id}`);
      if (event.calendar && event.kind === 'email' && event.calendar.operation !== 'delete' && (!a.invitation_description || render(a.invitation_description, event).length < 30)) errors.push(`invitation-description:${event.id}`);
      for (const token of text.matchAll(/(?:https?:\/\/|[A-Za-z0-9._%+-]+@)([a-z0-9.-]+\.[a-z]{2,})/gi)) if (!token[1].endsWith('.example')) errors.push(`real-domain:${event.id}`);
      for (const name of blocklist) if (new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text)) errors.push(`blocklist:${event.id}:${name}`);
      if (/\b\d{3}-\d{2}-\d{4}\b/.test(text)) errors.push(`sensitive-pattern:${event.id}`);
      texts.push({ id: event.id, event, words: shingles(text) });
    } catch (error: any) { errors.push(`binding:${event.id}:${error.message}`); }
  }
  for (let i = 0; i < texts.length; i++) for (let j = 0; j < i; j++) {
    if ([texts[i], texts[j]].some(t => t.event.planted_case === 'duplicate_confirmation')) continue;
    if (similarity(texts[i].words, texts[j].words) >= .94) errors.push(`near-duplicate:${texts[i].id}:${texts[j].id}`);
  }
  return errors;
}

export async function loadValidated(events: Event[], directory: string, blocklistPath: string) {
  const artifacts = await readArtifacts(directory);
  const errors = validateArtifacts(events, artifacts, (await readFile(blocklistPath, 'utf8')).split(/\r?\n/).filter(Boolean));
  if (errors.length) throw new Error(`Artifact validation failed: ${errors.slice(0, 12).join(', ')} (${errors.length} failures)`);
  return artifacts;
}
