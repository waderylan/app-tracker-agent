import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const clawhub = (args: string[], cwd: string) =>
  spawnSync("npx", ["-y", "clawhub@latest", ...args], { cwd, encoding: "utf8", shell: process.platform === "win32" });

const dir = resolve(root, "scratch/s0-6");
mkdirSync(dir, { recursive: true });
const lines: string[] = [];
try {
  mkdirSync(join(dir, "job-tracker-probe"), { recursive: true });
  writeFileSync(join(dir, "job-tracker-probe", "SKILL.md"), "---\nname: job-tracker-probe\ndescription: Probe skill for a dry-run publish.\n---\n\n# Probe\n");

  const version = clawhub(["--cli-version"], dir);
  lines.push(`CLAWHUB_CLI_VERSION=${version.stdout.trim().split("\n")[0]}`);

  const dry = clawhub(["skill", "publish", "job-tracker-probe", "--slug", "job-tracker-probe", "--name", "JobTrackerProbe", "--dry-run", "--json"], dir);
  const result = JSON.parse(dry.stdout || "{}");
  lines.push(`PUBLISH_DRY_RUN_WITHOUT_LOGIN=${result.status === "would-publish" ? "TRUE" : "FALSE"} (status ${result.status}, version ${result.version}, files ${result.fileCount})`);

  const who = clawhub(["whoami"], dir);
  const loggedIn = who.status === 0;
  lines.push(`CLAWHUB_LOGIN=${loggedIn ? "TRUE" : "BLOCKED"} (${(who.stdout + who.stderr).trim().split("\n")[0]}; the web sign-in with GitHub is broken, so login is deferred)`);
  lines.push("F44_UPLOAD_GATE=UNKNOWN (needs a logged-in publish)");
  lines.push(result.status === "would-publish" && loggedIn ? "PASS" : "PARTIAL");
} finally {
  rmSync(dir, { recursive: true, force: true });
}

const output = lines.join("\n");
mkdirSync(resolve(root, "evidence/checks"), { recursive: true });
writeFileSync(resolve(root, "evidence/checks/s0-6-clawhub.txt"), `${output}\n`);
console.log(output);
