# Phase 0 findings and lessons

Read this before changing the plan or writing code against OpenClaw, Telegram, `gog`, or the model APIs. It records what the Phase 0 spikes ran, which spec claims held, which changed, and the mistakes made along the way.

Current deployment state and operating commands are maintained in [DEPLOYMENT.md](DEPLOYMENT.md). The results below are scoped to Phase 0.

- Exact values live in the evidence files named below. This file points to them and does not restate every line.
- The spec's platform-fact table (`docs/PRODUCT_SPEC.md` Appendix A) is the authority for V, P, U status. It has not been updated from these results. Updating it goes through the `scope-change` skill, only when the owner asks.
- Status as of 2026-11-01. Image `ghcr.io/openclaw/openclaw:2026.10.9` (digest in `evidence/checks/s0-1-tool-policy.txt`), `gog` v0.47.1, ClawHub CLI 0.25.0, Ollama 0.40.13.

## What ran

| Spike | Command | Evidence | Result |
| --- | --- | --- | --- |
| P0-1 tool policy | `node deploy/local/probe.ts tool-policy` | `evidence/checks/s0-1-tool-policy.txt` | PASS |
| P0-2 prompt and command context | `node deploy/local/probe.ts prompt-command` | `evidence/checks/s0-2-prompt-command.txt` | PASS |
| P0-3 Telegram | `node deploy/local/probe.ts telegram` (needs the owner to send messages when it prints `ACTION:`) | `evidence/checks/s0-3-telegram.txt` | PASS; second-account half deferred |
| P0-4 Google | `node deploy/local/probe-google.ts` | `evidence/checks/s0-4-google.txt` | PASS; second-mailbox half deferred |
| P0-5 models | `node deploy/local/probe-models.ts` | `evidence/routing/s0-5-models.txt` | PASS |
| P0-6 ClawHub | `node deploy/local/probe-clawhub.ts` | `evidence/checks/s0-6-clawhub.txt` | PARTIAL: login blocked |

PASS means every probe ran and wrote its lines. It does not mean every fact came out TRUE. Read the lines.

## Spec claims: what held and what changed

Spec IDs are rows in `docs/PRODUCT_SPEC.md` Appendix A. "Held" means the probe agreed with the spec.

| ID | Spec said | Observed | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| F2 | `minimal` profile plus `alsoAllow`, `deny`, `toolSearch: false` yields plugin tools only | The model also gets the core tool `presence` | Changed. Add `presence` to `deny` or expect it | s0-1 |
| F3 | `deny` wins over `allow`; `allow` and `alsoAllow` cannot coexist | Both confirmed. `config validate` fails with "cannot set both allow and alsoAllow in the same scope" | Held | s0-1 |
| F7 | Workspace skill name or body reaches the system prompt | Absent with `read` denied. With `read` or only `skills_read` allowed, name and description appear and the body does not | Changed. The skill path needs `skills_read` | s0-2 |
| F21 | Sender ID is available to `registerCommand` handlers; `senderIsOwner` in the context | `senderId` and `isAuthorizedSender` are present, for both the internal sender and Telegram. `senderIsOwner` is not a field | Partly changed | s0-2, s0-3 |
| F22 | `dmPolicy: allowlist` with `allowFrom` numeric IDs | A sender outside `allowFrom` produced 0 model requests; an allowed sender reached the model | Held | s0-3 |
| F36 | `gog` file keyring with `GOG_KEYRING_BACKEND=file`, `GOG_KEYRING_PASSWORD`, `--no-input` | Credentials set and list worked non-interactively. A browser login under the file backend was not repeated | Held for credentials | s0-4 |
| F37 | Calendar scope is `calendar`; a narrower option is unknown | `gog auth services` lists only `calendar` for the calendar service | Held; narrower scope not offered by `gog` | s0-4 |
| F39 | Gmail import accepts `gmail.insert` | Import worked with only `gmail.insert` and `gmail.readonly` | Held | s0-4 |
| F40 | Import honors `threadId`, `labelIds`, arbitrary dates | Dates, labels, and header-based threading (`In-Reply-To`, `References`, `Re:` subject) work. Re-importing a Message-ID returns the same message. `gog` has no `threadId` flag | Mostly held; the REST `threadId` is untested | s0-4 |
| F43 | Local install and `plugins.load.paths` | `plugins.load.paths` loads a `.ts` entry. `plugins install <dir> --force` fails for a TypeScript entry because it needs compiled JavaScript beside it | Partly changed | s0-1 |
| F47 | USER.md, SOUL.md, IDENTITY.md reach the prompt; edits appear next session | Both true | Held | s0-2 |
| F49 | Built-in web tools absent under `minimal` | True, with or without `group:web` in `deny` | Held | s0-1 |
| F51 | Tool Search on when unset; `toolSearch: false` restores direct schemas | With it unset the model gets `tool_search`, `tool_describe`, `tool_call` and no plugin tool | Held | s0-1 |
| F60 | Tavily search request and response | HTTP 200; fields match; basic depth costs 1 credit | Held | s0-5 |
| F66 | A custom tool named like a core tool is skipped and reported | The core tool stays the owner of the name. The "reported" part was not checked | Partly held | s0-1 |
| F70 | Jev request and response format | Found: `POST https://ai-gateway.vercel.sh/v1/evaluate`. Chat completions returns HTTP 400 | Resolved | s0-5 |
| F71 | Gateway billing after credits run out | `GET /v1/credits` exists. Card billing and the exhausted-credit error were not tested | Still unknown | s0-5 |
| F72 | Workspace path outside the state directory | `agents.defaults.workspace` works. OpenClaw writes `AGENTS.md` there; the default `<state>/workspace` is not created | Held | s0-2 |
| F73 | Non-owners can reach native commands | With `commands.ownerAllowFrom` set to another ID, an allowed sender ran the plugin command `/probe`. The built-in diagnostic commands got no reply at all (owner report; gateway log shows "no queued reply payloads") | Changed. Silent drop, not a refusal message | s0-3 |
| A24 | Startup self-check of the effective tool list | `openclaw gateway call tools.effective --params '{"sessionKey":"agent:main:main"}' --json` matched the model request. Docs call it a preview | Mechanism found | s0-1 |

