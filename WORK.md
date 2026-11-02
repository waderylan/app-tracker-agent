# WORK

The queue holds briefs for the current phase. Review packets record each milestone on the phase branch.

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

Phase 1 only, branch `phase/1`. Execute milestones in order; commit each item with its review packet. Phase 1 gcloud setup and deployment are authorized. Interactive sign-ins require the owner. Prior merged Phase 0 briefs are retained in Git history. P2-1a is deferred to Phase 2.

### P1-1 Shared core and file contracts

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 4.5, 4.6, 4.10, 5.8, 6.1, 6.8, 6.9.
- Allowed paths: package.json, package-lock.json, pipeline/src/core/, tests/check.ts, tests/core/, tests/contracts/, tests/fixtures/contracts/, evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for core; contracts; check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: none.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-2 Runtime and OpenClaw configuration

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 8.2, 8.3, 8.8, 9.2.
- Allowed paths: deploy/config.ts, deploy/openclaw.template.json, deploy/runtime.example.json, deploy/.env.example, tests/config/, evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for config; check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-1.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-3 Fail-closed plugin skeleton

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 10.2, 10.3.
- Allowed paths: plugin/, tests/plugin/, deploy/local/phase1.ts, evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for plugin; node deploy/local/phase1.ts plugin; check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-1, P1-2.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-4 Pinned image, userspace forwarder and boot

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 4.7, 4.9, 4.10.
- Allowed paths: deploy/Dockerfile, deploy/Dockerfile.dockerignore, deploy/config.ts, deploy/.env.example, deploy/boot.ts, deploy/forwarder.ts, deploy/local/phase1.ts, deploy/openclaw.template.json, tests/boot/, tests/forwarder/, evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for boot; forwarder; node deploy/local/phase1.ts system (fresh boot); check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-2, P1-3.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-5 Effective-tool self-check and isolation report

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 8.1, 8.2.
- Allowed paths: deploy/selfcheck.ts, deploy/boot.ts, deploy/local/phase1.ts, tests/isolation/, evidence/checks/, evidence/isolation/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for isolation; node deploy/local/phase1.ts system (startup report); check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-3, P1-4.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-6 Consistent snapshots, restore and log export

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 4.6, 12.3, 8.3.
- Allowed paths: deploy/persistence.ts, deploy/boot.ts, deploy/local/phase1.ts, tests/persistence/, evidence/checks/, evidence/persistence/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for persistence; node deploy/local/phase1.ts system (fresh-state restore); check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-4.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-7 Telegram sender and file sink

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 4.4, 6.9.
- Allowed paths: pipeline/src/adapters/telegram.ts, tests/telegram/, evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for telegram; check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-1.
- Needs human: none. Network: localhost, registry.npmjs.org, ghcr.io, registry-1.docker.io, auth.docker.io, dl.tailscale.com, github.com/openclaw/gogcli (pinned image/build inputs only).

### P1-8 Attended deployment and cloud-probe preparation

