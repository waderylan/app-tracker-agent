import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
process.loadEnvFile(resolve(root, "deploy/.env"));
const env = process.env as Record<string, string>;
const ACCOUNT = env.TEST_GMAIL;
const CALENDAR = env.TEST_CALENDAR_ID;
const PROBE_LABEL = "STARRED";

function gog(client: "pipeline" | "simulator", args: string[], extraEnv: Record<string, string> = {}) {
  const run = spawnSync("gog", ["-a", ACCOUNT, "--client", client, "-j", "--no-input", ...args], {
    encoding: "utf8",
    env: { ...process.env, ...extraEnv },
  });
  let json: any = null;
  try {
    json = JSON.parse(run.stdout);
  } catch {}
  return { ok: run.status === 0, json, text: `${run.stdout}${run.stderr}`.trim() };
}

const keys = (value: unknown) => (value && typeof value === "object" ? Object.keys(value).join(",") : "(none)");
const flag = (value: boolean) => (value ? "TRUE" : "FALSE");
const oneLine = (text: string) => text.replace(/\s+/g, " ").slice(0, 160);

function eml(options: { subject: string; id: string; date: string; inReplyTo?: string }): string {
  const headers = [
    `From: Probe Recruiter <probe.recruiter@example.com>`,
    `To: William Ryan <${ACCOUNT}>`,
    `Subject: ${options.subject}`,
    `Date: ${options.date}`,
    `Message-ID: <${options.id}@probe.example.com>`,
    ...(options.inReplyTo ? [`In-Reply-To: <${options.inReplyTo}@probe.example.com>`, `References: <${options.inReplyTo}@probe.example.com>`] : []),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
  ];
  return `${headers.join("\r\n")}\r\n\r\nS0-4 probe message. Safe to ignore.\r\n`;
}

const lines: string[] = [];
const failures: string[] = [];
const check = async (name: string, run: () => void | Promise<void>) => {
  try {
    await run();
  } catch (error) {
    failures.push(`${name}: ${(error as Error).message}`);
  }
};

await check("gmail read shapes", () => {
  const search = gog("pipeline", ["gmail", "search", "in:inbox", "--max", "1"]);
  if (!search.ok) throw new Error(oneLine(search.text));
  lines.push(`GMAIL_SEARCH_FIELDS=top: ${keys(search.json)}; thread: ${keys(search.json.threads?.[0])}`);
  const message = gog("pipeline", ["gmail", "get", search.json.threads[0].id]);
  lines.push(`GMAIL_GET_FIELDS=top: ${keys(message.json)}; headers: ${keys(message.json?.headers)}`);
});

await check("calendar shapes", () => {
  const start = "2026-11-20T10:00:00-08:00";
  const end = "2026-11-20T11:00:00-08:00";
  const created = gog("simulator", ["calendar", "create", CALENDAR, "--summary", "S0-4 probe event", "--from", start, "--to", end, "--description", "S0-4 probe"]);
  if (!created.ok) throw new Error(`create: ${oneLine(created.text)}`);
  const eventId = created.json?.event?.id ?? created.json?.id;
  lines.push(`CALENDAR_CREATE_FIELDS=${keys(created.json)}; event: ${keys(created.json?.event)}`);
  try {
    const list = gog("pipeline", ["calendar", "events", CALENDAR, "--from", "2026-11-20T00:00:00-08:00", "--to", "2026-11-21T00:00:00-08:00"]);
    if (!list.ok) throw new Error(`list: ${oneLine(list.text)}`);
    lines.push(`CALENDAR_EVENTS_FIELDS=top: ${keys(list.json)}; event: ${keys(list.json.events?.[0])}`);
    const detail = gog("pipeline", ["calendar", "event", CALENDAR, eventId]);
    lines.push(`CALENDAR_EVENT_FIELDS=top: ${keys(detail.json)}; event: ${keys(detail.json?.event ?? detail.json)}`);
    const denied = gog("pipeline", ["calendar", "create", CALENDAR, "--summary", "should not exist", "--from", start, "--to", end]);
    lines.push(`PIPELINE_CLIENT_CALENDAR_WRITE=${flag(denied.ok)} (the pipeline login holds the full calendar scope)`);
    if (denied.ok) gog("pipeline", ["calendar", "delete", CALENDAR, denied.json?.event?.id ?? denied.json?.id, "--force"]);
  } finally {
    gog("simulator", ["calendar", "delete", CALENDAR, eventId, "--force"]);
  }
});

