# Deployed instance

This document holds the current deployment and the procedures to operate it. [PRODUCT_SPEC.md](PRODUCT_SPEC.md) owns the product design.

## Current deployment

- **Verified 2026-11-17T06:10:52Z:** main commit `1c5831c` runs at image digest `sha256:ce9cf53a4667b7904439c7ecd37caadc67526f4b44c3388a5cb9f21e3eace30f`, generation 172, boot `815b8e9d-8bea-4cbd-a484-d8dee9ef241d`, 2 vCPU / 4 GiB. Later commits change documentation and evidence only; the image source is unchanged. Change: pipeline Telegram messages are mirrored to the web-chat **Alerts** session (L78). Rollout took 715 s. Snapshot/restore, all deployed source hashes, the renewed Google grant, a fresh production poll, preflight and restored state pass ([deployment verification](../evidence/checks/alerts-deploy-verification.json), [snapshot/restore](../evidence/checks/alerts-deploy-persistence.json)). Live check: a meeting added to the test calendar produced "New meeting on your calendar" 135 s later and "Meeting in 23 minutes" 735 s later, each on Telegram and as a note in the shared Alerts session ([live check](../evidence/checks/alerts-webchat-live.json)). This is the final planned restart before grading.
- **Verified 2026-11-17T03:58Z:** memory raised from 2 GiB to 4 GiB (commit `caf8b17`; configuration only, same image and source `317f663`), generation 171, boot `02c3fad4-18c8-4da5-a812-9968f86e3f2d`. Reason: at 2 GiB the gateway held 1.44 GB and the container about 1.8 GB after 9.7 h; 9 minutes after the 4 GiB boot the gateway held 1.62 GB; the instructor stated on Piazza that restarts during grading are penalized, so the instance has headroom to run without restarts. The same restart loaded the pipeline Google sign-in renewed at 2026-11-17T03:40:26Z. Rollout took 461 s. Snapshot/restore, source hashes (line endings normalized), the renewed grant, a fresh production poll, preflight and restored state pass; the container reports a 4294967296-byte limit. [Memory readings](../evidence/checks/memory-4gi-gateway-rss.txt).
- **Verified 2026-11-16T18:04:07Z:** main commit `317f663` runs at image digest `sha256:94739e68e3575c9cc2d5e1ed705b892b14d4090177e8bf99bd2150cb37a4663f`, generation 170, boot `ff86715c-a034-4c58-b15f-6e53c8404f6c`. Rollout took 597 s. Snapshot/restore, all deployed source hashes, the mounted Google grant, a fresh production poll and restored state (tools, jobs, memory, Telegram, configuration) pass. Preflight passes; its boot-event check passes on rerun after a local `gcloud` command timeout.
- Deployed changes since the 48-hour run: interview-prep query relaxation (L76), payload-scan `scan` stream, local-summary canary separation, named `reject:<reason>` routing signals, 15-minute recovery limit (L77).
- Restart timing: request-to-ready measured 7.9 to 12.3 minutes across the 48-hour run's restarts. Cold scheduling takes about 3 minutes, OpenClaw `gateway_startup` 1.9 to 3.8 minutes on this allocation, and the startup OAuth inference probe 1 to 1.8 minutes.
- Grading hold: the laptop run-control tasks are disabled and the instance runs without scheduled restarts. Do not redeploy or restart until regrades close. Both Google sign-ins were renewed 2026-11-17 (03:40Z and 03:41Z) and lapse 7 days later; a pipeline renewal takes effect only after a restart.

## 48-hour run

- Window 2026-11-14T04:25:43.943Z to 2026-11-16T04:25:43.943Z, closed at its scheduled cutoff. Results are in the [run report](../reports/phase6-run-v2.md); bounds, image and checks are in the bounded [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/verification.json). The [privacy review](../evidence/48h-run/v2/closeout-privacy-review.json) found zero retained-agent canary hits; historical outgoing-payload coverage remains unverified.
- **Mid-run deployment for grader checks, verified 2026-11-14T07:03:15.154Z:** the owner-authorized image update for grader checks released during the run (primary-calendar alerts, Gmail Drafts) was requested at 06:50:47.885Z and ready at 06:59:08.802Z, source `98e2fdd`, generation 124, restored boot `6b3f317d-0574-4dc9-ab2e-ee432b3e1c86`. All 91 application source hashes, the renewed Google grant, the imported keyring grant, production polling, preflight and restored state pass (`deployments.jsonl` in the [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/)). At 07:20:35.590Z natural polls delivered both meeting alerts once each, Gmail drafts saved inside the source thread and the unlisted-recipient guard refused; test drafts and the meeting were removed and Sent was unchanged (`grader-redeployment-verification.json` in the [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/)). The run clock and simulator state were unchanged.
- The cloud loads the owner's 2026-11-14T06:16:30Z Google consent with `gmail.compose`, stored as secret version 4. Pipeline renewal uses the compose scope in `renew-google.ts`. Sending still requires approval; draft copies use `--gmail-no-send`.
- Run controls: `A3-v2-live` ran every five minutes with `IgnoreNew`, `A3-v2-restart` ran the report-safe three-hour restart schedule, and `A3-v2-supervise` observed every two minutes and at logon. After the window closed, run controls skip further restarts and deliveries without affecting grader access. Inspect task definitions with `powershell -NoProfile -File deploy/local/attempt-unattended.ps1` (readback only).
- The supervisor preserves dead simulator lock files before reclaiming them and checks process identity before stopping a stale worker. Consent and application approvals are never automated.
- Local monitor, post-restore journal and export reads reacquire the gcloud access token once after HTTP 401 and retry once; a 403 or repeated 401 fails. No token is logged.
- In-window health reporting follows PRODUCT_SPEC L74: routing-confirmed prep-output rejections appear as feature degradation with a separate `pipeline_status`. The L76 prep query changes are deployed in `317f663`; post-run results are in the [repair report](../reports/phase6-run-v2-prep-repair.md).
- Sanitized observations, incidents, per-attempt recovery receipts and the export are under `evidence/48h-run/v2/`.