- Goal: implement the matching SCOPE.md row; no behavior beyond its spec references.
- Spec IDs: 4.7, 4.8, 8.9; F55, F57, F67, F68, F69.
- Allowed paths: deploy/cloud.ts, deploy/cloud-probes.ts, deploy/local/auth-login.ts, deploy/auth.ts, deploy/gateway.ts, deploy/config.ts, docs/PRODUCT_SPEC.md (4.8, Appendix A platform facts and their corresponding inline tags), deploy/boot.ts, tests/boot/, tests/cloud/, evidence/isolation/, evidence/persistence/, evidence/routing/, deploy/local/phase1.ts (gate and native supervisor authentication acceptance), evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for cloud; node deploy/local/phase1.ts gate; check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-4, P1-5, P1-6.
- Needs human: cloud deploy, secrets, OAuth, Tailscale and pairing. Network for unattended work: localhost only.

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
- Status: done
- Acceptance output: `evidence/checks/s0-1-tool-policy.txt` (last line PASS; PASS means every scenario ran and tool names were written, not that every fact is TRUE)
- Summary: `deploy/local/probe.ts tool-policy` boots `ghcr.io/openclaw/openclaw:2026.10.9` (digest `sha256:1a2a3ce113e435039dbeac5ae261759bb4759908563d91c81059e896b38c5d98`, Node v24.22.1) five times against `tests/stub-model/server.ts` and the plugins in `tests/fixtures/probe-plugin/`. Each boot runs one agent turn, then reads `tools.effective` and `plugins inspect --runtime`. Dumps are in `scratch/S0-1/`.
- Results (each from `evidence/checks/s0-1-tool-policy.txt`):
  - F2: FALSE. Spec policy gives the model `presence, probe_a, probe_b`. `presence` is a core tool that `minimal` allows and the spec does not list. Adding `presence` to `deny` gives `probe_a` only (F2_AFTER_DENYING_PRESENCE=TRUE). `read`, `exec`, `write`, `edit`, `gateway` are absent.
  - F3: TRUE. `deny: probe_b` removed it from the model's tools, and `openclaw config validate` rejects `allow` plus `alsoAllow` in one scope ("tools cannot set both allow and alsoAllow in the same scope").
  - F49_WEB_ABSENT: TRUE. Web tools stay absent under `minimal` even without `group:web` in `deny`.
  - F51: TRUE. With `toolSearch` unset the model gets `tool_search, tool_describe, tool_call` and no `probe_a`.
  - F66: a collision does not replace the core tool. `presence` is owned by `core` when `collide-plugin` also registers it. The plugin loads; no diagnostic was read from the gateway log.
  - A24 mechanism: `openclaw gateway call tools.effective --params '{"sessionKey":"agent:main:main"}' --json`. `toolAccess.tools[].status` equals `available` for exactly the tools in the model request (TOOL_LIST_MECHANISM match: TRUE in this run). The docs call it a preview, not the tool inventory of an active run.
  - TS_PLUGIN: TRUE (`openclaw.extensions: ["./index.ts"]` loads, status loaded).
  - TYPEBOX_PKG: `typebox@1.3.34`, installed in the plugin's own `node_modules`; the image does not ship it.
  - F43: `plugins.load.paths` TRUE, and it loads the `.ts` entry directly. `openclaw plugins install <dir> --force` FAILS for a TypeScript entry: it needs compiled output (`./dist/index.js`, `./index.js`, and similar) next to `./index.ts`. Installing a plugin that ships compiled JavaScript was not tested.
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
  - Decide how the plugin reaches the image: `plugins.load.paths` with the `.ts` entry works, `plugins install` needs compiled JavaScript.

### S0-2 Prompt contents and command context with `read` denied

- Branch: `phase-0` (integration branch)
- Status: done
- Acceptance output: `evidence/checks/s0-2-prompt-command.txt` (last line PASS)
- Summary: `node deploy/local/probe.ts prompt-command` plants marker strings in a probe workspace (`tests/fixtures/probe-workspace/`), points `agents.defaults.workspace` at `/home/node/ws` (outside the state directory), and checks which markers appear in the model request. Two control rigs allow `read` and `skills_read`.
- Results:
  - F7: FALSE under the spec policy. With `read` denied, the workspace skill's name, description, and body are absent from the model request, although `openclaw skills list` shows it eligible and model-visible. With `read` allowed, or with only `skills_read` allowed, the name and description appear and the body does not. 13 bundled skills are also model-visible (clawhub, control-ui, diagram-maker, healthcheck, meme-maker, node-connect, node-inspect-debugger, notion, python-debugpy, skill-creator, spike, visualize, weather).
  - F47: TRUE for SOUL.md, USER.md, IDENTITY.md. An outside edit of USER.md appears in a new session (F47_RELOAD TRUE).
  - F72: the workspace path is configurable outside the state directory. OpenClaw wrote `AGENTS.md` into the workspace; the default `<state>/workspace` was not created.
  - F21: the command handler context has `senderId`, `isAuthorizedSender`, `channel`, `from`, `to`, `sessionKey`, `config`, and binding helpers. It has no `senderIsOwner`. `requireAuth` was not tested.
  - F73: UNKNOWN from this probe (no non-owner sender locally). Covered by the P0-3 packet.
  - A registered plugin command runs through `gateway call chat.send`; the reply is read from `chat.history`. The `openclaw agent --message "/probe"` path did not show a handler reply.
