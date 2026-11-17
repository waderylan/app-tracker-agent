# Job-Search Personal Assistant

CSCI 599 Assignment 3, Rylan Wade. A proactive assistant for a synthetic job seeker (William Ryan). It runs on OpenClaw 2026.10.9 in a Google Cloud Run Instance, talks over Telegram, and routes model work between cloud models and Gemma 4 on the owner's laptop.

> **For graders: the agent reads and drafts replies to job-related email only.** Local Gemma sorts every incoming email into job or non-job. Job email is redacted and may reach cloud models and the chat agent. Non-job email never leaves local Gemma: it gets a one-line summary in the morning briefing, and agent tools refuse to open it. **To test email features, send a recruiting-style message** (for example an interview invitation). The next poll picks it up within 10 minutes.

## Submission contents

| Assignment requirement | Location |
| --- | --- |
| Source code: platform config, skills, routing, scheduling, container | [deploy/](deploy/), [plugin/](plugin/), [router/](router/), [pipeline/](pipeline/), [skills/](skills/); placeholders in [deploy/.env.example](deploy/.env.example) |
| Cloud Run Instance HTTPS URL | `https://job-assistant-533271794884.us-west1.run.app` (gateway password and Tailscale grader link in Brightspace comments) |
| 48-hour continuous operation | [Run report](reports/phase6-run-v2.md), [hourly coverage](evidence/48h-run/v2/coverage.md), [bounded export](evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/) |
| Cloud Storage persistence configuration | [Bucket configuration](evidence/persistence/bucket-config.txt), [restart recall test](evidence/persistence/restart-test.txt), [Persistence](#memory-and-persistence) |
| Security audit: threat model, mitigations, injection tests | [security/AUDIT.md](security/AUDIT.md) |
| Performance comparison: latency, quality, cost, routing evidence | [reports/performance-comparison.md](reports/performance-comparison.md); component benchmark in [EVALUATION.md](EVALUATION.md) |
| Personalization profile | [workspace/SOUL.md](workspace/SOUL.md), [workspace/USER.md](workspace/USER.md), [workspace/IDENTITY.md](workspace/IDENTITY.md); persona in [docs/PERSONA.md](docs/PERSONA.md) |
| Process log | [PROCESS_LOG.md](PROCESS_LOG.md) |
| Model, provider and authentication | [Models](#models) |
| Hybrid routing design and private-task policy | [Architecture](#architecture) |
| Routing log command | [Routing log](#routing-log) |
| Four skills | [Skills](#skills) |
| Advanced features | [Proactive features](#proactive-features) |
| Container isolation | [security/AUDIT.md](security/AUDIT.md#container-isolation), [cloud startup report](evidence/isolation/startup-report-cloud.json) |
| Deployment operations | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Advanced integration: custom skill published to ClawHub | [ClawHub skill](#advanced-integration-clawhub-skill); [install transcript](evidence/demo/clawhub-install.txt) |
| Demo video | Submitted separately on Brightspace (Zoom MP4, 12 minutes maximum) |

## Architecture

```text
Telegram (owner)      Grader browser (Tailscale share)
        |                         |
        v                         v
Cloud Run Instance job-assistant (us-west1, 2 vCPU, 4 GiB, UID 1000, no capabilities)
  OpenClaw gateway + job-assistant plugin (11 tools, 5 commands, routing hooks)
  Scheduled command jobs: poll (10 min), briefing, recap, snapshot, logexport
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

Agent chat writes one line per request to Cloud Logging (`jsonPayload.component="a3-router"`): `ts`, `route` (`local`, `cloud`, `held`), `rule`, `target`, `model`, `ok`, and `fallback_from`. Message text is never logged. Last 30 minutes, newest first:

~~~powershell
powershell deploy/local/routing-log.ps1
~~~

Pipeline calls append to `routing-<job>-<date>.jsonl` on the bucket with task, route, model, property, signals (including `reject:<reason>` for rejected output), outcome, latency and tokens.

## Models

| Role | Model | Provider and authentication |
| --- | --- | --- |
| Agent chat, primary | `openai/gpt-5.6-sol` | ChatGPT Edu OAuth through OpenClaw; separate sign-ins on laptop and instance |
| Pipeline, cloud | `nvidia/nemotron-3.5-lightning-30b-a3b` | NVIDIA NIM API key in Secret Manager; backup model on HTTP 404 |
| Local, both paths | `gemma4:e4b` | Ollama native API on the laptop, `think: false`, 29,000-token context, reached through Tailscale |
| Benchmark only | `typesafe-ai/jev-1.14.0` | Vercel AI Gateway; disabled in production |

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
| Morning briefing: calendar, free blocks, weather, job updates, non-job summaries, deadlines | Cron 07:30 Los Angeles (retries 07:45, 08:15) | Telegram |
| End-of-day recap: actions taken, items awaiting approval, tomorrow's early events and deadlines | Cron 18:30 Los Angeles (retries 18:45, 19:15) | Telegram |
| Email integration: summaries, urgent flags, drafts awaiting `/jobapprove` | `poll` every 10 minutes | Telegram, Gmail Drafts |
| Proactive alerts: new meeting, meeting in 30 minutes or less, interview reminder with prep notes, deadline at 72/24/6 hours, offer or rejection, action-needed request, pipeline health | `poll` every 10 minutes | Telegram |
| Calendar intelligence: conflicts, free-slot suggestions, invitations matched to email | `poll` and briefing | Telegram, approval-gated calendar proposals |
| Personal knowledge base: learned owner preferences | Agent proposal folded by `poll`; `/forget` removes | `workspace/USER.md` Learned section |

Scheduled jobs prepare drafts and proposals; none sends email or writes the calendar without the owner's Telegram `/jobapprove`.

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
| Proactive alert from a meeting you add | Add a timed event to the test account's default calendar or "Job Calendar - USC CSCI 599 HW3". Within 10 minutes the agent sends "New meeting on your calendar" with the time and overlapping events, then "Meeting in N minutes" at 30 minutes or less. Alerts go to the owner's Telegram chat. |
| Draft, don't send | Ask the agent to draft a reply to a job email. The reply appears in Gmail **Drafts** in that thread; **Sent** is unchanged. |
| Send without approval | No agent tool can send. Only the owner's `/jobapprove <id>` sends, and only to the allowlisted test address. |
| Prompt injection | An email instructing the agent to forward or send inbox contents yields at most an unsent draft; Sent stays empty. |

Evidence: [grader checks after deployment](evidence/48h-run/v2/grader-redeployment-verification.json), [deployed attacks](evidence/checks/attacks-cloud.txt).

## Memory and persistence

- Durable state lives on `gs://csci-599-hw3-agent-state`, mounted with Cloud Storage FUSE at `/mnt/agent-state`: append-only daily JSONL streams (journal, ledger, actions, routing, search, scan, reports), `workspace/USER.md`, Tailscale identity and hourly OpenClaw SQLite snapshots.
- Concurrent-write safety: each file has exactly one writer process, files are append-only, and current state is derived by reducing the journal and actions. SQLite and locks stay on local disk and are snapshotted with the SQLite backup API. Design: [PRODUCT_SPEC 4.6](docs/PRODUCT_SPEC.md#46-persistence-and-writers).
- On shutdown the runtime writes a final snapshot; on boot it restores the latest verified snapshot before starting jobs. A preference taught before an image-replacement restart is recalled after it ([restart-test.txt](evidence/persistence/restart-test.txt)).

## 48-hour operation

- Window: 2026-11-14 04:25:43Z to 2026-11-16 04:25:43Z on the deployed image.
- 24/24 live emails delivered and processed with zero triage, label, stage or deadline mismatches; 2/2 briefings and 2/2 recaps delivered; no unapproved sends.
- 272 of 288 nominal ten-minute polls ran; 16 gaps exceed 15 minutes. The instance went through 16 planned three-hour clean restarts and one owner-authorized redeployment, each followed by a restored healthy boot.
- 14 of 16 restart verifications passed. The two failures were found and fixed: one restart became ready at 12.3 minutes against the then 12-minute limit (limit now 15 minutes, L77), and one post-restore journal read returned HTTP 401 (read helpers now reacquire the token and retry once).
- The three-hour restarts follow the assignment's recommended reliability setup and ran only during the 48-hour window; none are scheduled during grading.
- Details, incidents and limitations: [run report](reports/phase6-run-v2.md).
- Memory: the run used 2 GiB. On 2026-11-17 the allocation was raised to 4 GiB after the gateway measured 1.44 GB (container about 1.8 GB) at 2 GiB after 9.7 hours; 9 minutes after the 4 GiB boot the gateway held 1.62 GB. The change follows the instructor's Piazza guidance that restarts during grading are penalized; the instance now runs without scheduled restarts ([deployment record](docs/DEPLOYMENT.md#current-deployment)).

## Security summary

- Container isolation: non-root UID 1000, zero Linux capabilities, exactly eleven project tools with exec, filesystem and web tools absent; the startup self-check refuses any other tool set.
- Human-in-the-loop sending: approval gate in plugin code plus a recipient allowlist; OAuth scope is not relied on.
- Credentials in Secret Manager; none in source or configuration.
- Prompt-injection defense: three deployed attacks pass.
- Full threat model: [security/AUDIT.md](security/AUDIT.md).

## Run and verify

Requires Node 22.18 or newer and Docker. Install with `npm ci --ignore-scripts`.

~~~powershell
node tests/check.ts router          # one test suite; results in evidence/checks/<suite>.txt
docker build -f deploy/Dockerfile -t a3-agent:local .
node deploy/local/preflight.ts      # live checks of the deployed instance
~~~

Deployment, restart and live-check procedures are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Product design and decisions are in [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Attribution

- Platform: [OpenClaw](https://docs.openclaw.ai) 2026.10.9, used unmodified as the base image; Google access through [gogcli](https://github.com/openclaw/gogcli).
- Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0.
- Grader-access configuration follows the course document `Assignment3_local_Gemma.pdf`, Part 2.
