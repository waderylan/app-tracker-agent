// Carry owner preferences and completed mail receipts across a scenario reseed.
import { readFileSync, appendFileSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gcloud } from './gcloud.ts';

export function memoryRows(files: Record<string, any[]>) {
  const actions = Object.values(files).flat().filter(row => row.type === 'kb_proposed' || row.type === 'kb_forgotten');
  const ids = new Set(actions.map(row => row.action_id));
  return Object.fromEntries(Object.entries(files).map(([name, rows]) => [name, rows.filter(row =>
    row.type === 'kb_written' || row.type === 'kb_removed' ||
    row.type === 'kb_proposed' || row.type === 'kb_forgotten' ||
    row.type === 'action_folded' && ids.has(row.action_id) && ['kb_proposed', 'kb_forgotten'].includes(row.action_type)
  )]).filter(([, rows]) => rows.length));
}

export function seedMailRows(files: Record<string, any[]>) {
  const rows = Object.values(files).flat().sort((a,b) => Date.parse(a.ts)-Date.parse(b.ts));
  const ledger = new Map(rows.filter(row => row.type === 'ledger').map(row => [row.email_id,row]));
  if ([...ledger.values()].some(row => row.state !== 'done')) throw Error('Prior mailbox work is incomplete; drain it before reseeding');
  const seen = new Map(rows.filter(row => row.type === 'mail_seen' && ledger.has(row.email_id)).map(row => [row.email_id,row]));
  const selected = new Set([...ledger.values(),...seen.values()]);
  return Object.fromEntries(Object.entries(files).map(([name,entries]) => [name,entries.filter(row => selected.has(row))]).filter(([,entries]) => entries.length));
}

export async function preserveSeedMemory(directory: string) {
  const token = gcloud('auth', 'print-access-token', '--project=csci-599-hw3').trim();
  const base = 'https://storage.googleapis.com/storage/v1/b/csci-599-hw3-agent-state/o';
  const get = async (url: string) => {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw Error(`Preference provenance read failed: HTTP ${response.status}`);
    return response;
  };
  const files: Record<string, any[]> = {};
  for (const prefix of ['journal-', 'ledger-', 'actions-gw-', 'actions-poll-']) {
    let page = '';
    do {
      const query = new URLSearchParams({ prefix, fields: 'items(name),nextPageToken', ...(page ? { pageToken: page } : {}) });
      const listing: any = await (await get(`${base}?${query}`)).json();
      for (const { name } of listing.items ?? []) {
        if (!/^(journal|ledger|actions-(gw|poll))-\d{4}-\d{2}-\d{2}\.jsonl$/.test(name)) continue;
        const text = await (await get(`${base}/${encodeURIComponent(name)}?alt=media`)).text();
        if (text && !text.endsWith('\n')) throw Error('Incomplete preference provenance');
        files[name] = text.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
      }
      page = listing.nextPageToken ?? '';
    } while (page);
  }
  const preferences = memoryRows(files), mail = seedMailRows(files);
  const selected = Object.fromEntries([...new Set([...Object.keys(preferences),...Object.keys(mail)])].map(name => [name,[...(preferences[name] ?? []),...(mail[name] ?? [])].sort((a,b) => Date.parse(a.ts)-Date.parse(b.ts))]));
  mkdirSync(directory, { recursive: true });
  // Preserve the private originals before touching the local seed's journal.
  const backup = join(directory, '../seed-carryover-before.json');
  if (!existsSync(backup)) writeFileSync(backup, JSON.stringify(selected), { mode: 0o600 });
  let copied = 0;
  for (const [name, rows] of Object.entries(selected)) {
    const file = join(directory, name);
    const existing = new Set(existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n') : []);
    for (const row of rows) {
      const line = JSON.stringify(row);
      if (!existing.has(line)) { appendFileSync(file, line + '\n', { mode: 0o600 }); copied++; existing.add(line); }
    }
  }
  console.log(JSON.stringify({ type: 'seed_carryover_preserved', rows: copied, files: Object.keys(selected).length, completed_mail: Object.values(mail).flat().filter(row => row.type === 'ledger').length }));
  return selected;
}
