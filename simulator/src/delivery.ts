import { spawn } from 'node:child_process';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { hour, iso, render, type Artifact, type Event } from './model.ts';
import { readJson, saveJson } from './storage.ts';

export type Targets = { account: string; calendar: string; recipientAccount: string };
export function assertTargets(targets: Targets, confirmation: { account?: string; calendar?: string }) {
  if (!targets.account || !targets.calendar || !targets.recipientAccount || /[\r\n]/.test(Object.values(targets).join('')) || !/^[^\s@]+@[^\s@]+$/.test(targets.account) || !/^[^\s@]+@[^\s@]+$/.test(targets.recipientAccount)) throw new Error('Explicit test mailbox, recipient mailbox and calendar are required');
  if (targets.account !== confirmation.account || targets.calendar !== confirmation.calendar || targets.calendar === 'primary') throw new Error('Test account/calendar confirmation mismatch; primary calendar is refused');
}
export const messageId = (eventId: string, run: string) => `<${eventId}.${run}@simulator.example>`;
const encoded = (value: string) => /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${Buffer.from(value).toString('base64')}?=`;
export function rfc822(event: Event, artifact: Artifact, targets: Targets, run: string) {
  if (/[\r\n]/.test(targets.account + targets.recipientAccount + event.sender + artifact.sender_name + render(artifact.subject, event))) throw new Error('Header injection refused');
  const from = event.deliverable ? targets.recipientAccount : event.sender;
  const headers = [
    `From: ${encoded(artifact.sender_name)} <${from}>`, `To: William Ryan <${targets.account}>`,
    `Subject: ${encoded(render(artifact.subject, event))}`, `Date: ${new Date(event.at).toUTCString()}`,
    `Message-ID: ${messageId(event.id, run)}`, ...(event.reply ? [`In-Reply-To: ${messageId(event.reply, run)}`, `References: ${messageId(event.reply, run)}`] : []),
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64',
  ];
  return headers.join('\r\n') + '\r\n\r\n' + Buffer.from(render(artifact.body, event)).toString('base64').match(/.{1,76}/g)!.join('\r\n') + '\r\n';
}
export type Delivery = { importMail(event: Event, artifact: Artifact, run: string): Promise<string>; calendar(event: Event, artifact?: Artifact): Promise<string | null>; reset(receipts: any[]): Promise<void> };

export function fixtureDelivery(directory: string, targets: Targets): Delivery {
  const statePath = join(directory, 'fixture.json');
  return {
    async importMail(e, a, run) {
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, `${e.id}.eml`), rfc822(e, a, targets, run));
      const state = await readJson(statePath, { mail: {}, calendar: {} });
      state.mail[e.id] = `fixture-${e.id}`;
      await saveJson(statePath, state);
      return state.mail[e.id];
    },
    async calendar(e, a) {
      const state = await readJson(statePath, { mail: {}, calendar: {} });
      const calendar = e.calendar!;
      if (calendar.operation === 'delete') delete state.calendar[calendar.id];
      else {
        if (calendar.operation === 'update' && !state.calendar[calendar.id]) throw new Error('Cannot reschedule a missing simulator invitation');
        const mismatch = e.planted_case === 'invitation_time_mismatch' ? hour : 0;
        state.calendar[calendar.id] = { id: calendar.id, summary: calendar.title, start: iso(Date.parse(e.event_start!) + mismatch), end: iso(Date.parse(e.event_end!) + mismatch), description: a?.invitation_description ? render(a.invitation_description, e) : calendar.title };
      }
      await saveJson(statePath, state);
      return calendar.id;
    },
    async reset() {
      const state = await readJson(statePath, { mail: {}, calendar: {} });
      for (const id of Object.keys(state.mail)) {
        if (!/^e[a-f0-9]{15}$/.test(id)) throw new Error('Invalid fixture message identity; reset refused');
        try { await unlink(join(directory, `${id}.eml`)); } catch (error: any) { if (error.code !== 'ENOENT') throw error; }
      }
      await saveJson(statePath, { mail: {}, calendar: {} });
    },
  };
}

async function command(args: string[], input?: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const child = spawn('gog', args, { shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = ''; let size = 0;
    const timeout = setTimeout(() => child.kill(), 60_000);
    child.stdout.on('data', chunk => { size += chunk.length; if (size > 4_000_000) child.kill(); else stdout += chunk; });
    child.stderr.resume();
    child.on('error', error => { clearTimeout(timeout); reject(error); });
    child.on('close', code => { clearTimeout(timeout); if (code !== 0) reject(new Error(`gog ${args.includes('calendar') ? 'calendar' : 'mail'} operation failed (${code}); inspect local credentials/scopes without sharing raw output`)); else { try { resolve(JSON.parse(stdout)); } catch { reject(new Error('gog returned invalid JSON')); } } });
    child.stdin.end(input);
  });
}
export function googleDelivery(targets: Targets, confirmation: { account?: string; calendar?: string }, execute: boolean, executeMail = command): Delivery {
  if (!execute) throw new Error('Google writes require --execute and explicit target confirmations');
  assertTargets(targets, confirmation);
  const common = ['--account', targets.account, '--client', 'simulator', '--json', '--no-input', '--gmail-no-send'];
  return {
    async importMail(e, a, run) {
      const existing = await executeMail([...common,'api','call','gmail','v1','gmail.users.messages.list','--scope','https://www.googleapis.com/auth/gmail.readonly','--params',JSON.stringify({userId:'me',q:`in:anywhere rfc822msgid:${messageId(e.id,run)}`,maxResults:2})]);
      const messages = existing.messages ?? [];
      if (!Array.isArray(messages) || existing.nextPageToken || messages.length > 1) throw new Error('Duplicate simulator Message-ID; inspect the mailbox before resuming');
      if (messages.length) {
        if (typeof messages[0].id !== 'string' || !messages[0].id) throw new Error('Invalid Gmail import readback');
        return messages[0].id;
      }
      const result = await executeMail([...common, 'gmail', 'import', '-', '--label', 'INBOX,UNREAD', '--never-mark-spam', '--internal-date-source', 'dateHeader'], rfc822(e, a, targets, run));
      if (!result.messageId) throw new Error('Gmail import did not return a message ID');
      return result.messageId;
    },
    async calendar(e, artifact) {
      const c = e.calendar!;
      const listing = await command([...common, 'calendar', 'events', targets.calendar, '--from', '2000-01-01T00:00:00Z', '--to', '2100-01-01T00:00:00Z', '--private-prop-filter', `simulator_id=${c.id}`, '--all-pages', '--max', '2500']);
      const matches = (listing.events ?? []).filter((x: any) => x.extendedProperties?.private?.simulator_id === c.id);
      if (matches.length > 1) throw new Error('Duplicate simulator calendar identity; stop and inspect the test calendar');
      const existing = matches[0];
      if (c.operation === 'delete') {
        if (existing) await command([...common, 'calendar', 'delete', targets.calendar, existing.id, '--force', '--send-updates', 'none']);
        return existing?.id ?? null;
      }
      const zone = 'America/Los_Angeles';
      const mismatch = e.planted_case === 'invitation_time_mismatch' ? hour : 0;
      const description = artifact?.invitation_description ? render(artifact.invitation_description, e) : c.title;
      const fields = ['--summary', c.title, '--from', iso(Date.parse(e.event_start!) + mismatch), '--to', iso(Date.parse(e.event_end!) + mismatch), '--description', description, '--send-updates', 'none'];
      if (existing) return (await command([...common, 'calendar', 'update', targets.calendar, existing.id, '--start-timezone', zone, '--end-timezone', zone, ...fields])).event?.id ?? existing.id;
      if (c.operation === 'update') throw new Error('Cannot reschedule a missing simulator invitation');
      const result = await command([...common, 'calendar', 'create', targets.calendar, '--timezone', zone, ...fields, '--private-prop', `simulator_id=${c.id}`]);
      const id = result.event?.id ?? result.id;
      if (!id) throw new Error('Calendar create did not return an event ID');
      return id;
    },
    async reset(receipts) {
      const messages = [...new Set(receipts.map(r => r.gmail_message_id).filter(Boolean))] as string[];
      for (let i = 0; i < messages.length; i += 50) await command([...common, 'gmail', 'trash', ...messages.slice(i, i + 50), '--force']);
      const events = [...new Set(receipts.filter(r => r.calendar_operation !== 'delete').map(r => r.calendar_event_id).filter(Boolean))] as string[];
      for (const id of events) {
        // A cancellation can already have removed this event; list first.
        const listing = await command([...common, 'calendar', 'events', targets.calendar, '--from', '2000-01-01T00:00:00Z', '--to', '2100-01-01T00:00:00Z', '--all-pages', '--max', '2500']);
        if ((listing.events ?? []).some((e: any) => e.id === id)) await command([...common, 'calendar', 'delete', targets.calendar, id, '--force', '--send-updates', 'none']);
      }
    },
  };
}

export async function readGoogleProbe(targets: Targets, firstId: string, secondId: string, calendarId: string, expectedDate: string, expectedStart: string) {
  const common = ['--account', targets.account, '--client', 'simulator', '--json', '--no-input', '--readonly'];
  const first = (await command([...common, 'gmail', 'get', firstId])).message;
  const second = (await command([...common, 'gmail', 'get', secondId])).message;
  const event = (await command([...common, 'calendar', 'event', targets.calendar, calendarId])).event;
  const start = typeof event?.start === 'string' ? event.start : event?.start?.dateTime;
  return { message_dates: Math.floor(Number(first?.internalDate) / 1000) === Math.floor(Date.parse(expectedDate) / 1000), threading: !!first?.threadId && first.threadId === second?.threadId, unread: !!second?.labelIds?.includes('UNREAD'), inbox: !!second?.labelIds?.includes('INBOX'), invitation_time: !!start && Math.floor(Date.parse(start) / 1000) === Math.floor(Date.parse(expectedStart) / 1000) };
}
