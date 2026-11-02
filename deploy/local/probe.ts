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
    agents: { defaults: { model: { primary: "stub/stub-1" } } },
    tools: {
      profile: "minimal",
      alsoAllow: ["probe_a", "probe_b"],
      deny,
      ...(policy.toolSearchUnset ? {} : { toolSearch: false }),
    },
    plugins: {
      allow: plugins,
      entries: Object.fromEntries(plugins.map((id) => [id, { enabled: true }])),
      ...(loadPaths.length ? { load: { paths: loadPaths } } : {}),
    },
  };
}

function prepareVolume(name: string, config: object) {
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
}

function removeRig(name: string) {
  docker(["rm", "-f", name]);
  docker(["volume", "rm", "-f", name]);
}

async function startGateway(name: string) {
  docker(["rm", "-f", name]);
  dockerOrThrow(["run", "-d", "--name", name, "--add-host", "host.docker.internal:host-gateway", "-v", `${name}:${STATE}`, IMAGE]);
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
  } finally {
    await stub.close();
  }

  const hasCapturedNames = lines.some((line) => line.startsWith("SPEC_POLICY_TOOLS="));
  lines.push(...failures.map((failure) => `PROBE_FAILED ${failure}`));
  lines.push(failures.length === 0 && hasCapturedNames ? "PASS" : "FAIL");
  return lines;
}

const probes: Record<string, () => Promise<string[]>> = { "tool-policy": toolPolicy };
const name = process.argv[2] ?? "";
if (!probes[name]) {
  console.error(`usage: node deploy/local/probe.ts <${Object.keys(probes).join("|")}>`);
  process.exit(2);
}
const output = (await probes[name]()).join("\n");
mkdirSync(resolve(root, "evidence/checks"), { recursive: true });
writeFileSync(resolve(root, "evidence/checks/s0-1-tool-policy.txt"), `${output}\n`);
console.log(output);
process.exit(output.endsWith("PASS") ? 0 : 1);