- Assumptions made (proposed IDs):
  - S0-2-1: The skill markers are a name `mark-skname-d4`, a description marker, and a body marker.
  - S0-2-2: "Visible to the model" means the marker string is in the model request body the stub received.
- Deviations from spec: the brief's allowed paths do not include `tests/stub-model/`. The stub gained an optional `markers` argument that records which markers appear in each request (never the request body).
- New platform facts (Appendix A): the F7 and F72 results above; `skills_read` is a separate core tool that `read` implies; bundled skills are model-visible by default.
- Blockers: none.
- Proposed Backlog items:
  - Decide how skills reach the model: allow `skills_read` in the policy, or put skill text in workspace files.
  - Decide whether bundled skills should be disabled for R14.

### P0-3 Telegram access control (no brief in the queue; SCOPE item P0-3)

- Branch: `phase-0`
- Status: in progress. The owner-account checks are done; the checks that need a real second Telegram account are deferred and still required for grading.
- Acceptance output: `evidence/checks/s0-3-telegram.txt` (last line PASS, with a DEFERRED line)
- Summary: `node deploy/local/probe.ts telegram` boots the rig with the dev bot `@WRjobassistant_bot` and a stub model, in four phases. The owner sent messages when the script asked. Settings change between phases to simulate other senders with one account.
- Results:
  - F21: a Telegram sender's ID reaches the command handler (`senderId` equals the Telegram user ID); `channel` is `telegram`. `senderIsOwner` is not a field. `isAuthorizedSender` is TRUE for an allow-listed sender.
  - F22: `dmPolicy: allowlist` with `allowFrom` excluding the owner blocked the owner's message (0 model requests). An allow-listed sender's message reached the model.
  - F73: with `commands.ownerAllowFrom` listing another ID, the allow-listed owner could run the plugin command `/probe`, while the built-in diagnostic commands received no reply at all (owner report; the gateway log says "visible channel turn dispatched with no queued reply payloads"). So a chat-allowed non-owner is not refused with a message; owner-only and some inline commands are silently dropped.
  - Bot API `sendMessage` succeeds while the gateway long-polls.
  - With `plugins.allow` listing only `probe-plugin`, the configured Telegram channel still started (3 plugins loaded: memory-core, probe-plugin, telegram).
  - A Telegram direct message maps to session `agent:main:main`. Replies to commands go straight to Telegram and are not in the session transcript.
- Assumptions made (proposed IDs):
  - P0-3-1: The fake stranger ID `1000000001` stands for another sender.
  - P0-3-2: The probe command writes its context to `/tmp/probe-commands.log` in the container so the script can read it.
- Deviations from spec: no brief exists for P0-3; the SCOPE row and spec sections 8.4, 8.8 were used.
- New platform facts (Appendix A): the F21, F22, F73 results above.
- Blockers: the grader stand-in account (deferred, `docs/ACCOUNTS.md`): approver-versus-reader refusal with a second real account is not tested.
- Proposed Backlog items:
  - The approver check must compare `senderId` to the plugin's own approver list, because `senderIsOwner` is not provided.

### P0-4 Google adapters (no brief in the queue; SCOPE item P0-4)

- Branch: `phase-0`
- Status: in progress. Single-account checks done; sending from a second mailbox and invitations from another organizer are deferred (account 2).
- Acceptance output: `evidence/checks/s0-4-google.txt` (last line PASS, with a DEFERRED line)
- Summary: `node deploy/local/probe-google.ts` runs `gog` v0.47.1 against the test account (William Ryan) with the pipeline and simulator OAuth clients.
- Results:
  - JSON shapes for `gmail search`, `gmail get`, `calendar create`, `calendar events`, and `calendar event` are listed in the evidence file.
  - F39: import worked with only `gmail.insert` and `gmail.readonly`.
  - F40: import honors arbitrary dates (`--internal-date-source dateHeader`), labels, and threading by headers (`In-Reply-To`, `References`, a `Re:` subject). Importing the same Message-ID twice returns the same message. `gog gmail import` has no `threadId` flag and returns only `messageId` (its other fields are empty), so results are read back with `gmail get`. The REST `threadId` parameter is UNKNOWN.
  - F36: the file keyring backend works non-interactively (credentials set and list with `GOG_KEYRING_BACKEND=file`, `GOG_KEYRING_PASSWORD`, `--no-input`). A full browser login was not repeated.
  - F37: the calendar service lists only the full `calendar` scope.
  - The pipeline login also holds calendar write access (it has the full calendar scope).