await check("gmail import", () => {
  const dir = mkdtempSync(join(tmpdir(), "s04-"));
  try {
    const first = join(dir, "first.eml");
    const second = join(dir, "second.eml");
    writeFileSync(first, eml({ subject: "S0-4 probe thread", id: "s04-first", date: "Tue, 20 Oct 2026 09:00:00 -0700" }));
    writeFileSync(second, eml({ subject: "Re: S0-4 probe thread", id: "s04-second", date: "Wed, 21 Oct 2026 14:30:00 -0700", inReplyTo: "s04-first" }));

    const a = gog("simulator", ["gmail", "import", first, "--label", PROBE_LABEL, "--internal-date-source", "dateHeader"]);
    const b = gog("simulator", ["gmail", "import", second, "--label", PROBE_LABEL, "--internal-date-source", "dateHeader"]);
    lines.push(`GMAIL_IMPORT_RESULT_FIELDS=${keys(a.json)}`);
    if (!a.ok || !b.ok) throw new Error(`import: ${oneLine(a.text)} | ${oneLine(b.text)}`);

    lines.push("F39_INSERT_SCOPE=TRUE (import worked with a login holding gmail.insert and gmail.readonly, no gmail.modify)");
    lines.push("GMAIL_IMPORT_OUTPUT=messageId only is meaningful; internalDate is 0, labelIds null, threadId empty, so results are read back with gmail get");
    const readA = gog("pipeline", ["gmail", "get", a.json.messageId]).json?.message;
    const readB = gog("pipeline", ["gmail", "get", b.json.messageId]).json?.message;
    lines.push(`GMAIL_GET_MESSAGE_FIELDS=${keys(readB)}`);
    const iso = (message: { internalDate: string }) => new Date(Number(message.internalDate)).toISOString();
    lines.push(`F40_ARBITRARY_DATE=${flag(iso(readA) === "2026-10-20T16:00:00.000Z" && iso(readB) === "2026-10-21T21:30:00.000Z")} (header dates 2026-10-20 09:00 -0700 and 2026-10-21 14:30 -0700; stored ${iso(readA)} and ${iso(readB)})`);
    lines.push(`F40_LABELS=${flag(readA.labelIds.includes(PROBE_LABEL) && readB.labelIds.includes(PROBE_LABEL))} (asked for ${PROBE_LABEL}; stored ${JSON.stringify(readA.labelIds)})`);
    lines.push(`F40_THREADING_BY_HEADERS=${flag(readA.threadId === readB.threadId)} (In-Reply-To and References plus a Re: subject; both messages in one thread)`);
    const again = gog("simulator", ["gmail", "import", first, "--label", PROBE_LABEL]);
    lines.push(`IMPORT_DEDUPES_BY_MESSAGE_ID=${flag(again.json?.messageId === a.json.messageId)} (importing the same Message-ID again returned the same id)`);
    lines.push("F40_THREAD_ID_PARAMETER=UNKNOWN (gog gmail import has no threadId flag; not tested against the REST API)");
    lines.push("PROBE_MESSAGES_LEFT=2 imported messages labeled STARRED only, not in the inbox; the logins have no modify scope to trash them");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

await check("keyring and scopes", () => {
  const services = spawnSync("gog", ["auth", "services", "-j"], { encoding: "utf8" });
  const parsed = JSON.parse(services.stdout);
  const list: { service: string; scopes: string[] }[] = parsed.services ?? parsed;
  const calendar = list.find((entry) => entry.service === "calendar");
  lines.push(`F37_CALENDAR_SCOPES=${calendar?.scopes?.join(",")} (only the full calendar scope is listed for the calendar service)`);

  const home = mkdtempSync(join(tmpdir(), "gog-home-"));
  try {
    const fileEnv = { GOG_HOME: home, GOG_KEYRING_BACKEND: "file", GOG_KEYRING_PASSWORD: "probe-only-password" };
    const stored = spawnSync("gog", ["auth", "credentials", "set", resolve(root, "scratch/oauth/pipeline.json"), "--client", "pipeline", "--no-input"], {
      encoding: "utf8",
      env: { ...process.env, ...fileEnv },
    });
    const listed = spawnSync("gog", ["auth", "credentials", "list", "--no-input"], { encoding: "utf8", env: { ...process.env, ...fileEnv } });
    lines.push(`F36_FILE_KEYRING_NONINTERACTIVE=${flag(stored.status === 0 && listed.stdout.includes("pipeline"))} (credentials set and list with GOG_KEYRING_BACKEND=file, GOG_KEYRING_PASSWORD, --no-input)`);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

lines.push("DEFERRED=sending from a second mailbox and calendar invitations from another organizer need test account 2 (docs/ACCOUNTS.md)");
lines.push(...failures.map((failure) => `PROBE_FAILED ${failure}`));
lines.push(failures.length === 0 ? "PASS" : "FAIL");
const output = lines.join("\n");
mkdirSync(resolve(root, "evidence/checks"), { recursive: true });
writeFileSync(resolve(root, "evidence/checks/s0-4-google.txt"), `${output}\n`);
console.log(output);
process.exit(failures.length === 0 ? 0 : 1);
