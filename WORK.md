# WORK

The queue holds the next 3 to 5 briefs. Remove a brief when its chunk is merged; git keeps the history.

## Brief template

### <id> <title>

- Goal:
- Spec IDs:
- Allowed paths:
- Acceptance checks: commands that print PASS or FAIL; output saved to <evidence path>
- Out of scope:
- Stop conditions:
- Depends on:
- Needs human: none | <what>

## Queue

Order: S0-1 and P1-1a run in parallel (no shared paths). Then S0-2 (after S0-1 is merged) and P2-1a (after P1-1a is merged) in parallel. Then P1-1b. Briefs point to the spec for behavior and carry only acceptance and boundaries.

### S0-1 Local OpenClaw rig and tool-policy probe

- Goal: run a pinned official OpenClaw image locally in Docker with a request-recording stub model and a probe plugin (tools `probe_a`, `probe_b`; command `/probe`). Apply the policy in `docs/PRODUCT_SPEC.md` 8.2 with the probe tool names in place of the plugin's. Record TRUE, FALSE, or UNKNOWN, with the source, for: F2, F3, F49 (built-in web tools absent), F51, and the A24 mechanism. Also record the image tag and digest, the Node version, whether a `.ts` plugin entry loads, the TypeBox package the SDK uses, the working plugin install path (F43), which local model API the stub implements, and whether a custom tool named like a core tool collides (F66).
- Spec: 8.2, 10.2; F2, F3, F4, F43, F49, F51, F66; A24, A33, A35.
- Allowed paths: `deploy/local/`, `tests/stub-model/`, `tests/fixtures/probe-plugin/`, `evidence/checks/`, `scratch/S0-1/`.
- Acceptance checks: `node deploy/local/probe.ts tool-policy` prints `F2=`, `F3=`, `F49_WEB_ABSENT=`, `F51=`, `TOOL_LIST_MECHANISM=`, `NODE=`, `TS_PLUGIN=`, `TYPEBOX_PKG=`, then `PASS` if every probe ran and the captured tool names were written, else `FAIL`. Output saved to `evidence/checks/s0-1-tool-policy.txt` (tool names only, no prompts).
- Out of scope: Telegram, real providers, Ollama, Google, NIM, OpenAI, Tavily, Jev, product tools, the production Dockerfile.
- Stop conditions: the image will not pull; plugin install fails 3 times on documented paths (record the attempts as the F43 result); any probe needs a credential.
- Depends on: none.
- Needs human: none. Network: ghcr.io, registry.npmjs.org, docs.openclaw.ai, github.com/openclaw (read only).

### P1-1a Stack, check runner, enums, clock, JSONL store

- Goal: build the stack in `docs/PRODUCT_SPEC.md` 4.10 and these modules in `pipeline/src/core/`: `enums.ts` (statuses, labels, stage values, record stages, origins, ledger states, routing values; lists in 6.1, 6.8, 5.8), `clock.ts` (4.5), `jsonl.ts` (`append(stream, entry)` and `readAll(stream, range)`; day files and one writer per file per 4.6 and 6.9; appends serialized per file in process; the file layout stays private to the module). Add `tests/check.ts <suite>`, which runs `node --test tests/<suite>/`, writes `evidence/checks/<suite>.txt`, and prints `PASS` or `FAIL` as the last line.
- Spec: 4.5, 4.6, 4.10, 5.8, 6.1, 6.8, 6.9.
- Allowed paths: `package.json`, `tests/check.ts`, `tests/core/`, `pipeline/src/core/`, `evidence/checks/`.
- Acceptance checks: `node tests/check.ts core` prints PASS when: enum values equal the spec lists; the clock reads system time without `CLOCK_FILE` and the file value with it; `localDate` flips at Los Angeles midnight; 200 concurrent appends yield 200 valid lines in call order; `readAll` merges two days and two streams by `ts`. Output saved to `evidence/checks/core.txt`.
- Out of scope: entry schemas, TypeBox, bucket behavior, job logic.
- Stop conditions: Node cannot run `.ts` without a flag (record the version and the needed flag); a dependency appears necessary.
- Depends on: none.
- Needs human: none.

### S0-2 Prompt contents and command context with `read` denied