- Assumptions made (proposed IDs):
  - P0-4-1: Probe messages use the label `STARRED` so they stay out of the inbox.
  - P0-4-2: The probe calendar event is created on the test calendar and deleted in the same run.
- Deviations from spec: no brief exists for P0-4; the SCOPE row and spec 8.3 were used. Two probe emails remain in the test mailbox (subject "S0-4 probe thread"); the logins have no scope to trash them.
- New platform facts (Appendix A): the F36, F37, F39, F40 results above.
- Blockers: test account 2 (deferred, graded).
- Proposed Backlog items:
  - The simulator's reset guard needs delete access to remove imported mail.

### P0-5 Model APIs (no brief in the queue; SCOPE item P0-5)

- Branch: `phase-0`
- Status: done
- Acceptance output: `evidence/routing/s0-5-models.txt` (last line PASS)
- Summary: `node deploy/local/probe-models.ts` calls NIM, Tavily, Jev through the Vercel AI Gateway, and Gemma through Ollama, and records fields, latency, and behavior.
- Results:
  - NIM: `nvidia/nemotron-3.5-lightning-30b-a3b` reasons by default; `chat_template_kwargs: {enable_thinking: false}` turns reasoning off (0 reasoning tokens). A `/no_think` system message does not. The catalog lists models that return 404 (`mistralai/mistral-large-2-instruct`, `google/gemma-3-12b-it`). The backup that answered is `nvidia/nemotron-3.5-super-vl-120b-a12b`. The hw2 project documents a limit of 40 requests per minute on NIM; it was not tested here.
  - Tavily: `POST /search` returns HTTP 200 with `results[]`, `response_time`, `usage`, `request_id`; basic depth costs 1 credit.
  - Jev: chat completions returns HTTP 400 ("decision model"). `POST https://ai-gateway.vercel.sh/v1/evaluate` with `{model, state, questions}` works for `typesafe-ai/jev`, `jev-1.14.0`, and `jev-1.13.0`. A choice question returns `choice`, `probabilities`, and `confidence`. Latency was 183-343 ms. Pricing is $0.000000042 per input token and free output, about $0.000015 per 354-token call. An empty `questions` object returns HTTP 400.
  - F71: the gateway exposes `GET /v1/credits` (balance $10.88 at the check). Whether a card is billed after credits run out, and the exhausted-credit error, are UNKNOWN (not tested).
  - Gemma: `gemma4:e4b` (7.5B, Q4_K_M, 6.6 GB) runs on the RTX 3070 Laptop GPU (8 GB) at 100% GPU with context 16384 and 29000. `think: false` and a JSON schema in `format` both work. A cold load took 27 s and a 29000-context reload 19 s. `ollama ps` reports a size of 381-395 MB.
- Assumptions made (proposed IDs):
  - P0-5-1: Gemma tag `gemma4:e4b` (the owner asked for the 4B class).
  - P0-5-2: The pinned Jev version is not chosen; both 1.13.0 and 1.14.0 answer identically on one test.
- Deviations from spec: none. The spec expected the spend limit and auto top-up to be set; the owner said no spend limit is needed.
- New platform facts (Appendix A): the F60, F70 results above; F71 stays U.
- Blockers: none.
- Proposed Backlog items:
  - Pin `jev-1.14.0` instead of the unpinned alias, which lists a fallback provider.

### P0-6 ClawHub (no brief in the queue; SCOPE item P0-6)

- Branch: `phase-0`
- Status: blocked (ClawHub web sign-in with GitHub is broken; deferred by the owner, graded under Advanced integration)
- Acceptance output: `evidence/checks/s0-6-clawhub.txt` (last line PARTIAL)
- Summary: `node deploy/local/probe-clawhub.ts` runs the ClawHub CLI v0.25.0 through `npx`. `clawhub skill publish <dir> --dry-run` works without a login and reports `would-publish`, version 1.0.0. `clawhub whoami` reports "Not logged in".
- Assumptions made (proposed IDs): none.
- Deviations from spec: none.
- New platform facts (Appendix A): F44 upload gate stays U.
- Blockers: ClawHub login.
- Proposed Backlog items: none.