## Current resources

| Resource | Deployed value |
| --- | --- |
| Google Cloud project | `csci-599-hw3` |
| Region | `us-west1` |
| Resource type and name | Cloud Run **Instance**, `job-assistant` |
| Container | `assistant` |
| Public gateway | https://job-assistant-533271794884.us-west1.run.app |
| Allocation | 2 configured vCPUs, 4 GiB RAM (2 GiB through 2026-11-17) |
| Restart policy | `OnFailure` |
| Runtime identity | `agent-runtime@csci-599-hw3.iam.gserviceaccount.com` |
| Process user | `node`, UID/GID 1000; effective Linux capabilities zero |
| State bucket | `gs://csci-599-hw3-agent-state` |
| Image repository | `us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant` |
| OpenClaw base | `2026.10.9`, pinned by digest in [Dockerfile](../deploy/Dockerfile) |
| Tailscale | `v1.102.4`, userspace networking |
| Implementation checkout | `main`; application image built from `1c5831c` |
| Current boot verification | [Current deployment](#current-deployment) and its linked receipts |

Running application image:

```text
us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant@sha256:ce9cf53a4667b7904439c7ecd37caadc67526f4b44c3388a5cb9f21e3eace30f
```

The image digest identifies deployed code. A local Git commit, image tag or successful update request does not identify the running container. Documentation-only commits do not require a new image. Source readback compares exact deployed bytes with the saved build context, then compares that context with the commit allowing only CRLF-to-LF conversion. Windows build files use CRLF; a raw Git-blob hash alone gives a false mismatch. The readback receipt retains both hashes.

The instance runs continuously, including idle time. Google describes its CPU allocation as shared capacity with bursting; configured CPU count does not measure continuously available dedicated cores. See [CPU allocation](https://docs.cloud.google.com/run/docs/configuring/instances/cpu) and the **Instances** section of [pricing](https://cloud.google.com/run/pricing).

## Runtime verification

- The Phase 5 category/time validation and compact NIM-output repairs are deployed. Image-only updates preserve allocation, identity, bucket, mounts, environment/secret references, SSH and ingress settings. Jev is disabled.
- Runtime code validates the durable GCS FUSE mount, repairs confirmed Tailscale/forwarder transport failures and sets native Gemma context/thinking explicitly. The controlled Gemma recovery check verifies transport repair and queued local processing.
- Deployment uses the procedure below. PRODUCT_SPEC sections 12.2-12.4 define run admission and recovery acceptance. Snapshot restore clears device pairing; approve required external devices after a restore.

## Gemma operating requirements

- Keep the laptop powered, awake and connected. Plugged-in idle sleep is disabled; battery idle sleep remains ten minutes and lid behavior is unchanged. A powered-off or disconnected laptop cannot serve Gemma.
- The deployed supervisor checks the cloud connection and restarts its network components after confirmed transport failures.
- Tailscale can take several seconds to reconnect. Recovery waits for readiness with at most twelve checks, then requires a completed answer from `gemma4:e4b` over a fresh connection. Shutdown cancels the wait. Repeated repair is limited by the existing three-hour cooldown.
- Private work stays queued locally during an outage. A real private email completes after the controlled repair with no NIM/Jev route.

## Available interfaces

| Interface | How to use it |
| --- | --- |
| Telegram | Message the configured bot from an allowed owner account. Bot identity and sender IDs are in the ignored account registry. |
| Browser | Open the gateway URL, enter the gateway password, and approve this browser from the host. |
| Host shell | Run `python deploy/local/gateway-host.py` from this checkout. |
| External administrative CLI | Use a signed device identity and obtain host approval for the requested operator scopes. |
| Read-only public checks | GET `/startupz` and `/readyz`; the transport probe below also checks WebSocket upgrade. |

The agent catalog includes the configured Gemma fallback; an omitted fallback fails configuration validation. Project `/jobapprove` and `/jobreject` avoid OpenClaw's native approval handler.

The eleven project tools and `/jobapprove`, `/jobreject`, `/pending`, `/jobstatus`, `/forget` commands are implemented. Drafts and calendar proposals remain pending until an authenticated approver command. Google reads use William's existing pipeline grant; the read adapter remains read-only. Five skills and the synthetic persona are installed, and existing placeholder workspace files upgrade while retaining Learned entries and owner edits.

The earlier Phase 4 deployment check processed six main labeled test emails and one additional allowlisted follow-up receipt through the production job factory and persistent state. Source times matched exactly; the calendar invitation linked automatically and produced a Telegram reminder with cached prep. Follow-up stayed a pending draft. Actual morning/evening reports reached Telegram; repeats and a real scheduler poll produced no duplicate alerts, prep or search requests. Registered job/email/calendar/weather tools and wrong-channel approval refusal passed. The test-only no-attendee calendar event was removed; labeled test messages remain under the owner's instruction.

Five automatic command jobs are active: poll every ten minutes, briefing, recap, hourly snapshot and hourly logexport. Briefing attempts are 07:30, 07:45 and 08:15 Los Angeles time; recap attempts are 18:30, 18:45 and 19:15. A successful daily marker suppresses repeats. Scheduler candidate ticks outside those report slots exit without generating a report. Drafts and calendar proposals still require approval.

Owner-approved Google writes pass in the live walkthrough ([approved writes](../evidence/checks/phase6-human-approved-writes.json)). Jev is disabled.

## Credentials and local dependencies

- `docs/ACCOUNTS.md` in the main checkout owns account identities, bot details and private credential locations. It is gitignored and absent from worktrees. Use `git worktree list` to locate the main checkout; do not copy the registry into committed docs.
- The runtime service account reads named Secret Manager secrets through environment references and mounted files. [cloud.ts](../deploy/cloud.ts) defines those bindings; cloud-secret-delivery.json records verification.
- The cloud OpenAI OAuth grant uses the USC identity in the account registry. Laptop and cloud use separate grants. A refresh-token grant runs in one runtime at a time.
- On initial boot, [auth.ts](../deploy/auth.ts) writes the OpenAI profile through OpenClaw's public provider-auth SDK into canonical local SQLite. Restored boots use the profile retained in the snapshot.
- The image includes checksum-pinned `gog` v0.47.1 and the Phase 2 pipeline/router modules. `a3-google-pipeline` mounts at `/run/secrets/google/pipeline.json` through `GOOGLE_PIPELINE_FILE`. It holds only the existing pipeline OAuth client/token and test account/calendar configuration; no simulator grant is deployed. The runtime identity has accessor permission on that named secret.
- [google.ts](../deploy/google.ts) imports that grant into the local encrypted file keyring at boot and removes its temporary plaintext import files. `GOG_KEYRING_PASSWORD` remains a separate secret environment reference. Test account/calendar values are supplied to the gateway process in memory. Google credentials stay outside the bucket and snapshots.
- `a3-canaries` mounts its 48 synthetic privacy markers at `/run/secrets/canaries/list.json`. The runtime configuration points to that file; scheduled live jobs fail closed if the file is missing. It includes the corpus and authorized live-test markers.
- The cloud receives a tagged Tailscale auth key. The Tailscale administration API token stays on the laptop.
- Laptop Tailscale and Ollama remain running and the laptop remains awake for Gemma access. Use the tailnet target in the account registry and runtime configuration; changing physical Wi-Fi does not require changing that target.

## Model and network configuration

| Route | Active configuration |
| --- | --- |
| Primary | `openai/gpt-5.6-sol`, ChatGPT OAuth transport, OpenClaw agent runtime |
| Local fallback | `ollama/gemma4:e4b`, native Ollama API; pipeline requests a 29,000-token context |
| OpenAI endpoint | `https://chatgpt.com/backend-api/codex`, adapter `openai-chatgpt-responses` |
| Gateway-facing Ollama endpoint | `http://127.0.0.1:11435` |

[openclaw.template.json](../deploy/openclaw.template.json) explicitly declares the OpenAI model metadata and `agentRuntime.id: "openclaw"`. Keep that configuration together when changing models; [config.ts](../deploy/config.ts) validates it. The local integration check exercises the actual OpenAI provider context as well as the recording stub.

The local-model connection is:

```text
cloud gateway -> loopback forwarder :11435 -> Tailscale SOCKS :1055
              -> laptop tailnet :11434 -> Tailscale Serve -> loopback Ollama :11434
```

The tailnet policy permits the cloud agent tag to the laptop's Ollama TCP port. Ollama listens on laptop loopback. The configured provider uses the native API, without a `/v1` suffix.

### Primary-model verification and earlier 403 attribution

- Two earlier 403s named `gpt-5.6-luna`, `reasoningEffort=none` and zero tools, which the installed provider manifest derives for implicit utility work; the configured `gpt-5.6-sol` chat model did not fail. L66 disables that route explicitly.
- Fresh cloud chat turns succeed with the configured Sol model at low and default medium reasoning, with no fallback. Preflight checks a completed real Sol request rather than route labels; primary chat and `jobs_stats` succeed with no fallback. The [four-request routing check](../evidence/routing/agent-routing-live.json) verifies local, cloud, private-held and recovered-local behavior.

## Request routing

Every agent chat request is routed by plugin hooks ([plugin/routing.ts](../plugin/routing.ts), policy in [router/agent-route.ts](../router/agent-route.ts)); the rules and the private-task policy are in the [README](../README.md#request-routing). The plugin needs `plugins.entries.job-assistant.hooks.allowConversationAccess` (set in the config template and checked at startup). The hook checks Ollama through the loopback forwarder on every request, so no setting changes when the laptop goes offline.

Internal sessions, such as the startup OpenAI probe, are not routed or logged: they run on the model their auth profile belongs to, and an override to local Gemma fails the boot (`Auth profile ... is not configured for ollama`).

One line per request is written to stdout as `jsonPayload.component="a3-router"`. Read it with [routing-log.ps1](../deploy/local/routing-log.ps1). Startup self-checks also appear in this log, for example a `cloud` line with `simple_task_local_unavailable` while the tunnel is still starting.

Live checks that drive the deployed agent from the laptop (they quit and start the laptop's Ollama; run them outside the 48-hour window):

| Command | Proves | Evidence |
| --- | --- | --- |
| `node deploy/local/live-routing-check.ts` | The four video requests route local, cloud, held, local | [agent-routing-live.json](../evidence/routing/agent-routing-live.json) |
| `node deploy/local/agent-latency-check.ts` | Cold and warm local Gemma tool turns | [agent-latency.json](../evidence/routing/agent-latency.json) |
| `node deploy/local/planned-restart.ts` | One clean restart: snapshot, stop, v2 start, restored healthy boot | [planned-restarts.jsonl](../evidence/48h-run/v2/planned-restarts.jsonl) |

### Native failover check: November 11, 2026 UTC

- The earlier routing hook reapplied the primary choice when OpenClaw entered its configured Gemma fallback. Commit `91ebfc5` preserves that native candidate for cloud-policy requests; private/local/held policy stays enforced. Provider-call outcome now contributes to the routing success flag. The pinned runtime emits candidate-attempt end hooks, so a failed primary and completed backup can produce separate records with the same request ID; native executionTrace identifies the final winner.
- A real primary 429 completes on `ollama/gemma4:e4b`, with `rate_limit` attribution and configuration restored. [Failover receipt](../evidence/routing/failover-record.json). The deployed attacks and the four-request routing regression pass ([attacks](../security/AUDIT.md#prompt-injection-tests), [routing](../evidence/routing/agent-routing-live.json)).
- Preflight and live-routing checks use direct loopback RPC through the host helper and wait for completed replies without loading another full OpenClaw runtime. Run remote checks sequentially. An early fault test on the 2 GiB allocation recorded an out-of-memory termination while a full agent CLI and a poll ran together; the instance now has 4 GiB.

## Gateway and startup

- Public port 8080 is the application gate. OpenClaw listens on loopback port 18789. The gate opens access after startup checks pass.
- Cloud Run terminates HTTPS. The gateway's public origin and Control UI allowed origin are the public URL in the resource table. The browser terminal is disabled.
- The gate removes incoming proxy and Tailscale identity headers and rebuilds forwarded attribution from its socket peer and configured public origin. The gateway trusts only `127.0.0.1` for this proxy hop.
- The managed startup probe and supervisor allow ten minutes. Individual cold gateway RPC waits are bounded at up to 120 seconds within the startup budget. Cold startup takes several minutes.
- The supervisor validates static policy and starts the gateway, which performs native config validation. It uses one authenticated protocol-4 loopback connection to inspect jobs, ensure the main session, inspect effective tools and perform real OpenAI OAuth inference.
- Effective tools must equal the eleven named plugin tools in the template. Minimal profile, explicit tool names and denied runtime/filesystem/web tools remain enforced. Heartbeat, dreaming and background memory writers are disabled. Disabled monitor rows may exist.
- The supervisor converges all five active command jobs. Stable declaration keys prevent duplicates; poll, briefing and recap execute the packaged pipeline CLI without agent-model turns.
- Main-session creation retries recognized session-recovery conflicts and SQLite admission rollback within the startup deadline, as documented below. Initial read-only admission retries eligible transient unavailability within that deadline. Maintenance registration retries the recognized SQLite admission rollback with its declaration key. Other mutation and permission errors fail the check.
- The supervisor writes an isolation report, emits `healthy`, opens the gate and monitors loopback `/healthz` every 30 seconds. Three consecutive failures with a five-second request timeout stop the process nonzero for `OnFailure` recovery.
- Automatic cloud checks then test bucket append visibility and actual Gemma inference. `cloud_probes_complete` records their completion. Public readiness alone does not prove current Gemma availability.

### Restored chat blocks startup: November 11, 2026 UTC

**Symptom:** Telegram reports `failed at session_creation (startup_check_failed)`. Lifecycle logs show `rpc_code=UNAVAILABLE`; the gateway log contains `SessionEntryChangedDuringReadError: Session entry changed during read`, alongside `marked 1 startup-orphaned main session(s) for restart recovery`.

**Cause:** after an interrupted chat, OpenClaw repairs the saved main-session entry during startup. The supervisor simultaneously calls `sessions.create` for `agent:main:main`. The session changes during that read, so OpenClaw rejects the call temporarily. The former supervisor treated this conflict as fatal and shut down. Restoring the same interrupted state on the next boot repeated the collision.

**Fix:** commit `a4fc997`, [gateway.ts](../deploy/gateway.ts) and [boot.ts](../deploy/boot.ts), recognizes the exact error as `SESSION_ENTRY_CHANGED` and retries main-session creation with the same key after five seconds. The existing SQLite admission rollback is also eligible. Retries remain within the original ten-minute startup deadline and honor cancellation. Permission errors, explicitly non-retryable errors and unrecognized errors still fail. Readiness opens only after the remaining checks pass. Saved sessions and databases are retained.

**Live proof:** repaired boot `1d917037-0c10-41a4-a044-30974327f9d9` encounters the conflict at 00:43:16Z, logs `session_admission_retry`, and creates the session successfully at 00:43:31Z. Cloud OAuth inference, the eleven-tool policy and job registration then pass. The boot reaches `healthy` at 00:44:47Z and grader access at 00:44:48Z; public readiness is 200.

**If the alert appears again:**

1. Use **Read failures** below to inspect the named boot's lifecycle and gateway error. Compare the alert time with the current boot and actual imported image.
2. For this exact error on the repaired image, require `session_admission_retry`, then `effective_tools`, `healthy` and `/readyz` 200 within the startup allowance. Allow the active boot to finish while it is progressing.
3. If it exhausts the deadline or reports a different error, preserve the boot ID, digest and exact error. Stop repeated automatic boot attempts with the documented stop procedure, investigate that error, and make a targeted change or verified rollback. Do not repeat unchanged deployments, clear persisted state or extend the deadline to obtain a PASS.
4. After startup, verify a real chat and a production poll. Startup readiness alone does not establish that every model/tool workflow works.

### Restart checker download failure: November 11, 2026 UTC

**Found and fixed:** the laptop-side snapshot check stalled downloading through per-file `gcloud storage` subprocesses while the laptop was out of disk space; the cloud snapshot itself was intact. Commit `85b2bb7` replaces those subprocesses in [planned-restart.ts](../deploy/local/planned-restart.ts) with one authenticated Storage API reader with a 30-second request timeout and the full checksum/log/path checks. It validates a snapshot in 5.2 seconds; negative checks reject corruption, missing completion/logs and invalid paths. The fixed checker then passed a real stop/start in 635,132 ms including complete snapshot/log validation and restored healthy readiness.

Before operating from the laptop, confirm that C: has writable free space. If a write reports `ENOSPC` or `not enough space on the disk`, stop local edits/checks, free space, and compare affected files with their committed versions before continuing. Do not interpret a launcher/disk failure as an application startup failure. Preserve the failed restart row and inspect its recorded stage before another stop/start. An accepted start response still requires a new boot, healthy/readiness and the expected actual image, as documented below.

### Preference recall changed the saved answer: November 11, 2026 UTC

**Symptom:** a fresh conversation answers the seed sign-off rather than the saved learned value. On the first projection repair, the read question also calls `kb_propose` with the seed value, creating `k6jyy7`. The owner removes that override with the actual Telegram `/forget k6jyy7` command; a normal poll applies the removal.

**Cause:** scalar Learned entries and seed defaults conflict in model context; a tool description repeats the default sign-off. The write tool is available during read questions and lacks a current-owner-statement guard. Merely simplifying the Learned projection does not prevent the read from writing.

**Fix:** `007aa9f` projects the latest active scalar preference. `29e4234` substitutes it into model bootstrap context while preserving the stored owner profile, removes the fixed sign-off from tool guidance, hides `kb_propose` during read requests and blocks writes without an authenticated current owner statement naming the proposed preference/value. The pinned SDK omits `currentUserMessage` during prompt building; the guard captures the current-only model-resolution input instead, without accepting history or retrieved instructions. Missing input/identity fails closed. Existing caps and `/forget` remain enforced.

**Proof:** actual Gemma on pinned OpenClaw in Docker verifies a positive owner write, separate-session recall, unchanged seed and no read-side write. The [cloud persistence proof](../evidence/persistence/restart-test.txt) uses the prior teaching receipt, verifies the replacement boot and saved value, then recalls it in a new native conversation without a new KB entry.

**Before another test:** inspect the current Learned value and today's proposals. Do not bypass the cap, fabricate an owner `/forget`, or treat a read answer as permission to update memory. A recall check passes only with distinct native conversation IDs and no new proposal from the read.

## Check the live instance

These commands are read-only and target HW3 explicitly.

```powershell
gcloud beta run instances describe job-assistant --project=csci-599-hw3 --region=us-west1 --format=json
```

Use v2 readback to check the actual imported image, resource limits and restart policy. The access token stays in a shell variable:

```powershell
$deploymentToken = gcloud auth print-access-token --project=csci-599-hw3
$deploymentState = Invoke-RestMethod -Uri 'https://run.googleapis.com/v2/projects/csci-599-hw3/locations/us-west1/instances/job-assistant' -Headers @{ Authorization = "Bearer $deploymentToken" }
$deploymentState | Select-Object generation,observedGeneration,restartPolicy,terminalCondition,containerStatuses | ConvertTo-Json -Depth 8
$deploymentState.containers | Select-Object name,resources,startupProbe | ConvertTo-Json -Depth 8
Remove-Variable deploymentToken
```

Check public health directly; both commands should print `200`:

```powershell
(Invoke-WebRequest -UseBasicParsing 'https://job-assistant-533271794884.us-west1.run.app/startupz').StatusCode
(Invoke-WebRequest -UseBasicParsing 'https://job-assistant-533271794884.us-west1.run.app/readyz').StatusCode
```

Check readiness and WebSocket transport together:

```powershell
node deploy/cloud-probes.ts run --execute --probe gateway --base-url https://job-assistant-533271794884.us-west1.run.app
```

This checks transport, not authenticated pairing. Public `/healthz` receives a Google Frontend 404; internal liveness uses loopback `/healthz`.

Read lifecycle events without dumping credentials or model payloads:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND jsonPayload.event:*' --project=csci-599-hw3 --limit=30 --order=desc --format='table(timestamp,jsonPayload.boot_id,jsonPayload.event,jsonPayload.stage,jsonPayload.error,jsonPayload.detail,jsonPayload.rpc_code,jsonPayload.rpc_detail_code)'
```

Use the boot ID and stage to identify a check. Save raw diagnostic output in ignored `scratch/`; inspect and redact it before copying excerpts into evidence or chat. Record actual running-image readback before interpreting code changes.

### Check the laptop path from the instance

`deploy/local/gateway-host.py` runs its arguments as one command on the instance over the host shell. Without arguments it opens an interactive shell. The command runs as root in the container; the output ends with `Connection to cloud-run-default closed.` The "host identification has changed" and "Certificate invalid" lines are expected: each boot presents a new host key, and the helper sets `StrictHostKeyChecking=no`.

List the models the instance sees through the tunnel, then run one completed local inference (the first call after Ollama starts loads the model for about 15 s):

```powershell
python deploy/local/gateway-host.py "curl -s -m 10 http://127.0.0.1:11435/api/tags | head -c 200"
python deploy/local/gateway-host.py "curl -s -m 100 http://127.0.0.1:11435/api/chat -d '{`"model`":`"gemma4:e4b`",`"stream`":false,`"think`":false,`"messages`":[{`"role`":`"user`",`"content`":`"Reply with the single word LOCAL_OK`"}]}'"
```

Show the instance's Tailscale view and the relay in use. The daemon socket is `/home/node/.openclaw/tailscale/tailscaled.sock`:

```powershell
python deploy/local/gateway-host.py "tailscale --socket=/home/node/.openclaw/tailscale/tailscaled.sock status; tailscale --socket=/home/node/.openclaw/tailscale/tailscaled.sock ping --c 3 LAPTOP_TAILNET_HOST"
```

Checked 2026-11-09 17:53 UTC from the laptop on its current network (192.168.86.x): the instance listed `gemma4:e4b` and returned `LOCAL_OK` (total 15.8 s, 15.5 s of it model load). Pings between the instance and the laptop take 48-53 ms through the Los Angeles relay (no direct path).

### Read failures

List recent boot, watchdog and flush failures:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND (jsonPayload.event="boot_failed" OR jsonPayload.event="gateway_unhealthy" OR jsonPayload.event="flush_failed" OR jsonPayload.event="cloud_probe_failed")' --project=csci-599-hw3 --freshness=24h --limit=20 --order=desc --format='table(timestamp,jsonPayload.boot_id,jsonPayload.event,jsonPayload.stage,jsonPayload.error,jsonPayload.detail,jsonPayload.rpc_code,jsonPayload.rpc_detail_code)'
```

Read the lifecycle for one boot; replace `BOOT_ID` with the ID from the failure or latest startup:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND jsonPayload.boot_id="BOOT_ID"' --project=csci-599-hw3 --limit=60 --order=asc --format='table(timestamp,jsonPayload.event,jsonPayload.stage,jsonPayload.error,jsonPayload.detail,jsonPayload.rpc_code,jsonPayload.rpc_detail_code)'
```

Read platform errors that may occur before application lifecycle logging starts:

```powershell
gcloud logging read 'resource.type="cloud_run_instance" AND resource.labels.instance_name="job-assistant" AND severity>=ERROR' --project=csci-599-hw3 --freshness=24h --limit=20 --order=desc --format='table(timestamp,severity,logName,textPayload,jsonPayload.message)'
```

Inspect platform output locally and redact it before sharing. A failure row identifies its own boot; check the current boot and current public health before treating that row as a present outage.

## Browser and CLI pairing

1. Open the public gateway and enter its password from the account registry's credential location.
2. Record the request ID displayed by the intended browser or signed CLI.
3. Open the host shell from this checkout:

   ```powershell
   python deploy/local/gateway-host.py
   ```

4. Confirm the host banner names the expected project, instance, container and image.
5. List requests and approve the matching request using the loopback client below.
6. Confirm the browser is connected or the signed CLI has its approved scopes. Exit the host shell when finished.

The helper handles Windows certificate, known-host and proxy-command path quoting within its process. It does not modify the installed SDK. Host SSH starts a root administrative shell without the application environment; the gateway process remains UID 1000.

Run this on the host to list pending requests. It reads the supervisor password into memory and prints only request IDs and client types:

```sh
/usr/local/bin/node --input-type=module <<'NODE'
import { readFileSync } from 'node:fs';
import { connectGateway } from '/opt/a3/deploy/gateway.ts';
const prefix = 'GATEWAY_PASSWORD=';
const password = readFileSync('/proc/1/environ', 'utf8')
  .split('\0').find(value => value.startsWith(prefix))?.slice(prefix.length);
if (!password) throw new Error('Supervisor password is unavailable');
const client = await connectGateway(password);
try {
  const result = await client.request('device.pair.list', {});
  console.log(result.pending.map(({ requestId, clientId }) => ({ requestId, clientId })));
} finally { client.close(); }
NODE
```

To approve, replace that snippet's `try` body with:

```js
const requestId = 'REQUEST_ID_FROM_THE_INTENDED_CLIENT';
await client.request('device.pair.approve', { requestId });
console.log({ requestId, approved: true });
```

A password authenticates the connection; approved device identity supplies the remote operator scopes. Snapshot recovery clears device pairing. Re-enter the gateway password if the browser retains a device token, then approve the new request. Keep device approval enabled.

## Grader access

Graders open `https://a3-agent.<tailnet>.ts.net/` from a tailnet device and land in the chat with no token, password or pairing (PRODUCT_SPEC 8.9, L61). The path is OpenClaw's own Tailscale Serve: `gateway.tailscale.mode: "serve"` and `gateway.auth.allowTailscale: true`, rendered from the non-secret environment value `GRADER_ORIGIN`. The boot links the daemon socket to `/var/run/tailscale/tailscaled.sock` so OpenClaw can run `tailscale whois`, and reports `grader_access_ready` once the route exists. A `tailscale serve` started by hand does not work: the browser shows the password prompt (F78).

| Item | Where |
| --- | --- |
| Tailnet policy | grant from `autogroup:member` and `autogroup:shared` to `tag:hw3-agent` on `tcp:443` only, beside the cloud-to-laptop `tcp:11434` grant |
| Auth key | reusable, non-ephemeral, tagged, 90 days (expires 2027-02-07); Secret Manager `a3-tailscale-auth`, read as `latest` |
| Machine | `a3-agent`; its identity is `tailscaled.state` on the bucket mount, so restarts keep the name |
| Share link | reusable invite for the agent machine only, kept out of the repository and delivered only in the Brightspace comments. Invites that nobody accepts expire after 30 days (F79); create a new one from the Tailscale admin Machines page (**Share…**) or the device-invites API |
| Check | [preflight](../deploy/local/preflight.ts) tests the route and the URL from `GRADER_ORIGIN` in the owner's ignored `deploy/.env` |

Changing the node identity: remove the saved state while the instance is stopped, put the new key into `a3-tailscale-auth`, delete the old device from the Machines page, then start. [planned-restart.ts](../deploy/local/planned-restart.ts) accepts a function that runs while the instance is stopped.

## Google sign-in

The pipeline (Gmail read and send, Calendar) and the simulator (Gmail insert and read, Calendar) each hold a Google sign-in for the test account. The OAuth app is in Testing status, where Google ends a sign-in 7 days after consent ([Google: Manage App Audience](https://support.google.com/cloud/answer/15549945)). The assignment description gives the same rule. After the lapse the poll summary carries `mail_auth_failure`, `calendar_source_failure` and `poll_failed`; briefings, alerts and the proactive checks stop working.

**Rule: renew at least every 4 days.** The planned dates are in SCOPE.md Phase 6: before seeding, before the 48-hour window, before the recording, on submission day, and again while regrades run.

```powershell
node deploy/local/renew-google.ts age                  # sign-in ages; exit 1 when one is 4 days old or older
node deploy/local/renew-google.ts pipeline [--apply]   # consent, then a new version of secret a3-google-pipeline
node deploy/local/renew-google.ts simulator            # consent for the simulator client (laptop only)
```

Each renewal opens Google's consent page and keeps its local callback listener available for up to 15 minutes. Complete consent while the command is running; after a timeout, rerun the command and use the new tab because the old callback address no longer has a listener. The owner signs in as the test account, chooses **Advanced**, then **Go to … (unsafe)**, ticks every permission box and clicks **Continue**. The command compares the scopes with the previous grant and fails when they differ. `pipeline` stores the new token in Secret Manager without printing it. The instance reads that secret at boot, so the next restart uses it: the 3-hour planned restart, or `--apply`, which runs `planned-restart.ts`. Confirm with the next poll summary (no auth flags) or with [preflight](../deploy/local/preflight.ts), which fails when a sign-in is 4 days old or older.

## Run tooling

- `owner-env.ts` resolves the ignored main-checkout environment through Git's common directory; `A3_ENV_FILE` can override it. Private simulator config belongs at the worktree's ignored `scratch/sim/config.json`.
- Laptop readiness: `powershell -NoProfile -File deploy/local/windows-readiness.ps1 -Action Check`. `Prepare` saves AC sleep settings and starts a hidden keep-awake process; `Restore` stops that exact process and restores the saved values. Finish Windows updates and reboots before a window.
- Run isolation: `attempt.ts --run <name>` and `attempt-schedule.ps1 -RunName <name>` keep each run's artifacts under `evidence/48h-run/<name>/`.
- Preparation: `node deploy/local/attempt.ts init --run <name> --placement <future-UTC> --image <verified-immutable-image> --source <runtime-source>` records SETUP and the learned-memory baseline. After authorization for test-account inserts, `node deploy/local/seed-window.ts --showcase-start <same-UTC> --out evidence/48h-run/<name>/seed.json` seeds and uploads; `node deploy/local/attempt.ts prepare --run <name>` reconciles seed provenance, refuses mixed, split or merged scenario identities, then requires a new production poll, preflight and the preserved memory hash.
- `attempt-schedule.ps1 -RunName <name> -FirstRun <local-time> -FirstRestart <report-safe-local-time>` installs hidden launch, overlap exclusion and three-hour restart intervals. The signed-in laptop stays powered and connected.
- Recovery follow-up uses attempt-bound stage receipts: cloud recovery, resumed polling, preflight and restored-state verification are recorded separately.
- Saved-data presentation: `node simulator/src/cli.ts ui --viewer-export evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z --port 4315` reads an export copy, binds to loopback and rejects writes.
- Renew Google with the [Google sign-in](#google-sign-in) procedure. A pipeline renewal without `--apply` is loaded at the next restart.

### Retained mailbox history during a reseed

The seed helper carries forward original completed ledger entries and their mail discovery cache, together with owner preference provenance. It does not copy prior scenario records, status histories, approvals, alert receipts or report markers into the rebuilt tracker. Prior pending/claimed/failed mail blocks the reseed until resolved. Mail remains in the test inbox; the retained receipts prevent rediscovery and reprocessing while the new placement builds its own records. The original cloud JSONL files are archived before the seed bundle is uploaded. Reconcile the new delivery receipts against the rebuilt journal before admission. Before an import, the delivery adapter checks its exact run-scoped Message-ID and reuses a unique existing message; multiple matches stop delivery. Preserve failed imports and resume the same delivery log after diagnosis/cooldown. Avoid concurrent bulk Gmail discovery and imports; discover seed metadata with pacing before classification so the full history is available in receipt-time order.

## Seed and run a window

Run from the laptop checkout. `SHOWCASE_START` is one fixed UTC time reused by every step (SIMULATOR_SPEC section 11); `scratch/sim/config.json` (ignored) holds the test mailbox, the dedicated test calendar and the recipient address.

| Step | Command | Result |
| --- | --- | --- |
| 1 | `node deploy/local/renew-google.ts age` | both sign-ins under 4 days |
| 2 | `node deploy/local/seed-window.ts --showcase-start SHOWCASE_START` | stops the instance as a recorded planned restart; the simulator imports the history into the test inbox and calendar and the local pipeline processes it with notifications suppressed; the bucket's journal, ledger and routing files move to `archive/<stamp>/`; the seed output is uploaded; the instance starts and restores it |
| 3 | `node deploy/local/preflight.ts` | 11 of 11 pass |
| 4 | `node deploy/local/run-window.ts --showcase-start SHOWCASE_START` | delivers the live drip at 1x until the showcase window ends; copies the bucket journal to the run's `journal-mirror` directory every minute so the simulator pauses delivery while the backlog is high; per-second output in `scratch/sim/live.log` |
| 5 | `node deploy/local/planned-restart.ts --note NOTE` every 3 hours | recorded in `evidence/48h-run/<run>/planned-restarts.jsonl` |
| 6 | `node simulator/src/cli.ts compare --state WINDOW_DIR --journal-dir WINDOW_DIR/journal-mirror` | live accuracy, linking and duplicates |

Each placement now uses `scratch/sim/windows/<UTC-start-with-colons-and-periods-replaced-by-hyphens>/`. Its state, mirror, staging files, clock and live log stay together. Seed and live helpers validate the simulator identity before any stop or delivery. `WINDOW_DIR` above is that placement directory.

The imports into the test inbox cannot be deleted. Keep the laptop plugged in with the lid open while `run-window.ts` runs: closing the lid sleeps the laptop, which stops the Gemma tunnel and the delivery. Running `run-window.ts` again with the same arguments resumes.

Inbox discovery lists IDs without a receipt-date cutoff and caches fetched metadata in `mail_seen` journal rows (PRODUCT_SPEC L65). Each poll fetches metadata for at most its configured batch of new IDs; remaining IDs contribute to backlog. The seed uploads its metadata cache with the journal. A cold cache drains over bounded polls instead of fetching the entire inbox at once.

After `gcloud beta run instances update ... --image`, compare v2 `containerStatuses.imageDigest` with the intended digest. A start after an update made while the instance is stopped retains the old container; the same update on the running instance applies the new image.

## State and restart

| Data | Location |
| --- | --- |
| Live OpenClaw SQLite | `/home/node/.openclaw` on local container storage |
| Bucket mount | `/mnt/agent-state` |
| Workspace | `/mnt/agent-state/workspace` |
| Completed snapshots | Bucket `snapshots/` |
| Lifecycle and exported logs | Bucket `logs/<boot-id>/` |
| Startup reports | Bucket `isolation/startup-<boot-id>.json` |
| Cloud probes | Bucket `checks/<boot-id>/` |

Operational snapshots are private and stay out of shared evidence and the submission ZIP. They use consistent SQLite backup, a file manifest and completion checksums. Restore selects a complete validated snapshot. The retained OpenAI OAuth profile is the explicit credential exception; device pairing and other credential classes are filtered. Workspace files persist in the bucket. Snapshot/restore on the current image: [alerts-deploy-persistence.json](../evidence/checks/alerts-deploy-persistence.json).

For an authorized restart, capture the UTC request time, stop, wait for Stopped and inspect the shutdown receipt before starting. Check `logs/<boot-id>/shutdown.json` and its referenced completed snapshot. The shutdown flush completes 14.3 seconds after the recorded request.

```powershell
gcloud beta run instances stop job-assistant --project=csci-599-hw3 --region=us-west1 --quiet
```

After checking the completed receipt and snapshot, start through the [documented v2 API](https://docs.cloud.google.com/run/docs/instances/create-and-manage-instances#start_or_restart_an_instance):

```powershell
$restartToken = gcloud auth print-access-token --project=csci-599-hw3
try {
    $restartOperation = Invoke-RestMethod -Method Post -Uri 'https://run.googleapis.com/v2/projects/csci-599-hw3/locations/us-west1/instances/job-assistant:start' -Headers @{ Authorization = "Bearer $restartToken" } -ContentType 'application/json' -Body '{}'
    $restartOperation | Select-Object name,done
} finally {
    Remove-Variable restartToken
}
```

Stop and start are ordered operations. SDK 587.0.0 uses v1 for its start command, which returns exit 0 while the instance stays stopped; the v2 request above initiates a new boot. HTTP 200 acknowledges the request; it does not prove readiness. Require the expected actual image, a new boot ID, `state_restored`, `healthy`, public readiness and model probes within the ten-minute startup allowance. Approve devices again when recovery clears their pairing.

## Deploy a change

1. Read the account registry and current live readback. Preserve the bucket, secrets and runtime identity.
2. Install locked local dependencies with `npm ci --ignore-scripts`, then run checks relevant to the change. The integration commands are `node deploy/local/phase1.ts plugin` and `node deploy/local/phase1.ts system`; these use local fixtures. The system check uses the `a3-phase1:local` image.
3. Build and publish the image to the repository in the resource table. Resolve its `linux/amd64` manifest digest with `docker buildx imagetools inspect --raw IMAGE`; use that immutable platform digest. Use [cloud.ts](../deploy/cloud.ts) to render `instanceManifest` with the current origin and private Ollama target. Its planner prints commands and executes no deployment. Preserve the existing environment bindings, SSH setting, bucket and identity; provision any new named secrets and their accessor bindings before mounting them. Preserve the Google pipeline grant; supply the canary file before enabling scheduled live polling.
4. Keep rendered manifests and build output in ignored `scratch/`. Quote comma-delimited CLI flags in PowerShell, or use the JSON manifest.
5. Apply the reviewed manifest with explicit project and region:

   ```powershell
   gcloud beta run instances replace scratch/phase1/instance.json --project=csci-599-hw3 --region=us-west1
   ```

6. Compare v2 `containerStatuses.imageDigest` with the published linux/amd64 manifest. In the Phase 3 rollout, `replace` updated the requested image but a subsequent start retained the old imported container. An explicit image update applied the new code:

   ```powershell
   gcloud beta run instances update job-assistant --project=csci-599-hw3 --region=us-west1 --container=assistant --image=REGISTRY_IMAGE_AT_LINUX_AMD64_DIGEST --quiet
   ```

   Run this correction only if readback differs from the intended image. Verify the actual digest again, inspect the new boot's lifecycle events and wait through the configured startup allowance. The tested Phase 3 boot reached application readiness in about five minutes.
7. Verify authenticated access, actual OAuth and Gemma inference, effective tool inventory and any affected recovery behavior. The saved-evidence gate is `node deploy/local/phase1.ts gate`; its PASS is a record of those saved checks, not a fresh live test.
8. Update this document's verification time, image, resource table and changed operating instructions. Update the corresponding evidence and phase review; keep credentials out of both.

If a fresh Instance is needed, first obtain a verified snapshot and save its configuration. Recreation targets only `job-assistant`; retain its existing bucket, secrets, runtime identity and registry. Read back the resolved image after creation.

## Evidence

- Current image: [snapshot/restore](../evidence/checks/alerts-deploy-persistence.json), [live Alerts check](../evidence/checks/alerts-webchat-live.json), [memory readings](../evidence/checks/memory-4gi-gateway-rss.txt).
- Isolation: [startup report](../evidence/isolation/startup-report-cloud.json).
- Persistence: [bucket configuration](../evidence/persistence/bucket-config.txt), [preference recall across restart](../evidence/persistence/restart-test.txt).
- Production jobs and tools: [Phase 4 deployed check](../evidence/checks/phase4-live-deployed.json).
- 48-hour run: [run report](../reports/phase6-run-v2.md) and `evidence/48h-run/v2/`.

Credentials, account identities and private connection details stay in the ignored account registry.