## Other facts found

- **OpenClaw image**
  - Node v24.22.1, user `node`, docs at `/app/docs`.
  - The image entrypoint is not `openclaw`; use `--entrypoint openclaw`.
  - The TypeBox package is `typebox` (1.3.34 in the fixture), not `@sinclair/typebox`. A plugin needs its own `node_modules`.
  - `plugins.load.paths` blocks a world-writable plugin directory.
  - Plugin and state live in a Docker named volume, not a Windows bind mount.
  - `plugins.allow: [probe-plugin]` still let the configured Telegram channel start (3 plugins loaded).
  - 13 bundled skills are model-visible by default (names in the s0-2 evidence).
- **Telegram**
  - A direct message maps to session `agent:main:main`.
  - A command's reply goes straight to Telegram and is not in the session transcript or the gateway log.
  - Bot API `sendMessage` works while the gateway long-polls.
  - IPv6 to `api.telegram.org` hangs on the owner's network; use IPv4.
- **`gog`**
  - `gmail import` returns only `messageId`; its other output fields are empty. Read results back with `gmail get`.
  - Imported mail cannot be trashed with the insert-only login.
  - The pipeline login also holds full calendar write access.
- **NIM**
  - `nvidia/nemotron-3.5-lightning-30b-a3b` reasons by default; `chat_template_kwargs: {enable_thinking: false}` turns it off. A `/no_think` system message does not.
  - The catalog lists models that return 404. The backup that answered is `nvidia/nemotron-3.5-super-vl-120b-a12b`.
  - The hw2 project documents 40 requests per minute on NIM. That limit was not tested.
- **Jev**
  - It answers typed questions (choice, score, boolean) and cannot take chat messages.
  - About $0.000015 per 354-token call.
  - The unpinned alias lists a fallback provider; pinned versions list none.
- **Gemma**
  - `gemma4:e4b` (7.5B, Q4_K_M, 6.6 GB) runs 100% on the RTX 3070 Laptop (8 GB) at 16K and 29K context.
  - `think: false` and a JSON schema in `format` work.
  - A cold load takes 20 to 30 s.
- **ClawHub:** `clawhub skill publish <dir> --dry-run` works without a login. The web sign-in with GitHub was broken on 2026-11-01.

## Not verified

- Anything on Google Cloud Run: deployment, disk behavior, Tailscale, state restore.
- Tailscale, and Ollama reached over it.
- OpenAI OAuth and a real model driving tool calls.
- Jev accuracy against NIM.
- A real second Telegram account, and a real second Gmail account (both graded; deferred).
- The ClawHub login and the upload gate (F44).
- `requireAuth` on `registerCommand`, and the REST Gmail `threadId` parameter.
- `plugins install` with a plugin that ships compiled JavaScript.
- Whether `plugins.allow` affects real provider plugins (the probes used a stub model).

## Mistakes to avoid

Each of these cost time in Phase 0.

1. **Do not call `spawnSync` while an in-process server must answer.**
   - The stub model ran in the probe's own Node process.
   - A synchronous `docker exec` blocked the event loop, so every agent call timed out.
   - Use an async call whenever the thing being called needs the same process to reply.
2. **Do not bind-mount Windows folders into the OpenClaw container.**
   - The state directory comes out root-owned and the plugin is blocked as world-writable.
   - Copy files into a named volume with a root helper container and `chmod go-w`.
3. **Check that a "wait for the user" condition can actually be met before asking a human to type.**
   - The Telegram probe looked in the wrong session, assumed command replies were in the transcript, and waited for a log line that never appears.
   - Run a dry pass with no human input first.
4. **A pass condition must not count an error as success.**
   - An early F3 line reported TRUE because the command had failed (wrong container entrypoint).
   - Test the failure text, not just a nonzero exit code.
5. **Do not trust a model catalog as a list of working models.** Listed NIM models returned 404.
6. **Windows and Git Bash:** use `MSYS_NO_PATHCONV=1` and `pwd -W` for Docker volume paths; pass a glob to `node --test`, not a directory (Node 22); read JSON with `encoding="utf-8"`.
7. **An npm project config in a parent folder can break `npx`.** A temp directory under the user profile hit "config prefix cannot be changed from project config". Run it from a folder inside the repo.
8. **Quoting in shell heredocs:** a long Python heredoc that contains quotes and `sed` lines failed to parse. Write the script to a file and run that.
9. **Secrets:** keep keys in `deploy/.env` (ignored). Evidence files hold booleans and field names, never IDs or tokens. The owner said secrets pasted in chat are fine; do not warn about it again.
10. **Do not claim past the evidence.** Several results above are marked untested or deferred on purpose.

## Deferred, and graded

These stay open because the rubric needs them: a second Telegram account for the reader-versus-approver test; a second mailbox (any provider) to receive an approved send; the ClawHub login for the Advanced integration line. Account status is tracked in the owner's local `docs/ACCOUNTS.md` (git-ignored, not in worktrees).