### P1-1 Shared core and contracts

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/core.txt; evidence/checks/contracts.txt (PASS).
- Summary: typed stream contracts, replay clock, Los Angeles day files, serialized JSONL append/read, IDs, and Node test evidence runner. Checks exercise concurrent writes, corruption, privacy-field rejection, stream prefixes, and triage separation.
- Assumptions: Crockford canonical lowercase Base32 alphabet; absent record/deadline fields are null; notification thresholds are numeric; action lifecycle records reference the original action ID, including p-prefixed actions approved by the gateway. Runtime configuration validation belongs to P1-2.
- Deviations: fixture pairs share one entries.json file; no separate test of enum constants.
- New platform facts: none.
- Blockers: none.
- Proposed Backlog items: none.

### P1-2 Runtime and gateway configuration

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/config.txt PASS.
- Summary: Validated runtime JSON and rendered OpenClaw policy; reject unsafe tool overrides, mismatched approvers, extra recipients, overlapping state/bucket paths, background memory writers, and terminal exposure.
- Assumptions and deviations: Deny presence to satisfy the existing exact plugin-only invariant (Phase 0 F2); keep read and skills_read unavailable and use the existing instruction fallback. gateway.terminal.enabled verified in pinned image docs. No product spec edits.
- New platform facts: see saved acceptance output.
- Blockers: none.
- Proposed Backlog items: none.

### P1-3 Plugin skeleton

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/plugin.txt; evidence/checks/plugin-load.txt PASS.
- Summary: Loaded eleven tool schemas and five commands in the pinned OpenClaw gateway; the stub model received exactly the allowed tool list. Tools and commands explicitly report unavailable and perform no action.
- Assumptions and deviations: Phase 1 stubs are intentionally fail-closed; real tool behavior and approval code remain Phase 3. Current correction command is /jobstatus (L47).
- New platform facts: see saved acceptance output.
- Blockers: none.
- Proposed Backlog items: none.

### P1-7 Telegram sender and file sink

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/telegram.txt; evidence/checks/telegram-sink.txt PASS.
- Summary: Implemented plain-text Bot API sender with bounded timeout and sanitized errors; file sink preserves replay timestamps and serializes appends. Local HTTP checks cover rate limits, API errors, timeouts and write failures.
- Assumptions and deviations: Caller owns persisted idempotency; Bot API has no idempotency key. Messages above 4096 UTF-16 units are rejected for caller formatting. No real Telegram calls.
- New platform facts: see saved acceptance output.
- Blockers: none.
- Proposed Backlog items: none.

### P1-4 Pinned image and boot lifecycle

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/boot.txt; evidence/checks/forwarder.txt; evidence/checks/boot-local.txt PASS.
- Summary: Built pinned OpenClaw plus Tailscale image; fresh local boot reaches healthy state under 1 CPU/2 GiB with capabilities dropped. Readiness gate proxies HTTP/WebSocket only after checks; liveness probes the gateway. Local SOCKS handshake, reset, timeout and shutdown checks pass.
- Assumptions and deviations: Boot uses gateway RPC sessions.create without a model turn before tools.effective. Heartbeat cadence is 0m; disabled monitor rows may remain but no active heartbeat or dreaming jobs exist. Poll/briefing/recap registration remains P4-5. Google adapter and CLI packaging remain P2-6; cloud secret delivery and keyring hydration are attended. Fresh-state restart acceptance is blocked under P1-6.
- New platform facts: see saved acceptance output.
- Blockers: none.
- Proposed Backlog items: none.

### P1-5 Startup self-check and isolation evidence

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/isolation.txt PASS; evidence/isolation/startup-report-local.json passed=true.
- Summary: The production image reports UID/GID 1000, all Linux capability sets zero, 1 CPU, 2 GiB and exactly eleven allowed tools. Negative checks reject missing, extra, duplicated and forbidden tools, unsafe model jobs, and failed OAuth inference results.
- Assumptions and deviations: Local report uses synthetic stub only; no real OAuth inference or cloud isolation is claimed. Tool inventory requires a pre-existing session; boot creates the main session by RPC without starting a model turn. models.probe is the gateway-safe OAuth verification route; standalone CLI probe requires exclusive state.
- New platform facts: see saved acceptance output.
- Blockers: none.
- Proposed Backlog items: none.

