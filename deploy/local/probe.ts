import { execFile, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { startStub } from "../../tests/stub-model/server.ts";

const IMAGE = "ghcr.io/openclaw/openclaw:2026.10.9";
const STUB_PORT = 18911;
const TOKEN = "probe-token";
const root = resolve(import.meta.dirname, "../..");
const pluginSource = resolve(root, "tests/fixtures/probe-plugin");
const workspaceSource = resolve(root, "tests/fixtures/probe-workspace");
const WORKSPACE = "/home/node/ws";
const scratch = resolve(root, "scratch/S0-1");
const STATE = "/home/node/.openclaw";

const SPEC_DENY = ["group:runtime", "group:fs", "group:web", "gateway", "session_status"];
const WEB_TOOLS = ["web_search", "x_search", "web_fetch"];
const FORBIDDEN_CORE = ["exec", "bash", "process", "code_execution", "read", "write", "edit", "apply_patch", "gateway"];

type Policy = {
  deny?: string[];
  toolSearchUnset?: true;
  plugins?: string[];
  loadPaths?: string[];
  workspace?: string;
  alsoAllow?: string[];
  extra?: Record<string, unknown>;
};

function docker(args: string[]) {
  const run = spawnSync("docker", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return { ok: run.status === 0, out: run.stdout, err: run.stderr };
}

function dockerOrThrow(args: string[]): string {
  const run = docker(args);
  if (!run.ok) throw new Error(`docker ${args.slice(0, 3).join(" ")} failed: ${run.err.trim().slice(0, 400)}`);
  return run.out;
}

function configFor(policy: Policy) {
  const { deny = SPEC_DENY, plugins = ["probe-plugin"], loadPaths = [`${STATE}/probe-plugin`] } = policy;
  return {
    gateway: { mode: "local", bind: "lan", auth: { mode: "token", token: TOKEN } },
    models: {
      providers: {
        stub: {
          baseUrl: `http://host.docker.internal:${STUB_PORT}/v1`,
          apiKey: "stub-key",
          api: "openai-completions",
          models: [{ id: "stub-1", name: "Stub", reasoning: false, input: ["text"], contextWindow: 32000, maxTokens: 4096 }],
        },
      },
    },
    agents: { defaults: { model: { primary: "stub/stub-1" }, ...(policy.workspace ? { workspace: policy.workspace } : {}) } },
    tools: {
      profile: "minimal",
      alsoAllow: policy.alsoAllow ?? ["probe_a", "probe_b"],
      deny,
      ...(policy.toolSearchUnset ? {} : { toolSearch: false }),
    },
    plugins: {
      allow: plugins,
      entries: Object.fromEntries(plugins.map((id) => [id, { enabled: true }])),
      ...(loadPaths.length ? { load: { paths: loadPaths } } : {}),
    },
    ...policy.extra,
  };
}

function prepareVolume(name: string, config: object, withWorkspace = false) {
  const dir = resolve(scratch, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, "openclaw.json"), JSON.stringify(config, null, 2));
  docker(["volume", "rm", "-f", name]);
  dockerOrThrow(["volume", "create", name]);
  dockerOrThrow([
    ...["run", "--rm", "-u", "root", "--entrypoint", "sh"],
    ...["-v", `${name}:/s`, "-v", `${dir}:/cfg:ro`, "-v", `${pluginSource}:/src:ro`, IMAGE],
    ...["-c", "cp /cfg/openclaw.json /s/ && cp -r /src /s/probe-plugin && chmod -R go-w /s/probe-plugin && chown -R node:node /s"],
  ]);
  if (!withWorkspace) return;
  docker(["volume", "rm", "-f", `${name}-ws`]);
  dockerOrThrow(["volume", "create", `${name}-ws`]);
  dockerOrThrow([
    ...["run", "--rm", "-u", "root", "--entrypoint", "sh"],
    ...["-v", `${name}-ws:/w`, "-v", `${workspaceSource}:/src:ro`, IMAGE],
    ...["-c", "cp -r /src/. /w/ && chown -R node:node /w"],
  ]);
}

function removeRig(name: string) {
  docker(["rm", "-f", name]);
  docker(["volume", "rm", "-f", name, `${name}-ws`]);
}

async function startGateway(name: string, withWorkspace = false) {
  docker(["rm", "-f", name]);
  const workspaceMount = withWorkspace ? ["-v", `${name}-ws:${WORKSPACE}`] : [];
  dockerOrThrow(["run", "-d", "--name", name, "--add-host", "host.docker.internal:host-gateway", "-v", `${name}:${STATE}`, ...workspaceMount, IMAGE]);
  for (let waited = 0; waited < 180; waited += 3) {
    if (docker(["logs", name]).out.includes("[gateway] ready")) return;
    await new Promise((done) => setTimeout(done, 3000));
  }
  throw new Error(`${name}: gateway not ready after 180 s`);
}

const execFileAsync = promisify(execFile);

async function cli(name: string, args: string[]): Promise<string> {
  const { stdout } = await execFileAsync("docker", ["exec", "-e", `OPENCLAW_GATEWAY_TOKEN=${TOKEN}`, name, "openclaw", ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}

type Run = { requestTools: string[]; effectiveAvailable: string[]; effective: any; inspect: any };

async function scenario(name: string, policy: Policy, stub: Awaited<ReturnType<typeof startStub>>): Promise<Run> {
  prepareVolume(name, configFor(policy));
  try {
    await startGateway(name);
    const before = stub.requests.length;
    await cli(name, ["agent", "--agent", "main", "--message", "hello", "--json"]);
    const request = stub.requests.slice(before).at(-1);
    if (!request) throw new Error(`${name}: the stub model received no request`);
    const effective = JSON.parse(await cli(name, ["gateway", "call", "tools.effective", "--params", '{"sessionKey":"agent:main:main"}', "--json"]));
    const inspect = JSON.parse(await cli(name, ["plugins", "inspect", "probe-plugin", "--runtime", "--json"]));
    const available = (effective.toolAccess.tools as { id: string; status: string }[]).filter((t) => t.status === "available").map((t) => t.id);
    writeFileSync(resolve(scratch, name, "effective.json"), JSON.stringify(effective, null, 1));
    writeFileSync(resolve(scratch, name, "inspect.json"), JSON.stringify(inspect, null, 1));
    return { requestTools: request.tools.sort(), effectiveAvailable: available.sort(), effective, inspect };
  } finally {
    writeFileSync(resolve(scratch, name, "gateway.log"), docker(["logs", name]).out);
    removeRig(name);
  }
}

const list = (names: string[]) => names.join(",") || "(none)";
const flag = (value: boolean) => (value ? "TRUE" : "FALSE");

async function toolPolicy(): Promise<string[]> {
  const lines: string[] = [];
  const failures: string[] = [];
  const stub = await startStub(STUB_PORT);
  mkdirSync(scratch, { recursive: true });

  const attempt = async <T>(label: string, run: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await run();
    } catch (error) {
      failures.push(`${label}: ${(error as Error).message}`);
    }
  };

  try {
    const digest = docker(["image", "inspect", IMAGE, "--format", "{{index .RepoDigests 0}}"]).out.trim();
    const imageNode = docker(["run", "--rm", "--entrypoint", "node", IMAGE, "--version"]).out.trim();
    const imageTypebox = docker(["run", "--rm", "--entrypoint", "node", IMAGE, "-p", "require('typebox/package.json').version"]).out.trim();
    const fixtureTypebox = JSON.parse(readFileSync(resolve(pluginSource, "node_modules/typebox/package.json"), "utf8"));
    lines.push(`IMAGE=${digest || IMAGE}`, `IMAGE_TAG=${IMAGE}`, `NODE=${imageNode} (image); host ${process.version}`);
    lines.push("STUB_MODEL_API=openai-completions (POST /v1/chat/completions, streamed SSE)");

    const spec = await attempt("spec policy", () => scenario("s01-spec", {}, stub));
    if (spec) {
      const extra = spec.requestTools.filter((tool) => !["probe_a", "probe_b"].includes(tool));
      lines.push(`SPEC_POLICY_TOOLS=${list(spec.requestTools)}`);
      lines.push(`F2=${flag(extra.length === 0 && spec.requestTools.length === 2)}`);
      lines.push(`F2_EXTRA_CORE_TOOLS=${list(extra)}`);
      lines.push(`FORBIDDEN_CORE_PRESENT=${list(spec.requestTools.filter((tool) => FORBIDDEN_CORE.includes(tool)))}`);
      lines.push(`TOOL_LIST_MECHANISM=tools.effective gateway RPC (openclaw gateway call, toolAccess.tools status available); matches the model request: ${flag(list(spec.effectiveAvailable) === list(spec.requestTools))}`);
      lines.push(`TS_PLUGIN=${flag(String(spec.inspect.plugin.source).endsWith("index.ts") && spec.inspect.plugin.status === "loaded")}`);
      lines.push(`TYPEBOX_PKG=${fixtureTypebox.name}@${fixtureTypebox.version} (image ships ${imageTypebox || "none"}); plugin tool schemas built with it loaded: ${flag(spec.inspect.plugin.toolNames.length === 2)}`);
      lines.push(`PLUGIN_COMMANDS=${list(spec.inspect.plugin.commands)}`);
      lines.push(`F43_LOAD_PATHS=${flag(spec.inspect.plugin.origin === "config" && spec.inspect.plugin.status === "loaded")}`);
    }

    const denied = await attempt("deny presence and probe_b", () => scenario("s02-deny", { deny: [...SPEC_DENY, "presence", "probe_b"] }, stub));
    if (denied) {
      lines.push(`DENY_PRESENCE_AND_PROBE_B_TOOLS=${list(denied.requestTools)}`);
      lines.push(`F2_AFTER_DENYING_PRESENCE=${flag(list(denied.requestTools) === "probe_a")}`);
      lines.push(`F3=${flag(!denied.requestTools.includes("probe_b") && denied.requestTools.includes("probe_a"))}`);
    }

    const noWebDeny = await attempt("no group:web deny", () =>
      scenario("s03-noweb", { deny: SPEC_DENY.filter((entry) => entry !== "group:web") }, stub),
    );
    if (noWebDeny) {
      lines.push(`NO_WEB_DENY_TOOLS=${list(noWebDeny.requestTools)}`);
      lines.push(`F49_WEB_ABSENT=${flag(!noWebDeny.requestTools.some((tool) => WEB_TOOLS.includes(tool)))}`);
    }

    const toolSearch = await attempt("tool search unset", () => scenario("s04-toolsearch", { toolSearchUnset: true }, stub));
    if (toolSearch) {
      lines.push(`TOOL_SEARCH_UNSET_TOOLS=${list(toolSearch.requestTools)}`);
      lines.push(`F51=${flag(toolSearch.requestTools.includes("tool_search") && !toolSearch.requestTools.includes("probe_a"))}`);
    }

    const collide = await attempt("core-name collision", () =>
      scenario(
        "s05-collide",
        { plugins: ["probe-plugin", "collide-plugin"], loadPaths: [`${STATE}/probe-plugin`, `${STATE}/probe-plugin/collide`] },
        stub,
      ),
    );
    if (collide) {
      const presence = (collide.effective.groups as { tools: { id: string; source: string }[] }[]).flatMap((g) => g.tools).filter((t) => t.id === "presence");
      lines.push(`COLLISION_TOOLS=${list(collide.requestTools)}`);
      lines.push(`F66_PRESENCE_OWNERS=${presence.map((t) => t.source).join(",") || "(none)"}`);
    }

    await attempt("allow plus alsoAllow validation", async () => {
      const name = "s06-validate";
      const config = configFor({});
      (config.tools as Record<string, unknown>).allow = ["probe_a"];
      prepareVolume(name, config);
      try {
        const validate = docker(["run", "--rm", "--entrypoint", "openclaw", "-v", `${name}:${STATE}`, IMAGE, "config", "validate"]);
        const output = `${validate.out}${validate.err}`.replace(/\s+/g, " ");
        lines.push(`F3_ALLOW_PLUS_ALSOALLOW_REJECTED=${flag(!validate.ok && /allow/i.test(output))} (config validate, exit ${validate.ok ? 0 : "nonzero"}: ${output.slice(0, 160)})`);
      } finally {
        removeRig(name);
      }
    });

    await attempt("plugins install", async () => {
      const name = "s07-install";
      const config = configFor({ loadPaths: [] });
      prepareVolume(name, config);
      try {
        const install = docker(["run", "--rm", "--entrypoint", "openclaw", "-v", `${name}:${STATE}`, IMAGE, "plugins", "install", `${STATE}/probe-plugin`, "--force"]);
        const installText = `${install.out}${install.err}`.replace(/\s+/g, " ");
        lines.push(`F43_PLUGINS_INSTALL_PATH=${flag(install.ok)} (openclaw plugins install <dir> --force, exit ${install.ok ? 0 : "nonzero"}: ${installText.match(/package install requires[^.]*\./)?.[0] ?? installText.slice(0, 200)})`);
        if (install.ok) {
          const inspect = docker(["run", "--rm", "--entrypoint", "openclaw", "-v", `${name}:${STATE}`, IMAGE, "plugins", "inspect", "probe-plugin", "--json"]);
          lines.push(`F43_INSTALLED_PLUGIN_STATUS=${inspect.ok ? (JSON.parse(inspect.out).plugin?.status ?? "(no status)") : "inspect failed"}`);
        }
      } finally {
        removeRig(name);
      }
    });
  } finally {
    await stub.close();
  }

  const hasCapturedNames = lines.some((line) => line.startsWith("SPEC_POLICY_TOOLS="));
  lines.push(...failures.map((failure) => `PROBE_FAILED ${failure}`));
  lines.push(failures.length === 0 && hasCapturedNames ? "PASS" : "FAIL");
  return lines;
}

const MARKER = {
  SOUL: "MARK_SOUL_A1",
  USER: "MARK_USER_B2",
  IDENTITY: "MARK_IDENT_C3",
  SKILL_NAME: "mark-skname-d4",
  SKILL_DESC: "MARK_SKDESC_E5",
  SKILL_BODY: "MARK_SKBODY_F6",
  USER_EDITED: "MARK_USER_EDIT_G7",
};

function exec(name: string, command: string): string {
  return dockerOrThrow(["exec", name, "sh", "-c", command]);
}

async function promptCommand(): Promise<string[]> {
  const lines: string[] = [];
  const failures: string[] = [];
  const stub = await startStub(STUB_PORT, Object.values(MARKER));
  const name = "s02-prompt-command";
  mkdirSync(resolve(scratch, name), { recursive: true });
  const reached = (found: string[], marker: string) => found.includes(marker);

  try {
    prepareVolume(name, configFor({ workspace: WORKSPACE }), true);
    try {
      await startGateway(name, true);

      const before = stub.requests.length;
      await cli(name, ["agent", "--agent", "main", "--message", "hello", "--json"]);
      const first = stub.requests.slice(before).at(-1);
      if (!first) throw new Error("the stub model received no request for the first turn");
      lines.push(`F7_SKILL_NAME_IN_PROMPT=${flag(reached(first.found, MARKER.SKILL_NAME))}`);
      lines.push(`F7_SKILL_DESCRIPTION_IN_PROMPT=${flag(reached(first.found, MARKER.SKILL_DESC))}`);
      lines.push(`F7_SKILL_BODY_IN_PROMPT=${flag(reached(first.found, MARKER.SKILL_BODY))}`);
      lines.push(`F7=${flag(reached(first.found, MARKER.SKILL_NAME) || reached(first.found, MARKER.SKILL_DESC))} (a workspace skill is visible to the model with the read tool denied; body ${flag(reached(first.found, MARKER.SKILL_BODY))})`);
      lines.push(`F47_SOUL=${flag(reached(first.found, MARKER.SOUL))}`, `F47_USER=${flag(reached(first.found, MARKER.USER))}`, `F47_IDENTITY=${flag(reached(first.found, MARKER.IDENTITY))}`);
      lines.push(`F47=${flag([MARKER.SOUL, MARKER.USER, MARKER.IDENTITY].every((marker) => reached(first.found, marker)))}`);

      exec(name, `sed -i 's/${MARKER.USER}/${MARKER.USER_EDITED}/' ${WORKSPACE}/USER.md`);
      const beforeFresh = stub.requests.length;
      await cli(name, ["agent", "--agent", "main", "--session-id", "fresh-session", "--message", "hello again", "--json"]);
      const fresh = stub.requests.slice(beforeFresh).at(-1);
      lines.push(`F47_RELOAD=${flag(Boolean(fresh && reached(fresh.found, MARKER.USER_EDITED) && !reached(fresh.found, MARKER.USER)))} (USER.md edited from outside, then a new session id)`);

      const skills = JSON.parse(await cli(name, ["skills", "list", "--json"])).skills as { name: string; source: string; eligible: boolean; modelVisible: boolean }[];
      const probeSkill = skills.find((skill) => skill.name === MARKER.SKILL_NAME);
      lines.push(`SKILLS_LIST_PROBE_SKILL=source ${probeSkill?.source}, eligible ${flag(Boolean(probeSkill?.eligible))}, modelVisible ${flag(Boolean(probeSkill?.modelVisible))}`);
      lines.push(`BUNDLED_SKILLS_MODEL_VISIBLE=${list(skills.filter((skill) => skill.source === "openclaw-bundled" && skill.modelVisible).map((skill) => skill.name))}`);

      const workspaceFiles = exec(name, `cd ${WORKSPACE} && find . -type f -not -path './skills/*' | sort`).trim().split("\n");
      const defaultWorkspace = docker(["exec", name, "sh", "-c", `ls -A ${STATE}/workspace 2>/dev/null | head -20`]).out.trim().split("\n").filter(Boolean);
      lines.push(`WORKSPACE_PATH_CONFIGURABLE=${flag(reached(first.found, MARKER.SOUL))} (agents.defaults.workspace=${WORKSPACE}, outside ${STATE}; its SOUL.md reached the prompt)`);
      lines.push(`WORKSPACE_WRITES=${list(workspaceFiles.map((file) => file.replace("./", "")))}`);
      lines.push(`DEFAULT_WORKSPACE_ENTRIES=${list(defaultWorkspace)}`);

      await cli(name, ["gateway", "call", "chat.send", "--params", JSON.stringify({ sessionKey: "agent:main:main", message: "/probe", idempotencyKey: "probe-command" }), "--json"]);
      let fields: string | undefined;
      for (let attempt = 0; attempt < 10 && !fields; attempt++) {
        await new Promise((done) => setTimeout(done, 1500));
        const history = JSON.parse(await cli(name, ["gateway", "call", "chat.history", "--params", JSON.stringify({ sessionKey: "agent:main:main", limit: 10 }), "--json"]));
        fields = JSON.stringify(history).match(/fields: ([A-Za-z0-9_:,]+)/)?.[1];
      }
      lines.push(`CMD_REACHED_VIA_CHAT_SEND=${flag(Boolean(fields))} (gateway call chat.send with message /probe; reply read from chat.history)`);
      lines.push(`CMD_CONTEXT_FIELDS=${fields ?? "(the command handler did not run)"}`);
      const present = (fields ?? "").split(",").filter((field) => !field.endsWith(":undefined")).map((field) => field.split(":")[0]);
      lines.push(`F21_SENDER_ID_FIELD=${flag(present.includes("senderId"))}`);
      lines.push(`F21_SENDER_IS_OWNER_FIELD=${flag(present.includes("senderIsOwner"))} (isAuthorizedSender present: ${flag(present.includes("isAuthorizedSender"))})`);
      lines.push("F21_REQUIRE_AUTH=UNKNOWN (not a context field; the registerCommand option was not tested)");
      lines.push("F21_NOTE=fields are from an internal gateway sender; a Telegram sender may fill more fields (P0-3)");
    } finally {
      writeFileSync(resolve(scratch, name, "gateway.log"), docker(["logs", name]).out);
    }

    const controls = [
      { label: "F7_CONTROL_READ_ALLOWED", name: "s02-read-allowed", extra: "read", deny: SPEC_DENY.filter((entry) => entry !== "group:fs") },
      { label: "F7_CONTROL_SKILLS_READ_ALLOWED", name: "s02-skills-read", extra: "skills_read", deny: SPEC_DENY },
    ];
    for (const control of controls) {
      mkdirSync(resolve(scratch, control.name), { recursive: true });
      prepareVolume(control.name, configFor({ workspace: WORKSPACE, deny: control.deny, alsoAllow: ["probe_a", "probe_b", control.extra] }), true);
      try {
        await startGateway(control.name, true);
        const beforeControl = stub.requests.length;
        await cli(control.name, ["agent", "--agent", "main", "--message", "hello", "--json"]);
        const request = stub.requests.slice(beforeControl).at(-1);
        const seen = (marker: string) => flag(Boolean(request && reached(request.found, marker)));
        lines.push(`${control.label}=tools ${list(request?.tools ?? [])}; skill name in prompt ${seen(MARKER.SKILL_NAME)}, description ${seen(MARKER.SKILL_DESC)}, body ${seen(MARKER.SKILL_BODY)}`);
      } finally {
        writeFileSync(resolve(scratch, control.name, "gateway.log"), docker(["logs", control.name]).out);
        removeRig(control.name);
      }
    }

    const doc = dockerOrThrow(["run", "--rm", "--entrypoint", "cat", IMAGE, "/app/docs/tools/slash-commands.md"]);
    const ownerOnlyRows = doc.split("\n").filter((row) => /^\s*\| `\//.test(row) && /owner/i.test(row));
    const ownerOnly = [...new Set(ownerOnlyRows.map((row) => /`(\/[a-z-]+)/.exec(row)?.[1]).filter(Boolean))];
    lines.push(`OWNER_ONLY_BUILTIN_CMDS_PER_DOCS=${list(ownerOnly as string[])}`);
    lines.push("NONOWNER_BUILTIN_CMDS=UNKNOWN at runtime: the local CLI sender is the owner and no non-owner sender exists here. Docs (tools/slash-commands.md) say authorized non-owners are refused on owner-only commands. P0-3 covers the runtime check.");
    lines.push("OWNER_ALLOW_FROM_RESTRICTS=UNKNOWN at runtime. Docs: commands.ownerAllowFrom is the explicit owner allowlist, separate from commands.allowFrom.");
  } catch (error) {
    failures.push((error as Error).message);
  } finally {
    removeRig(name);
    await stub.close();
  }
  lines.push(...failures.map((failure) => `PROBE_FAILED ${failure}`));
  lines.push(failures.length === 0 ? "PASS" : "FAIL");
  return lines;
}

