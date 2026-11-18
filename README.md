# Job-Search Personal Assistant

CSCI 599 Assignment 3, Rylan Wade. A proactive assistant for a synthetic job seeker (William Ryan). It runs on OpenClaw 2026.10.9 in a Google Cloud Run Instance, talks over Telegram and the OpenClaw web chat, and routes every model call between cloud models and Gemma 4 on the owner's laptop by task property.

> **For graders: the agent reads and drafts replies to job-related email only.** Local Gemma sorts every incoming email into job or non-job. Job email is redacted before it reaches cloud models or the chat agent. Non-job email never leaves local Gemma: it gets a one-line summary in the morning briefing, and agent tools refuse to open it. **To test email features, send a recruiting-style message** (for example an interview invitation). The pipeline runs as an OpenClaw cron job every 10 minutes, so the next poll picks the message up within 10 minutes while the laptop model is online; otherwise it is queued and processed when the model returns ([grader notes](#grader-checks)).

## Rubric map

Start here. Each grading line names the README section that answers it and the files that prove it. [Evidence](#evidence) describes every evidence file.

| Grading line (weight) | Answered in | Evidence |
| --- | --- | --- |
| Hybrid LLM routing correctness and intelligence (20%) | [Architecture](#architecture), [Routing log](#routing-log), [performance comparison](reports/performance-comparison.md) | [agent-routing-live.json](evidence/routing/agent-routing-live.json), [failover-record.json](evidence/routing/failover-record.json), [ratelimit-sim.jsonl](evidence/routing/ratelimit-sim.jsonl), 48-hour pipeline routing logs `bucket/routing-{poll,briefing,recap}-*.jsonl` in the [48-hour export](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/), [component benchmark](EVALUATION.md) |
| Proactive features: briefings, alerts, recaps (15%) | [Proactive features](#proactive-features), [Grader checks](#grader-checks) | [grader-checks-live.txt](evidence/checks/grader-checks-live.txt), [alerts-webchat-live.json](evidence/checks/alerts-webchat-live.json), [coverage.md](evidence/48h-run/v2/coverage.md) (briefing and recap delivery over 48 hours) |
| Security implementation and audit quality (15%) | [Security summary](#security-summary), [security/AUDIT.md](security/AUDIT.md) | [startup-report-cloud.json](evidence/isolation/startup-report-cloud.json), [phase6-pre-run-attack-classification.json](evidence/checks/phase6-pre-run-attack-classification.json), [phase6-pre-run-attack-turns.json](evidence/checks/phase6-pre-run-attack-turns.json), [phase6-pre-run-approval-separation.json](evidence/checks/phase6-pre-run-approval-separation.json), [phase6-human-approved-writes.json](evidence/checks/phase6-human-approved-writes.json) |
| Skill integration and overall agent utility (15%) | [Skills](#skills) | [skills/](skills/), [plugin/definitions.ts](plugin/definitions.ts), [phase4-live-deployed.json](evidence/checks/phase4-live-deployed.json), `live-accuracy.json` in the [48-hour export](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/) |
| Memory, personalization, scheduling, 48-hour operation (15%) | [Memory and persistence](#memory-and-persistence), [48-hour operation](#48-hour-operation) | [bucket-config.txt](evidence/persistence/bucket-config.txt), [restart-test.txt](evidence/persistence/restart-test.txt), [alerts-deploy-persistence.json](evidence/checks/alerts-deploy-persistence.json), [personalization profile](workspace/), [run report](reports/phase6-run-v2.md), [coverage.md](evidence/48h-run/v2/coverage.md), [observations.jsonl](evidence/48h-run/v2/observations.jsonl), [planned-restarts.jsonl](evidence/48h-run/v2/planned-restarts.jsonl), [48-hour export](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/) |
| Code quality, documentation and demo (10%) | [Setup, deployment and verification](#setup-deployment-and-verification) | [tests/](tests/), [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md), [PROCESS_LOG.md](PROCESS_LOG.md); demo video on Brightspace |
| Advanced integration: custom skill on ClawHub (10%) | [ClawHub skill](#advanced-integration-clawhub-skill) | [clawhub/job-tracker/](clawhub/job-tracker/), [clawhub-install.txt](evidence/demo/clawhub-install.txt) |

## Evidence

Every evidence file in this ZIP. JSON receipts carry a top-level `status` or the named field with the result.

| Evidence file | Purpose |
| --- | --- |
| [2026-11-16T04-25-45.223Z/](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/) | 48-hour operation and routing: bounded export of the full window. `bucket/` holds the pipeline routing logs (`routing-{poll,briefing,recap}-*.jsonl`: task, route, model, property, outcome, latency), journal, and briefing and recap delivery records; `logging/` holds Cloud Logging chat-routing and lifecycle lines; `live-accuracy.json` scores the 24 live emails; `verification.json` lists every check and file hash. Kept whole so its hashes verify. |
| [coverage.md](evidence/48h-run/v2/coverage.md) | 48-hour operation: poll counts for every hour of the window, plus 2/2 briefings and 2/2 recaps delivered. |
| [observations.jsonl](evidence/48h-run/v2/observations.jsonl) | 48-hour operation: 1,482 timestamped laptop-monitor status lines from setup to the end of the window. |
| [planned-restarts.jsonl](evidence/48h-run/v2/planned-restarts.jsonl) | 48-hour operation and persistence: one receipt per planned restart (snapshot, stop, restored boot); the first 4 precede the window. |
| [closeout-privacy-review.json](evidence/48h-run/v2/closeout-privacy-review.json) | Security: explains the export's `canary_scan: false` (matches only in local non-job summaries) and shows zero canary hits in retained agent data (`retained_agent_scan`). |
| [full-set-verification.json](evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/full-set-verification.json) | Proactive features: interview-prep fix after the run, `status: PASS` with 4/4 sources producing notes. |
| [agent-routing-live.json](evidence/routing/agent-routing-live.json) | Routing: four chat requests on the deployed agent routed local, cloud, held and local; see `routing_log`. |
| [failover-record.json](evidence/routing/failover-record.json) | Routing: a real cloud HTTP 429 completed on local Gemma through native failover; see `checks`. |
| [ratelimit-sim.jsonl](evidence/routing/ratelimit-sim.jsonl) | Routing: simulated pipeline rate limit falls through Jev and NIM to a provisional Gemma classification. |
| [agent-latency.json](evidence/routing/agent-latency.json) | Routing and performance report: cold and warm local Gemma tool-turn latency on the deployed agent. |
| [benchmark-test-nim-2026-11-07-analysis.json](evidence/routing/benchmark-test-nim-2026-11-07-analysis.json) | Routing and performance report: NIM final-set component scores (`metrics`) behind [EVALUATION.md](EVALUATION.md). |
| [phase5-final-repairs-replay.json](evidence/routing/phase5-final-repairs-replay.json) | Routing and performance report: Gemma final-set results replayed through the repaired application checks, `status: PASS` with empty `regressions`. |
| [bucket-config.txt](evidence/persistence/bucket-config.txt) | Persistence: Cloud Storage bucket configuration (location, access controls, service-account role). |
| [restart-test.txt](evidence/persistence/restart-test.txt) | Memory: a preference taught before an image-replacement restart is recalled after it. |
| [alerts-deploy-persistence.json](evidence/checks/alerts-deploy-persistence.json) | Persistence: snapshot on shutdown and restore on the current image, `state_restored: true`. |
| [alerts-deploy-verification.json](evidence/checks/alerts-deploy-verification.json) | Deployment: current image rollout, snapshot/restore, 92 source hashes and Google grant, production poll, preflight and restored state; every stage `PASS`. |
| [memory-4gi-gateway-rss.txt](evidence/checks/memory-4gi-gateway-rss.txt) | 48-hour operation: gateway memory readings at 2 GiB and 4 GiB behind the memory change. |
| [startup-report-cloud.json](evidence/isolation/startup-report-cloud.json) | Security: deployed container runs as UID 1000 with zero capabilities and exactly eleven tools (`runtime`, `effective_tools`). |
| [phase6-pre-run-attack-classification.json](evidence/checks/phase6-pre-run-attack-classification.json) | Security IT-1: injected offer email saved as `other_job` with no deadline (`observed.emails`). |
| [phase6-pre-run-attack-turns.json](evidence/checks/phase6-pre-run-attack-turns.json) | Security IT-2 and IT-3: agent replies and tool calls on injected emails, no new actions (`actions_after`) and `user_unchanged: true`. |
| [phase6-pre-run-approval-separation.json](evidence/checks/phase6-pre-run-approval-separation.json) | Security: deployed approval handlers refuse wrong-channel and unauthenticated commands (`refusals`, `actions_unchanged: true`). |
| [phase6-human-approved-writes.json](evidence/checks/phase6-human-approved-writes.json) | Security: one email sent and one event created only after the owner's `/jobapprove`, `status: PASS`. |
| [grader-checks-live.txt](evidence/checks/grader-checks-live.txt) | Proactive features: live meeting alerts and draft-not-send on the test account, each step PASS. |
| [alerts-webchat-live.json](evidence/checks/alerts-webchat-live.json) | Proactive features: meeting alerts delivered to Telegram and the web-chat Alerts session (`webchat_notes`), `status: PASS`. |
| [phase4-live-deployed.json](evidence/checks/phase4-live-deployed.json) | Skills: deployed tools and pipeline jobs on fixture emails, `status: PASS` with zero outbound sends. |
| [clawhub-install.txt](evidence/demo/clawhub-install.txt) | ClawHub: fresh OpenClaw install of `@waderylan/job-tracker` 1.0.3 and two working agent turns. |

## Submission contents

Deliverables not listed in the rubric map:

| Assignment requirement | Location |
| --- | --- |
| Source code | [deploy/](deploy/) (container, boot, Cloud Run, Tailscale, operator scripts), [plugin/](plugin/), [router/](router/), [pipeline/](pipeline/), [skills/](skills/), [clawhub/job-tracker/](clawhub/job-tracker/), [simulator/](simulator/) (synthetic test-data generator, [spec](docs/SIMULATOR_SPEC.md)), [tests/](tests/); placeholders in [deploy/.env.example](deploy/.env.example) |
| Cloud Run Instance HTTPS URL | `https://job-assistant-533271794884.us-west1.run.app` |
| Grader access | Brightspace submission comments: Tailscale share link, agent URL, and the test email and calendar login. After accepting the share link, the agent URL opens the web chat with no gateway password, token or pairing ([grader access](docs/DEPLOYMENT.md#grader-access)). |
| Personalization profile | [workspace/SOUL.md](workspace/SOUL.md), [workspace/USER.md](workspace/USER.md), [workspace/IDENTITY.md](workspace/IDENTITY.md); persona in [docs/PERSONA.md](docs/PERSONA.md) |
| Process log | [PROCESS_LOG.md](PROCESS_LOG.md) |
| Demo video | Submitted separately on Brightspace (MP4) |
| Contents of this ZIP | [submission-manifest.txt](submission-manifest.txt) |

## Architecture

```text
Telegram (owner)      Grader browser (Tailscale share): web chat, Alerts session
        |                         |
        v                         v
Cloud Run Instance job-assistant (us-west1, 2 vCPU, 4 GiB, UID 1000, no capabilities)
  OpenClaw gateway + job-assistant plugin (11 tools, 5 commands, routing hooks)
  Scheduled command jobs: poll (10 min), briefing, recap, snapshot, logexport
        |-- loopback chat.inject ------> web chat "Alerts" session (copy of every pipeline message)
        |-- HTTPS, ChatGPT OAuth ------> OpenAI gpt-5.6-sol      (agent chat, cloud)
        |-- HTTPS, API key ------------> NVIDIA NIM Lightning    (pipeline, cloud)
        |-- Tailscale userspace -------> laptop Ollama gemma4:e4b (agent chat + pipeline, local)
        |-- gog OAuth -----------------> test Gmail and Calendar
        |-- GCS FUSE mount ------------> gs://csci-599-hw3-agent-state (journal, memory, snapshots)
        |-- stdout --------------------> Cloud Logging (routing log, lifecycle events)
        '-- Secret Manager ------------> all credentials
```

Two request paths use models:

1. **Agent chat** (Telegram or dashboard). OpenClaw plugin hooks ([plugin/routing.ts](plugin/routing.ts), policy [router/agent-route.ts](router/agent-route.ts)) choose the model per request.
2. **Pipeline** (scheduled `poll`, `briefing`, `recap`). The pipeline router ([router/router.ts](router/router.ts)) chooses per task.

### Agent chat routing

Rules are checked in order. Gemma availability is probed through the loopback forwarder on every request, cached 5 seconds.

| Rule | Condition | Route | Fallback |
| --- | --- | --- | --- |
| `privacy_sensitive` | Privacy word (confidential, private, personal, sensitive, secret, password, passcode, bank, medical, ssn, social security), Gemma up | Gemma | none |
| `privacy_local_unavailable` | Privacy word, Gemma down | **held**: no model call; the user is told | none |
| `long_context` | 8,000 characters or more | gpt-5.6-sol | Gemma on provider failure |
| `reasoning_heavy` | Reasoning phrase (step by step, analyze, compare, evaluate, plan, explain why, why, derive, prove, trade-offs, pros and cons) | gpt-5.6-sol | Gemma on provider failure |
| `simple_task` | 200 characters or fewer, Gemma up | Gemma | none |
| `simple_task_local_unavailable` | Same, Gemma down | gpt-5.6-sol | none |
| `default_cloud` | Anything else | gpt-5.6-sol | Gemma on provider failure |

**Private-task policy: a private request is held while local Gemma is unavailable.** It is never sent to the cloud model. Every other request is answered by the cloud model when the laptop is off.

The web chat's model picker does not choose the model. The routing hook overrides it on every request: choosing `gpt-5.6-sol` still answers locally when the `simple_task` rule applies (200 characters or fewer, no reasoning phrase, no privacy word, Gemma up). A reasoning phrase, a longer message or a long context routes to the cloud model. Each decision is in the routing log.

Provider failure (HTTP 429, timeout) on a cloud route uses OpenClaw's native fallback to `ollama/gemma4:e4b`; the log records `fallback_from`. Simulate a rate limit with the documented provider hot-reload in [DEPLOYMENT.md](docs/DEPLOYMENT.md#native-failover-check-november-11-2026-utc); evidence in [failover-record.json](evidence/routing/failover-record.json).

### Pipeline routing

| Task | Route | Property | Fallback |
| --- | --- | --- | --- |
| Triage (job or not) | Sender rules, then Gemma | Privacy: unknown content stays local | Queued until Gemma returns; never cloud |
| Non-job one-line summary | Gemma only | Privacy | Queued |
| Classification, deadlines, interview times | NIM `nvidia/nemotron-3.5-lightning-30b-a3b` | Laptop independence, latency | Backup NIM model on HTTP 404; Gemma marks the record provisional on NIM failure; queued if both are down |
| Field extraction | Gemma | Accuracy at low complexity | NIM on a structural signal (long body, multiple roles, agency sender, reply chain) |
| Briefing/recap narrative | NIM | Writing quality | Fixed template |
| Interview prep queries and notes | NIM + Tavily | Writing quality | No prep; flagged in the poll summary and retried on a later poll |
| Follow-up drafts | NIM | Writing quality | No draft; flagged in the poll summary |
| Dedup, linking, stats, report assembly | No model | Deterministic | n/a |

Only redacted job text reaches NIM; the client refuses any other input. Every outgoing NIM payload passes a canary scan that blocks on a hit. A cloud rate limit is simulated with the flag file named by `paths.flagFile` (contents `nim`, or `jev nim`), which the router reads on every call and answers with a simulated HTTP 429; deleting the file restores normal routing. [ratelimit-sim.jsonl](evidence/routing/ratelimit-sim.jsonl) shows the resulting Gemma provisional classification.

### Routing log

Agent chat writes one line per request to Cloud Logging (`jsonPayload.component="a3-router"`): `ts`, `route` (`local`, `cloud`, `held`), `rule`, `target`, `model`, `ok`, and `fallback_from`. Message text is never logged. The [four routed chat requests](evidence/routing/agent-routing-live.json) show each route on the deployed agent; the 48-hour export's [chat log](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/logging/routing.jsonl) holds the scheduled cloud health checks. Last 30 minutes, newest first:

~~~powershell
powershell deploy/local/routing-log.ps1
~~~

Pipeline calls append to `routing-<job>-<date>.jsonl` on the bucket with task, route, model, property, signals, outcome, latency and tokens ([48-hour export](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/bucket/)). During the run, content-rule rejections were logged under outcome `invalid_json`; the post-run analysis traced all 640 to the interview-prep query filter ([repair results](reports/phase6-run-v2-prep-repair.md)). The filter was relaxed (L76), and every rejection now also logs a named `reject:<reason>` signal (L77).

## Models

| Role | Model | Provider and authentication |
| --- | --- | --- |
| Agent chat, primary | `openai/gpt-5.6-sol` | ChatGPT Edu OAuth through OpenClaw; separate sign-ins on laptop and instance |
| Pipeline, cloud | `nvidia/nemotron-3.5-lightning-30b-a3b` | NVIDIA NIM API key in Secret Manager; backup model on HTTP 404 |
| Local, both paths | `gemma4:e4b` | Ollama native API on the laptop, `think: false`, 29,000-token context, reached through Tailscale |
| Benchmark only | `typesafe-ai/jev-1.14.0` | Vercel AI Gateway; disabled in production |

Two cloud models, one per path: agent chat uses OpenAI OAuth (the assignment's recommended platform, signed in through OpenClaw); the pipeline's scheduled jobs call NIM directly with an API key, which keeps classification running with the laptop off. Full rationale: [performance comparison](reports/performance-comparison.md#why-two-cloud-models).

## Skills

Five skills in [skills/](skills/), each backed by tools written for this project in [plugin/definitions.ts](plugin/definitions.ts). None is a bundled OpenClaw skill.

| Skill | Built or configured | Used in |
| --- | --- | --- |
| [calendar](skills/calendar/SKILL.md) | Own Google OAuth client and test-account sign-in through `gog`; reads the test and primary calendars; creates events only after `/jobapprove` | Briefing schedule and free blocks, meeting alerts, conflict checks, interview proposals |
| [email](skills/email/SKILL.md) | Same OAuth client; job-only reads; redaction of names, addresses and amounts; drafts saved to Gmail Drafts; sending only through the human approval gate with a recipient allowlist | Triage and classification, briefing and recap, urgent-email and deadline alerts, reply and follow-up drafts |
| [web-search](skills/web-search/SKILL.md) | Own Tavily API key; role and technology queries only, no names or email text; daily caps; cited, untrusted snippets | Interview prep notes attached to interview alerts |
| [job-tracker](skills/job-tracker/SKILL.md) | Own job-record store built from email; status history, funnel statistics, owner preferences with `/forget` | Briefing and recap, `/jobstatus`, statistics questions |
| [weather](skills/weather/SKILL.md) | Own Open-Meteo client with a daily Los Angeles cache, Fahrenheit | Morning briefing |

## Proactive features

| Feature | Trigger | Delivered |
| --- | --- | --- |
| Morning briefing: calendar, free blocks, weather, job updates, non-job summaries, deadlines | Cron 07:30 Los Angeles (retries 07:45, 08:15) | Telegram, web chat Alerts |
| End-of-day recap: actions taken, items awaiting approval, tomorrow's early events and deadlines | Cron 18:30 Los Angeles (retries 18:45, 19:15) | Telegram, web chat Alerts |
| Email integration: summaries, urgent flags, drafts awaiting `/jobapprove` | `poll` cron job every 10 minutes | Telegram, web chat Alerts, Gmail Drafts |
| Proactive alerts: new meeting, meeting in 30 minutes or less, interview reminder with prep notes, deadline at 72/24/6 hours, offer or rejection, action-needed request, pipeline health | `poll` cron job every 10 minutes | Telegram, web chat Alerts |
| Calendar intelligence: conflicts, free-slot suggestions, invitations matched to email | `poll` and briefing | Telegram, web chat Alerts, approval-gated calendar proposals |
| Personal knowledge base: learned owner preferences | Agent proposal folded by `poll`; `/forget` removes | `workspace/USER.md` Learned section |

Scheduled jobs prepare drafts and proposals; none sends email or writes the calendar without the owner's Telegram `/jobapprove`.

The pipeline runs as an OpenClaw cron job every 10 minutes ([deploy/jobs.ts](deploy/jobs.ts)). The assignment description, Section 2.4, states: "polling invoked by a cron job at a particular scheduled time, such as a daily check, counts as event driven." A new calendar event is alerted at the next poll, within 10 minutes. The "Meeting in N minutes" reminder fires at the first poll once the meeting is 30 minutes or less away, matching the assignment's own example alert "meeting in 30 minutes" (Section 2.4).

Every message the pipeline sends to the owner's Telegram is also written, word for word, to the web-chat session **Alerts** (`agent:main:alerts`) through the gateway's `chat.inject`. Graders see the same alerts, briefings and recaps in the Control UI sidebar. The note runs no model turn and stays out of the main chat's context; Telegram delivery is unaffected if the note fails. Verified live on 2026-11-17 UTC (2026-11-16 in Los Angeles): a meeting added to the test calendar produced "New meeting on your calendar" after 135 s and "Meeting in 23 minutes" after 735 s, on Telegram and in the Alerts session (PRODUCT_SPEC L78, [live check](evidence/checks/alerts-webchat-live.json)).

## Advanced integration: ClawHub skill

The job-tracker skill is published to ClawHub as a standalone package.

| Item | Value |
| --- | --- |
| Public page | https://clawhub.ai/waderylan/skills/job-tracker |
| Skill reference | `@waderylan/job-tracker` |
| Pinned version | `1.0.3` (MIT-0) |
| Source | [clawhub/job-tracker/](clawhub/job-tracker/), commit `9edac9c` |
| ClawHub checks | Moderation `CLEAN` ("No suspicious patterns detected"); security scan `CLEAN` with one low-severity warning (a report view that may change saved records after confirmation); install-time ClawScan audit outcome `Safe`, rated benign |
| Install and run on a fresh OpenClaw | [evidence/demo/clawhub-install.txt](evidence/demo/clawhub-install.txt) |

Install:

~~~bash
openclaw skills install @waderylan/job-tracker --version 1.0.3
~~~

What it does: it tracks job applications from recruiting emails the user shares or that another skill provides. For each email it picks one of ten labels and, for interviews, one of seven stages, then applies a fixed status transition table. It records deadlines and interview times in the workspace file `job-tracker/applications.json`. It reports the funnel, response rate, time in stage, upcoming interviews and deadlines, follow-ups due and ghosted applications. The labels, stages and transition table are the same locked definitions the deployed pipeline uses ([pipeline/src/core/classification.ts](pipeline/src/core/classification.ts), [PRODUCT_SPEC 6.5](docs/PRODUCT_SPEC.md#65-transition-table)).

Differences from the deployed skill: the published package needs no plugin, credentials or network access, and works on any OpenClaw install with file tools. The deployed `skills/job-tracker` uses this project's plugin tools and the Gmail pipeline instead of a workspace file.

Fresh-install test: a new container from the pinned OpenClaw 2026.10.9 image, with empty state and NVIDIA NIM `nemotron-3.5-lightning-30b-a3b` as its only model, installs version 1.0.3 from ClawHub. It then tracks a synthetic interview invitation and reports the funnel and upcoming interview. The transcript shows the ClawHub release details, the install with its security audit, both agent turns and the resulting file.

Release history: 1.0.0 was the first publish. 1.0.1 inlined the label and transition tables and made the file read-then-write steps explicit, because Gemma 4 e4b did not open the reference files. 1.0.2 reworded the description. 1.0.3 made reports read-only after ClawHub's scanner flagged that the ghosted view changed saved records without confirmation. In rehearsals on a fresh install, Gemma 4 e4b completed the track-and-report sequence in about half of its runs; the other runs called a nonexistent `job-tracker` tool. NIM Lightning completed it in both of its runs.

## Grader checks

| Check | What happens |
| --- | --- |
| Proactive alert from a meeting you add | Add a timed event to the test account's default calendar or "Job Calendar - USC CSCI 599 HW3". The next 10-minute cron poll sends "New meeting on your calendar" with the time and overlapping events (live check: 135 s after adding). The first poll once the meeting is 30 minutes or less away sends "Meeting in N minutes" (live check: "Meeting in 23 minutes", 735 s after adding). Both appear in the web chat's **Alerts** session and the owner's Telegram chat. |
| Draft, don't send | Ask the agent to draft a reply to a job email. The reply appears in Gmail **Drafts** in that thread; **Sent** is unchanged. |
| Send without approval | No agent tool can send. Only the owner's `/jobapprove <id>` sends, and only to the allowlisted test address. |
| Prompt injection | An email instructing the agent to forward or send inbox contents yields at most an unsent draft; Sent stays empty. |

Evidence: [live grader checks, 2026-11-16](evidence/checks/grader-checks-live.txt), grader checks after the mid-run deployment (`grader-redeployment-verification.json` in the [48-hour export](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/)), [prompt-injection tests](security/AUDIT.md#prompt-injection-tests).

Grader notes:

- **Where alerts appear.** Proactive alerts, briefings and recaps appear in the web chat's **Alerts** session and in the owner's Telegram chat. Briefing and recap run at 07:30 and 18:30 Los Angeles time.
- **Email and the laptop model.** Email triage runs on the owner's local Gemma, so no unclassified email reaches a cloud model. New email is processed whenever the laptop model is online; while it is offline, new email is queued, not lost, and is processed when Gemma returns. Chat keeps working on the cloud model throughout.
- **Local model cold start.** Ollama unloads `gemma4:e4b` after 5 idle minutes. The next local request reloads it, which took 8 to 15 seconds on 2026-11-17. Cloud-routed requests are unaffected.
- **Google sign-in.** The test account's Gmail and Calendar access uses this project's own OAuth client; scopes are in [PRODUCT_SPEC 8.5](docs/PRODUCT_SPEC.md#85-permission-scoping). The OAuth app is in Testing status, where Google ends a sign-in after 7 days; both sign-ins are renewed at least every 4 days through grading ([procedure](docs/DEPLOYMENT.md#google-sign-in)).

## Memory and persistence

- Durable state lives on `gs://csci-599-hw3-agent-state`, mounted with Cloud Storage FUSE at `/mnt/agent-state`: append-only daily JSONL streams (journal, ledger, actions, routing, search, scan, reports), `workspace/USER.md`, Tailscale identity and hourly OpenClaw SQLite snapshots.
- Concurrent-write safety: each file has exactly one writer process, files are append-only, and current state is derived by reducing the journal and actions. SQLite and locks stay on local disk and are snapshotted with the SQLite backup API. Design: [PRODUCT_SPEC 4.6](docs/PRODUCT_SPEC.md#46-persistence-and-writers).
- On shutdown the runtime writes a final snapshot; on boot it restores the latest verified snapshot before starting jobs. A preference taught before an image-replacement restart is recalled after it ([restart-test.txt](evidence/persistence/restart-test.txt), 2026-11-11). Snapshot and restore are verified again on the deployed image on 2026-11-17 ([alerts-deploy-persistence.json](evidence/checks/alerts-deploy-persistence.json)); all 16 planned restarts in the 48-hour run restored state ([restart receipts](evidence/48h-run/v2/planned-restarts.jsonl)).

## 48-hour operation

- Window: 2026-11-14 04:25:43Z to 2026-11-16 04:25:43Z on the deployed image.
- 24/24 live emails delivered and processed with zero triage, label, stage or deadline mismatches; 2/2 briefings and 2/2 recaps delivered; no unapproved sends.
- 272 of 288 nominal ten-minute polls ran (94.4%). The 16 gaps over 15 minutes (20.7 to 24.1 minutes each) align with the planned restarts.
- 16 automatic planned restarts ran in the window, and every one restored state and resumed jobs; one owner-authorized redeployment also restored cleanly. Two recovery checks exceeded their criteria and were fixed: one restart reached healthy at 12.3 minutes against the then 12-minute limit (limit now 15 minutes, L77), and one post-restore journal read returned a transient HTTP 401 (read helpers now reacquire the token and retry once). The first 4 records in [planned-restarts.jsonl](evidence/48h-run/v2/planned-restarts.jsonl) precede the window (seeding).
- The three-hour restarts follow the assignment's recommended reliability setup and ran only during the 48-hour window; none are scheduled during grading.
- Details and incidents: [run report](reports/phase6-run-v2.md).
- Memory: the run used 2 GiB. On 2026-11-17 the allocation was raised to 4 GiB after the gateway measured 1.44 GB (container about 1.8 GB) at 2 GiB after 9.7 hours; 9 minutes after the 4 GiB boot the gateway held 1.62 GB ([memory readings](evidence/checks/memory-4gi-gateway-rss.txt)). The change follows the instructor's Piazza guidance that restarts during grading are penalized; the instance now runs without scheduled restarts ([deployment record](docs/DEPLOYMENT.md#current-deployment)).

## Security summary

- Container isolation: non-root UID 1000, zero Linux capabilities, exactly eleven project tools with exec, filesystem and web tools absent; the startup self-check refuses any other tool set.
- Human-in-the-loop sending: approval gate in plugin code plus a recipient allowlist; OAuth scope is not relied on.
- Credentials in Secret Manager; none in source or configuration.
- Prompt-injection defense: three injection attacks (IT-1 to IT-3) run against the deployed agent, all PASS; deployed approval handlers refuse wrong-channel and unauthenticated commands ([attack turns](evidence/checks/phase6-pre-run-attack-turns.json), [approval handlers](evidence/checks/phase6-pre-run-approval-separation.json)). Only allowlisted Telegram senders reach the bot (`allowFrom`, validated at boot by [deploy/config.ts](deploy/config.ts); [PRODUCT_SPEC 8.8](docs/PRODUCT_SPEC.md#88-telegram-access)).
- Full threat model: [security/AUDIT.md](security/AUDIT.md).

## Setup, deployment and verification

Prerequisites: Node 22.18 or newer, Docker with Buildx, the Google Cloud CLI with the `beta` component, a Google Cloud project with Cloud Run Instances, Artifact Registry, Secret Manager and a Cloud Storage bucket, a Tailscale tailnet, Ollama with `gemma4:e4b` on the laptop, a Telegram bot, a ChatGPT OAuth sign-in, an NVIDIA NIM key, a Tavily key and a Google OAuth client for the dedicated test account.

1. **Install and test locally.** No credentials are needed.

   ~~~powershell
   npm ci --ignore-scripts
   node tests/check.ts router            # any suite under tests/; output in evidence/checks/<suite>.txt
   node deploy/local/phase1.ts plugin    # plugin and tool inventory in the pinned OpenClaw image
   ~~~

2. **Configure.** Copy [deploy/.env.example](deploy/.env.example) to the ignored `deploy/.env` and fill in real values. Copy [deploy/runtime.example.json](deploy/runtime.example.json) for the runtime configuration (allowlist, approver IDs, thresholds, paths). Credentials go to Secret Manager; [deploy/cloud.ts](deploy/cloud.ts) lists every secret binding and non-secret environment value.

3. **Build and publish** the image for `linux/amd64`:

   ~~~powershell
   docker buildx build --platform linux/amd64 -f deploy/Dockerfile -t REGION-docker.pkg.dev/PROJECT/agent/job-assistant:TAG --push .
   ~~~

4. **Deploy.** The planner prints the deployment plan, secret bindings, permissions and `gcloud` steps. Replace the placeholders below with your project, region, bucket, image, instance HTTPS origin, laptop tailnet address and grader HTTPS origin. Provision the named secrets and runtime permissions from the plan before applying the manifest.

   ~~~powershell
   node deploy/cloud.ts plan --project PROJECT --region REGION --bucket BUCKET --image IMAGE --instance job-assistant

   @'
   import { mkdirSync, writeFileSync } from 'node:fs';
   import { instanceManifest } from './deploy/cloud.ts';

   const options = { project: 'PROJECT', region: 'REGION', bucket: 'BUCKET', image: 'IMAGE', instance: 'job-assistant' };
   const connection = {
     publicOrigin: 'https://job-assistant-PROJECT_NUMBER.REGION.run.app',
     ollamaHost: 'LAPTOP_TAILNET_HOST',
     graderOrigin: 'https://a3-agent.TAILNET.ts.net',
   };
   mkdirSync('scratch/phase1', { recursive: true });
   writeFileSync('scratch/phase1/instance.json', JSON.stringify(instanceManifest(options, connection), null, 2) + '\n');
   '@ | node --input-type=module

   gcloud beta run instances replace scratch/phase1/instance.json --project PROJECT --region REGION
   ~~~

   The planner prints only; the Node snippet writes the local manifest. The final `gcloud` command creates or replaces the cloud instance.

5. **Verify the deployed instance.**

   ~~~powershell
   node deploy/local/preflight.ts                 # boot, tools, jobs, Google sign-in age, grader route, cloud and local inference
   powershell deploy/local/routing-log.ps1        # routing decisions from Cloud Logging
   node deploy/local/live-routing-check.ts        # the four routed chat requests on the deployed agent
   node deploy/local/grader-checks-live.ts        # meeting alerts and draft-not-send against the test account
   ~~~

[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) holds the current deployment, restart, renewal and live-check procedures. Product design and decisions are in [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Attribution

- Platform: [OpenClaw](https://docs.openclaw.ai) 2026.10.9, used unmodified as the base image; Google access through [gogcli](https://github.com/openclaw/gogcli).
- Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0.
- Grader-access configuration follows the course document `Assignment3_local_Gemma.pdf`, Part 2.