### P1-6 SQLite recovery and shutdown integration

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/boot.txt; evidence/checks/persistence.txt; evidence/persistence/snapshot-restore-local.txt (PASS).
- Summary: boot waits for OpenClaw startup inspection and readiness before creating or checking sessions. A fresh state volume restores the actual gateway chat history and retains the bucket workspace preference. Both boots produce graceful-shutdown snapshots and log receipts.
- Assumptions and deviations: component tests use synthetic credentials and a recording stub. The production image runs under 1 CPU, 2 GiB, UID 1000 and zero capabilities. Credential filtering retains only the specified OpenAI OAuth exception.
- New platform facts: pinned /app/docs/gateway/health.md defines /healthz as HTTP liveness and /startupz as settled agent inspection. /readyz also checks admission and configured channels.
- Blockers: none.
- Proposed Backlog items: none.

### P1-8 Cloud deployment and probes

- Branch: phase/1
- Status: in progress
- Acceptance output: evidence/checks/cloud.txt PASS; cloud gate files absent (attended).
- Summary: Prepared a print-only argv deployment planner for the existing project, region, runtime identity, image registry and bucket. Explicitly invoked probes cover cross-process append visibility, Gemma inference identity, gateway health/WebSocket transport, and shutdown receipts with checksums. Planner and probes were dry-run with local fixtures.
- Assumptions and deviations: The owner authorizes cloud deployment. Runtime secrets, resource-scoped IAM, OpenAI browser OAuth, laptop Tailscale login, tagged node key, ACL and Serve are configured. Initial cloud startup fails. A fresh Instance now resolves the tested repaired image; startup-stage diagnostics are available. Google adapter packaging remains P2-6.
- New platform facts: see saved acceptance output.
- Remaining checks: healthy deployed startup, actual cloud OAuth inference, cloud isolation, Gemma over Tailscale, gateway access and cloud stop/start persistence. Local passes do not substitute for these.
- Proposed Backlog items: none.

## Phase 1 review

- Branch: phase/1. This work does not modify main; no merge or push.
- Done: P1-1, P1-2, P1-3, P1-4, P1-5, P1-6, P1-7.
- Recovery: fresh-state restore and graceful termination pass against the production image.
- In progress: P1-8, authorized cloud deployment and verification.
- Gate: evidence/checks/phase1-gate.txt reports LOCAL_GATE=PASS and PHASE_GATE=ATTENDED. Cloud isolation and first Gemma inference evidence remain absent; bucket configuration is saved.
- Component checks: node tests/check.ts core; contracts; config; plugin; boot; forwarder; isolation; persistence; telegram; cloud. Each suite has saved PASS output. Cloud behavior requires separate deployed checks.
- Image build: docker build -f deploy/Dockerfile -t a3-phase1:local . (passed). Dockerfile.dockerignore excludes .env files, simulator, fixtures, tests and repository history.
- Product plugin load: node deploy/local/phase1.ts plugin (passed with recording stub).
- Full local lifecycle: node deploy/local/phase1.ts system (PASS; fresh state volume, actual SQLite session history, workspace preference and SIGTERM flush).
- Evidence gate: node deploy/local/phase1.ts gate (exit 2; cloud checks pending).
- Cloud plan dry-run: node deploy/cloud.ts plan --project csci-599-hw3 --region us-west1 --bucket csci-599-hw3-agent-state --image us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant:phase1 --instance job-assistant. Prints argv only; no execution mode.
- Probe dry-run: node deploy/cloud-probes.ts plan. Actual probes require run --execute and an explicit named probe. Health/WebSocket transport does not establish browser authentication or pairing.
- Owner session H2: Tailscale login, ephemeral tagged key, ACL and Serve; Secret Manager credentials and runtime configuration; initial OpenAI OAuth seed; deployed mount, liveness, stdout logging and gateway pairing. Google adapter/CLI packaging is P2-6 and remains necessary before hosted mail access.
- Remaining: P1-8 deployed acceptance checks; sign-ins are complete.
- Current correction command: /jobstatus (L47).
- Attribution: deploy/persistence.ts identifies the upstream credential-table filtering source. PROCESS_LOG.md remains the owner's template.