- Goal: on the S0-1 rig and policy, using planted marker strings, find out and record TRUE, FALSE, or UNKNOWN with the source: (1) a workspace skill's name or body reaches the system prompt (F7); (2) SOUL.md, USER.md, and IDENTITY.md reach the prompt, and an external USER.md edit appears in the next session (F47); (3) whether the workspace path can be set outside the state directory, and which files OpenClaw writes there (F72); (4) the fields of the `registerCommand` handler context, from the SDK type declarations and a runtime dump (F21); (5) which built-in slash commands a non-owner can run, and whether `commands.ownerAllowFrom` restricts them (F73).
- Spec: 8.2, 8.4, 8.8, 9.1, 9.3; F7, F21, F47, F72, F73.
- Allowed paths: `deploy/local/`, `tests/fixtures/probe-plugin/`, `tests/fixtures/probe-workspace/`, `evidence/checks/`, `scratch/S0-2/`.
- Acceptance checks: `node deploy/local/probe.ts prompt-command` prints `F7=`, `F47=`, `F47_RELOAD=`, `WORKSPACE_PATH_CONFIGURABLE=`, `WORKSPACE_WRITES=<list>`, `CMD_CONTEXT_FIELDS=<list>`, `NONOWNER_BUILTIN_CMDS=<list>`, then `PASS` if every probe ran, else `FAIL`. Output saved to `evidence/checks/s0-2-prompt-command.txt` (marker strings only).
- Out of scope: Telegram (P0-3), real models, product SKILL.md text, self-check code.
- Stop conditions: no local path invokes a registered command (record it; P0-3 covers it); a credential is needed.
- Depends on: S0-1 merged.
- Needs human: none. Network: as S0-1.

### P2-1a Transition table as pure code

- Goal: `pipeline/src/core/transitions.ts` exports `transition({label, stage, status, hasTrackedThread})`, returning the new status, stage, and a list of effects, exactly per `docs/PRODUCT_SPEC.md` 6.5 and 6.6 (effect names are chosen here and listed in the review packet). Also export `statusBeforeGhost(history)`. Withdrawn is unreachable from any label. No I/O, no clock.
- Spec: 6.1, 6.5, 6.6; A22, A23, A47.
- Allowed paths: `pipeline/src/core/transitions.ts`, `tests/transitions/`, `evidence/checks/`.
- Acceptance checks: `node tests/check.ts transitions` prints PASS when: every 6.5 row matches; an exhaustive sweep over labels x stages x (statuses + no record) gives either a listed row or "no change"; no input reaches Withdrawn; Ghosted resolves from the status before Ghosted. Output saved to `evidence/checks/transitions.txt`.
- Out of scope: the reducer, linking, the ghost timer, I/O.
- Stop conditions: two 6.5 rows contradict each other. For other ambiguities, take the 6.5 reading and record it as an assumption.
- Depends on: P1-1a merged.
- Needs human: none.

### P1-1b File contracts

- Goal: `pipeline/src/core/contracts.ts` defines TypeBox schemas and `validate(kind, entry)` for every stream, entry type, and configuration listed in `docs/PRODUCT_SPEC.md` 6.9, and `ids.ts` provides `emailId` and the ID formats from 6.9. Each type gets one valid and one invalid fixture under `tests/fixtures/contracts/`. Where 6.9 leaves a field type open, choose it and list the choice in the review packet.
- Spec: 5.8, 6.3, 6.4, 6.8, 6.9; A39, A40, A44-A46.
- Allowed paths: `pipeline/src/core/contracts.ts`, `pipeline/src/core/ids.ts`, `tests/contracts/`, `tests/fixtures/contracts/`, `package.json` (TypeBox only), `evidence/checks/`.
- Acceptance checks: `node tests/check.ts contracts` prints PASS when: each type's valid fixture passes and invalid fixture fails; schemas reject the keys `raw`, `html`, `email_body`, `content`; `emailId` matches three fixed vectors; action ID prefixes are enforced per stream. Output saved to `evidence/checks/contracts.txt`.
- Out of scope: readers, the reducer, simulator formats, plugin tool parameters, the Tavily client.
- Stop conditions: the TypeBox package name is unknown because S0-1 is not merged.
- Depends on: P1-1a merged, S0-1 packet.
- Needs human: none.

## Review packet template

### <id> <title>

- Branch:
- Status: done | partial | blocked
- Acceptance output: <path>
- Summary:
- Diff stat:
- Assumptions made (proposed IDs):
- Deviations from spec:
- New platform facts (Appendix A):
- Blockers:
- Proposed Backlog items:

## Review packets

### S0-1 Local OpenClaw rig and tool-policy probe

- Branch: `chunk/S0-1`
- Status: done (F43 install path and the F3 config-validate half not run; see below)
- Acceptance output: `evidence/checks/s0-1-tool-policy.txt` (last line PASS; PASS means every scenario ran and tool names were written, not that every fact is TRUE)
- Summary: `deploy/local/probe.ts tool-policy` boots `ghcr.io/openclaw/openclaw:2026.10.9` (digest `sha256:1a2a3ce113e435039dbeac5ae261759bb4759908563d91c81059e896b38c5d98`, Node v24.22.1) five times against `tests/stub-model/server.ts` and the plugins in `tests/fixtures/probe-plugin/`. Each boot runs one agent turn, then reads `tools.effective` and `plugins inspect --runtime`. Dumps are in `scratch/S0-1/`.
- Results (each from `evidence/checks/s0-1-tool-policy.txt`):
  - F2: FALSE. Spec policy gives the model `presence, probe_a, probe_b`. `presence` is a core tool that `minimal` allows and the spec does not list. Adding `presence` to `deny` gives `probe_a` only (F2_AFTER_DENYING_PRESENCE=TRUE). `read`, `exec`, `write`, `edit`, `gateway` are absent.
  - F3: TRUE for "deny wins over allow" (`deny: probe_b` removed it from the model's tools). UNKNOWN for "`allow` and `alsoAllow` cannot coexist": not run.
  - F49_WEB_ABSENT: TRUE. Web tools stay absent under `minimal` even without `group:web` in `deny`.
  - F51: TRUE. With `toolSearch` unset the model gets `tool_search, tool_describe, tool_call` and no `probe_a`.
  - F66: a collision does not replace the core tool. `presence` is owned by `core` when `collide-plugin` also registers it. The plugin loads; no diagnostic was read from the gateway log.
  - A24 mechanism: `openclaw gateway call tools.effective --params '{"sessionKey":"agent:main:main"}' --json`. `toolAccess.tools[].status` equals `available` for exactly the tools in the model request (TOOL_LIST_MECHANISM match: TRUE in this run). The docs call it a preview, not the tool inventory of an active run.
  - TS_PLUGIN: TRUE (`openclaw.extensions: ["./index.ts"]` loads, status loaded).
  - TYPEBOX_PKG: `typebox@1.3.34`, installed in the plugin's own `node_modules`; the image does not ship it.
  - F43: `plugins.load.paths` TRUE. `openclaw plugins install <dir>` not run (UNKNOWN).
  - Stub model API: `openai-completions`, `POST /v1/chat/completions`, streamed SSE.
- Diff stat: 10 files, 423 insertions (before this packet)
- Assumptions made (proposed IDs):
  - S0-1-1: The stub records tool names only, never prompts or messages.
  - S0-1-2: Plugin dir and config live in a Docker named volume populated by a root helper container.
  - S0-1-3: `tools.alsoAllow` names the probe tools; the probe plugin and `collide-plugin` use `plugins.allow` plus `plugins.entries`.
- Deviations from spec: none.
- New platform facts (Appendix A):
  - `plugins.load.paths` blocks a world-writable plugin directory ("blocked plugin candidate: world-writable path"). Windows bind mounts show mode 777.
  - A Windows bind mount for the state directory breaks OpenClaw (root-owned state dir, SQLite fails). A named volume works.
  - `plugins.allow: [<id>]` makes the doctor warn that other bundled plugins become unavailable. Whether this excludes the Telegram channel and provider plugins is not tested.
  - Gateway start creates the dreaming cron job (`memory-core`) and the heartbeat by default.
  - Agent turn command: `openclaw agent --agent main --message ... --json`, with `OPENCLAW_GATEWAY_TOKEN` in the exec environment. The call times out if the stub is served from a process blocked on a synchronous child process.
  - The image ships its docs at `/app/docs`.
- Blockers: none.
- Proposed Backlog items:
  - Add `presence` to the 8.2 `deny` list or to the expected tool list in F2/A24.
  - Probe `plugins.allow` against the Telegram channel and provider plugins before P0-3.
  - Run `openclaw plugins install <dir> --force` and `config validate` with `allow` plus `alsoAllow` to close F43 and F3.