async function telegram(): Promise<string[]> {
  process.loadEnvFile(resolve(root, "deploy/.env"));
  const token = process.env.TELEGRAM_BOT_TOKEN_DEV as string;
  const owner = process.env.TELEGRAM_OWNER_ID as string;
  const stranger = "1000000001";
  const lines: string[] = [];
  const failures: string[] = [];
  const stub = await startStub(STUB_PORT);
  const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const redact = (text: string) => text.split(owner).join("<owner-id>").replace(/\s+/g, " ").slice(0, 220);
  const ask = (text: string) => console.log(`ACTION: ${text}`);

  const config = (name: string, options: { allowFrom: string[]; ownerAllowFrom: string[]; plugins: string[] }) =>
    configFor({
      plugins: options.plugins,
      extra: {
        channels: { telegram: { enabled: true, botToken: token, dmPolicy: "allowlist", allowFrom: options.allowFrom } },
        commands: { ownerAllowFrom: options.ownerAllowFrom.map((id) => `telegram:${id}`) },
      },
    });

  const sessionHistory = async (name: string): Promise<string> => {
    const history = await cli(name, ["gateway", "call", "chat.history", "--params", JSON.stringify({ sessionKey: "agent:main:main", limit: 30 }), "--json"]).catch(() => "");
    const commands = docker(["exec", name, "sh", "-c", "cat /tmp/probe-commands.log 2>/dev/null"]).out;
    return `${history}\n${commands}`;
  };

  const waitFor = async (name: string, test: (history: string, log: string) => boolean, seconds: number) => {
    for (let waited = 0; waited < seconds; waited += 5) {
      const history = await sessionHistory(name);
      const log = docker(["logs", name]).out;
      if (test(history, log)) return { history, log, ok: true };
      await sleep(5000);
    }
    return { history: await sessionHistory(name), log: docker(["logs", name]).out, ok: false };
  };

  const phase = async (name: string, options: Parameters<typeof config>[1], run: (name: string) => Promise<void>) => {
    mkdirSync(resolve(scratch, name), { recursive: true });
    prepareVolume(name, config(name, options));
    try {
      await startGateway(name);
      await run(name);
    } catch (error) {
      failures.push(`${name}: ${(error as Error).message}`);
    } finally {
      writeFileSync(resolve(scratch, name, "gateway.log"), redact2(docker(["logs", name]).out, token));
      removeRig(name);
    }
  };
  const redact2 = (text: string, secret: string) => text.split(secret).join("<token>");

  try {
    await phase("s03-telegram-spec", { allowFrom: [owner], ownerAllowFrom: [owner], plugins: ["probe-plugin"] }, async (name) => {
      const status = await cli(name, ["channels", "status", "--probe"]).catch((error) => String(error));
      writeFileSync(resolve(scratch, name, "channels-status.txt"), redact2(status, token));
      lines.push(`PLUGINS_ALLOW_ONLY_PROBE_TELEGRAM_RUNNING=${flag(/telegram[^\n]*(running|connected|ready|ok)/i.test(status) && !/not (running|configured)/i.test(status))} (plugins.allow lists only probe-plugin)`);
    });

    const plugins = ["probe-plugin", "telegram"];
    await phase("s03-telegram-owner", { allowFrom: [owner], ownerAllowFrom: [owner], plugins }, async (name) => {
      const status = await cli(name, ["channels", "status", "--probe"]).catch((error) => String(error));
      writeFileSync(resolve(scratch, name, "channels-status.txt"), redact2(status, token));
      lines.push(`PLUGINS_ALLOW_WITH_TELEGRAM_RUNNING=${flag(/telegram[^\n]*(running|connected|ready|ok)/i.test(status) && !/not (running|configured)/i.test(status))}`);

      const sent = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: owner, text: "S0-3 probe: Bot API send while the gateway polls." }),
      }).then((response) => response.json() as Promise<{ ok: boolean }>, (error) => ({ ok: false, error: String(error) }));
      lines.push(`BOT_API_SEND_WHILE_GATEWAY_POLLS=${flag(sent.ok)}`);

      ask("Send /probe to the bot, then send: hello");
      const result = await waitFor(name, (history) => history.includes("fields:") && history.includes('"ok"'), 240);
      writeFileSync(resolve(scratch, name, "history.json"), redact(result.history));
      const reply = /fields: ([A-Za-z0-9_:,]+)\|sender=(\d+)\|channel=(\w+)\|authorized=(\w+)\|owner=(\w+)/.exec(result.history);
      lines.push(`TELEGRAM_COMMAND_REACHED=${flag(Boolean(reply))}`);
      lines.push(`TELEGRAM_CMD_CONTEXT_FIELDS=${reply?.[1] ?? "(none)"}`);
      lines.push(`F21_SENDER_ID_IS_TELEGRAM_USER_ID=${flag(reply?.[2] === owner)} (channel ${reply?.[3]}, isAuthorizedSender ${reply?.[4]}, senderIsOwner ${reply?.[5]})`);
      lines.push(`ALLOWED_SENDER_REACHES_MODEL=${flag(result.history.includes('"ok"'))}`);
    });

    await phase("s03-telegram-nonowner", { allowFrom: [owner], ownerAllowFrom: [stranger], plugins }, async (name) => {
      ask("Send these three messages to the bot, in order: /probe  then  /config  then  /status");
      const result = await waitFor(name, (_history, log) => (log.match(/Inbound message telegram:/g) ?? []).length >= 3, 240);
      await sleep(10000);
      const final = await waitFor(name, () => true, 5);
      writeFileSync(resolve(scratch, name, "history.json"), redact(final.history));
      const reply = /fields: ([A-Za-z0-9_:,]+)\|sender=(\d+)\|channel=(\w+)\|authorized=(\w+)\|owner=(\w+)/.exec(final.history);
      lines.push(`NONOWNER_INBOUND_MESSAGES=${(result.log.match(/Inbound message telegram:/g) ?? []).length}`);
      lines.push(`NONOWNER_PLUGIN_COMMAND_RUNS=${flag(Boolean(reply))} (commands.ownerAllowFrom lists another ID; isAuthorizedSender ${reply?.[4]}, senderIsOwner ${reply?.[5]})`);
      lines.push("NONOWNER_BUILTIN_REPLIES=the replies to /config and /status go straight to Telegram and are not in the transcript or log; the owner reports them in WORK.md S0-3 packet");
    });

    await phase("s03-telegram-stranger", { allowFrom: [stranger], ownerAllowFrom: [stranger], plugins }, async (name) => {
      const before = stub.requests.length;
      ask("Send the message: blocked test (the bot should not answer)");
      await sleep(45000);
      const log = docker(["logs", name]).out;
      lines.push(`ALLOWLIST_BLOCKS_OTHER_SENDER=${flag(stub.requests.length === before)} (allowFrom excludes the owner's ID; model requests ${stub.requests.length - before})`);
      lines.push(`ALLOWLIST_LOG_MENTIONS_BLOCK=${flag(/block|denied|unauthor|not allowed|allowlist|pairing/i.test(log))}`);
    });
  } finally {
    await stub.close();
  }
  lines.push("DEFERRED=a real second Telegram account (grader stand-in) is not available; ownership and allow-list behavior above use the owner's account with changed config (docs/ACCOUNTS.md)");
  lines.push(...failures.map((failure) => `PROBE_FAILED ${failure}`));
  lines.push(failures.length === 0 ? "PASS" : "FAIL");
  return lines;
}

const probes: Record<string, () => Promise<string[]>> = { "tool-policy": toolPolicy, "prompt-command": promptCommand, telegram };
const evidenceFiles: Record<string, string> = { "tool-policy": "s0-1-tool-policy.txt", "prompt-command": "s0-2-prompt-command.txt", telegram: "s0-3-telegram.txt" };
const name = process.argv[2] ?? "";
if (!probes[name]) {
  console.error(`usage: node deploy/local/probe.ts <${Object.keys(probes).join("|")}>`);
  process.exit(2);
}
const output = (await probes[name]()).join("\n");
mkdirSync(resolve(root, "evidence/checks"), { recursive: true });
writeFileSync(resolve(root, "evidence/checks", evidenceFiles[name]), `${output}\n`);
console.log(output);
process.exit(output.endsWith("PASS") ? 0 : 1);