- Concurrent repository change: main advanced independently to ab600db with the account-2 correction. phase/1 starts at 753976b and does not include that separate documentation commit. No merge or cherry-pick was performed.

- Owner authorization: Phase 1 gcloud setup/deployment and continued debugging are authorized. Open the Tailscale and OpenAI sign-in links after independent preparation.

### P1-8 Live deployment progress

- Owner authorizes Phase 1 gcloud setup and deployment. Every write names project csci-599-hw3; default project remains unset. Project-scoped audit records are in evidence/checks/cloud-scope.json.
- Tested image uploaded to the HW3 Artifact Registry. Runtime secrets and resource-scoped accessor bindings are created. The Tailscale admin API credential remains laptop-only; the cloud receives a separate tagged ephemeral auth key.
- OpenAI uses the owner's USC identity. Tailscale uses the owner's Gmail identity. Identifiers and current network status live only in the ignored accounts registry.
- Tailnet begins with one verified laptop. The project policy allows only the cloud tag to its Ollama TCP port; policy validation includes denied owner-identity and SSH checks. Serve forwards tailnet traffic to loopback Ollama.
- Instance API rejects livenessProbe. A36 uses a process watchdog and F74 records the observed limitation. Startup probing remains managed by the Instance.
- instanceManifest builds v1 Instance JSON with secret references, bucket mount, startup probe, 1 CPU and 2 GiB. It contains no credential values. A requested 60-second termination grace is absent from API readback; the manifest omits that ineffective setting and F68 remains unverified.
- Deployment request for job-assistant is accepted; image import and deployed checks are in progress.
- Initial cloud boots fail approximately 120 seconds into the full Doctor repair command used for credential migration. Local reproduction shows that command also repairs configuration and runs unrelated checks. Startup now uses the public provider-auth SDK to write and verify the OpenAI OAuth seed in canonical SQLite, without a JSON sidecar or configuration repair. The production-image synthetic check passes under 1 CPU/2 GiB and leaves configuration unchanged.
- Startup lifecycle events identify each stage. Failure events include only stage, numeric exit code, termination signal and timeout status; credentials and child output are suppressed. Restart policy is temporarily Never during cloud diagnostics.
- Consolidated cloud facts, hypotheses, assignment setup guidance, image-digest mismatch and controlled recovery are in evidence/checks/cloud-diagnosis.md. The owner authorizes removing the failed HW3 Instance and recreating it from the tested image. Existing secrets, identities, registry and bucket are preserved.
- Fresh-instance readback resolves the repaired linux/amd64 digest. Startup emits configuration and oauth_seed stages; cloud checks remain pending.
- Fresh boot passes OAuth seeding, Tailscale authentication and native config validation. Cloud Logging identifies the four-minute startup probe deadline terminating a still-initializing gateway. The Instance API validates a ten-minute startup window; instanceManifest uses it. Public traffic remains gated on every startup check.
- Reflection note requested by the owner: the completion commit records how rwade redirected the work—pause repeated attempts, consolidate facts and hypotheses, reread the assignment's deployment reference, and authorize a fresh Instance. This exposed the old-image mismatch and the actual startup-probe deadline.
- Boot 03aead9a-0c91-452f-a39b-b3c723c468a2 reaches gateway readiness, then its separate `automations list` CLI process exceeds 60 seconds. The supervisor now authenticates one loopback protocol-4 WebSocket and performs the same checks and maintenance registration through gateway RPC. The gateway readiness timeout and managed probe share STARTUP_TIMEOUT_MS.
- Native supervisor authentication is checked against pinned OpenClaw: correct-password read-only RPC succeeds; an incorrect password receives an authentication rejection. The production image passes startup, maintenance jobs, graceful shutdown and fresh-state chat/workspace recovery with this transport. Evidence: gateway-auth-local.txt, gateway-rpc-local.json and snapshot-restore-local.txt.
- An ephemeral tagged local Docker diagnostic reaches laptop Ollama through the real Tailscale SOCKS and Serve path. This verifies ACL, Serve and forwarder locally; it does not claim cloud inference. See evidence/checks/tailscale-local.txt.
- Boot 64615852-dbdf-4bfe-bb10-aefc5a26e9ee exceeds the remaining 60-second `config validate` CLI timeout. The supervisor retains its static validator and relies on gateway startup for native configuration validation; it launches no separate OpenClaw inspection CLI processes.
- Boot 770ce365-be9e-4359-a5ed-f28dfa30ad8d passes gateway readiness and background-job inspection, but cold sessions.create exceeds the 60-second RPC wait. The bounded RPC wait is 120 seconds within the ten-minute overall startup budget. Lifecycle diagnostics record CPU/memory cgroup values and the actual local-state filesystem before and after gateway startup. Owner alerts identify the failed stage and timeout class.
- Boot 9742533d-588a-4026-bd86-dc595158f81a creates the session in approximately 98 seconds, then rejects a tool-inventory mismatch. The lifecycle log records actual tool IDs and availability statuses before the strict check. A temporary two-CPU diagnostic deployment shortens initialization; the intended deployment remains one CPU and must be retested before completion.
- The two-CPU run reaches gateway readiness faster but stops during background-job inspection. Diagnostics now preserve known-safe internal error messages and selected job/tool/OAuth result metadata; arbitrary child-process errors remain suppressed because Tailscale command arguments contain a credential.
- The two-CPU diagnostic identifies RPC UNAVAILABLE during initial admission. Only the initial authentication and read-only cron.list may retry an UNAVAILABLE response within the overall startup deadline, and never when retryable=false. Permission failures, policy checks and mutations are not retried. Structured RPC diagnostics preserve machine codes, not arbitrary server error text.
- Boot 04b6245e-2a11-4dec-817b-6f00fb1a7107 passes read-only admission and session creation. Its effective inventory contains zero available tools and no job-assistant tool entries. Pinned runtime documentation supports explicitly selecting OpenClaw for the OpenAI OAuth route; local verification now exercises this real provider/model context without credentials or inference.
- Local reproduction isolates dynamic OpenAI model discovery: both the explicit runtime alone and provider activation hints retain the empty inventory. Explicit GPT-5.6 Sol metadata with the pinned ChatGPT OAuth transport restores all eleven tools. The final plugin acceptance passes with no activation hint, real credentials or inference. Evidence: openai-tool-inventory-local.json. A fresh cloud Instance resolves the repaired image c93f8edd6f8c645cafc7a6170e91d88457c1661af3576fb74a4c26a2bb3fa24a; deployed checks are in progress.
- Boot 663c809d-130f-4118-93e4-5e551949b407 passes the exact deployed tool inventory and real OpenAI OAuth inference. Its first maintenance registration receives SqliteWorkerAdmissionTimeoutError after host admission; the server states rollback. Pinned source confirms declaration-keyed additions converge inside one transaction. Startup now retries only this recognized rollback error with the same key, bounded by its deadline and cancellation. Generic UNAVAILABLE, permission failures and retryable=false are not retried. Focused acceptance passes.
- Boot b442e481-6267-4a74-a58a-e6df44bd460d reaches healthy startup, then passes real Gemma inference through Tailscale and cross-process bucket append checks. An explicit Cloud Run stop completes the snapshot and log flush in 7.511 seconds; downloaded artifacts pass all checksums. The public browser rejects unsanitized proxy attribution. The gate now rebuilds forwarded headers from its socket peer and fixed origin, removes incoming identity claims, and the gateway trusts only IPv4 loopback. Google Frontend returns 404 for public /healthz; public checks use /startupz and /readyz. One-CPU restore and browser authentication remain to verify.
- The final image passes the full local lifecycle at one CPU. Cloud boot 81a86a36-0558-42f0-b89f-db6c59887e20 restores the verified snapshot, but its one-CPU admission encounters an internal worker timeout and reaches session creation only after about eight minutes. The deployment retains two CPUs for headroom; this is a measured deployment adjustment within P1-8. Browser authentication and restored-session identity remain to verify.
