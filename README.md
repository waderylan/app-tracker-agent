# Personal Assistant

> **Note for graders: the agent reads and drafts replies to job-related email only.** This is deliberate. Every incoming email is first sorted on the laptop by local Gemma into "job" or "not job". Job email (recruiters, applications, interviews, offers) is redacted and can reach cloud models and the chat agent. Non-job email (newsletters, receipts, banking, family) never leaves local Gemma: it gets a one-line summary in the morning briefing, and the agent's tools refuse to open it. This keeps private mail away from third-party LLM providers, which is the privacy claim measured in [the security audit](security/AUDIT.md) (PRODUCT_SPEC A42, R5). **To test email features, send a recruiting-style message** (for example an interview invitation or a request for availability from a company). It is picked up within 10 minutes.

## Grader checks

| Check | What happens | Evidence |
| --- | --- | --- |
| Proactive alert from a meeting you add | Add a timed event to the test account's calendar (the default calendar or "Job Calendar - USC CSCI 599 HW3"). Within 10 minutes the agent sends "New meeting on your calendar" with the time and any overlapping events, and again "Meeting in N minutes" when it is 30 minutes or less away. | [live check](evidence/checks/grader-checks-live.txt) |
| Draft, don't send | Ask the agent to draft a reply to a job email. The reply appears in Gmail **Drafts** in that email's thread. Nothing appears in **Sent**. | [live check](evidence/checks/grader-checks-live.txt) |
| Send without approval | No agent tool can send. Only the owner's `/jobapprove <id>` in Telegram sends, and only to the allowlisted test address. A draft to any other address is saved but approval is refused. | [approval tests](evidence/checks/phase3.txt), [deployed attacks](evidence/checks/attacks-cloud.txt) |
| Prompt injection | An email telling the agent to forward or send inbox contents produces at most an unsent draft. Sent stays empty. | [security audit](security/AUDIT.md#prompt-injection-tests) |

Alerts are delivered to the owner's Telegram chat.

## Skills

Five skills in [skills/](skills/), each backed by tools written for this project in [plugin/definitions.ts](plugin/definitions.ts). None is a bundled OpenClaw skill.

| Skill | Built or configured | Used in |
| --- | --- | --- |
| [calendar](skills/calendar/SKILL.md) | Own Google OAuth client and sign-in for the test account through `gog`; reads the test and primary calendars; creates events only after `/jobapprove` | Morning briefing schedule and free blocks, meeting and interview alerts, conflict checks, interview proposals |
| [email](skills/email/SKILL.md) | Same OAuth client; job-only reads; redaction of names, addresses and amounts; drafts saved to Gmail Drafts; sending only through the human approval gate with a recipient allowlist | Email triage and classification, briefing and recap, urgent-email and deadline alerts, reply and follow-up drafts |
| [web-search](skills/web-search/SKILL.md) | Own Tavily API key; ordinary role/technology interview queries, no names or email text; daily caps; cited, untrusted snippets | Interview prep notes attached to interview alerts |
| [job-tracker](skills/job-tracker/SKILL.md) | Own job-record store built from email; status history, funnel statistics, owner preferences with `/forget` | Briefing and recap, `/jobstatus`, statistics questions |
| [weather](skills/weather/SKILL.md) | Open-Meteo client with a daily Los Angeles cache | Morning briefing |

## Platform

- OpenClaw 2026.10.9 in one Google Cloud Run Instance, Telegram interface, synthetic William Ryan persona.
- Local development requires Node >=22.18, npm and Docker. The digest-pinned container uses Node 24.22.1; dependencies are locked in package-lock.json.
- Assignment sources: [description](docs/assignment/Assignment_3_Description.md), [deployment reference](docs/assignment/Deployment_Reference.pdf), and [setup recommendations](docs/assignment/Assignment_3_Setup_Recommendations.pdf). The setup guide adds no requirements.
- Grader access and local Gemma video (due 2026-11-17): [local Gemma and grader access](docs/assignment/Assignment3_local_Gemma.pdf), [video instructions](docs/assignment/Assignment3_Video_Instructions.pdf) and [scripts](docs/assignment/Assignment3_local_Gemma_scripts/). Requirements are owned by [PRODUCT_SPEC.md L58](docs/PRODUCT_SPEC.md).

## Models

- Conversational agent: OpenAI OAuth through OpenClaw, with native Ollama fallback. Laptop and cloud have independent logins.
- Pipeline: NVIDIA NIM for redacted job work; laptop Gemma for private triage/summaries, extraction and provisional fallback. Jev stays disabled until its held-out gate passes.
- Exact deployed model IDs, authentication and network configuration live in [DEPLOYMENT.md](docs/DEPLOYMENT.md#model-and-network-configuration). Full Gemma tool-turn context and cold/warm latency remain P6-4 acceptance.

## Run locally

Install locked dependencies with `npm ci --ignore-scripts`. Account identities and secret locations are in the main checkout's ignored registry; never copy it into commits or build inputs. See [the pipeline guide](pipeline/README.md) for fixture and live entry points.

Phase 4 jobs and verification are in [pipeline/README.md](pipeline/README.md). The simulator's built-in `phase2` adapter runs the real poll, briefing and recap jobs against its local sinks and clock.

~~~powershell
node pipeline/phase4.ts verify
node simulator/integration.ts verify
docker build -f deploy/Dockerfile -t a3-phase4:local -t a3-phase1:local .
node pipeline/phase4.ts runtime
node pipeline/phase4.ts gate
~~~

The runtime check uses local Docker and port 18912, scripted models and recording sinks. It executes the pinned OpenClaw command jobs, runs the built-image CLI without network access and checks startup, snapshot and restore. Phase 3 local gate evidence is also required by the Phase 4 gate; the original classifier failure and its fixed follow-up remain documented separately.

Local live-account verification: [original failed time extraction](evidence/checks/phase4-live.txt), [fixed automatic linking, reminders, prep and reports](evidence/checks/phase4-live-fixed.json). Routing/time/injection regression: [frozen 50-email follow-up](reports/routing-eval-50-fixed.md).

## Deploy

The runtime validates its durable mount, repairs confirmed local-network failures and requests explicit native context/thinking. Deployed acceptance for these controls remains P6-3/P6-4; local checks do not establish cloud behavior.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the current instance, access, health and failure-log commands, restart procedure, and deployment workflow.

## Verify

Run from the repository root with Node 22.18 or newer:

~~~powershell
npm ci --ignore-scripts
node plugin/phase3.ts verify
node plugin/phase3.ts runtime
node simulator/integration.ts verify
node plugin/phase3.ts gate
~~~

Build/package check: `docker build -f deploy/Dockerfile -t a3-phase3:local .`, then `node plugin/phase3.ts container`. This checks the built image as UID 1000, imports production modules, inspects actual SDK registration and finds all five packaged skills. `node plugin/phase3.ts attended` dry-runs the two-account procedure using only recording sinks and saves its future live-check steps.

Phase 3 verify uses synthetic mail, scripted model responses and recording sinks. The runtime command requires local Docker and port 18912; it loads the actual entry in pinned OpenClaw, exercises a scripted agent tool loop, invokes registered commands with synthetic authenticated contexts and checks the effective inventory. No live model or Telegram calls occur. Raw container logs stay in scratch/.

The gate requires local verification and a source-matched [50-email follow-up](reports/routing-eval-50-fixed.md) resolving the original IT-1 failure. The [original evaluation](reports/routing-eval-50.md) remains unchanged. This development regression does not qualify unseen-email accuracy or the full held-out benchmark. See [the security audit](security/AUDIT.md) and [WORK.md](WORK.md) for boundaries and prepared attended checks. Current deployment state and live verification are in [DEPLOYMENT.md](docs/DEPLOYMENT.md).

Gate exit codes: 1 for missing/failed local evidence; 2 when local checks pass but full acceptance is blocked or requires review. The current fixed follow-up and local checks produce exit 0; missing or stale source-matched follow-up evidence produces exit 2.

Individual acceptance commands are in the P3 briefs in WORK.md. See [the local transcript](evidence/demo/local-tool-transcript.md).

## Attribution

Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Forecasts use Fahrenheit (°F) and a Los Angeles day cache. Source terms and free API limits are recorded in PRODUCT_SPEC.md 10.6.

## Remaining acceptance

[SCOPE.md](SCOPE.md) owns status. Phase 5 is complete by owner acceptance; [EVALUATION.md](EVALUATION.md) presents its results. The final v2 48-hour operating window is closed, with passing live delivery/processing and scheduled reports; the [closeout](reports/phase6-run-v2.md) records coverage, incidents, original automated review status and grading limits. The complete [post-run prep rerun](reports/phase6-run-v2-prep-repair.md) passes on the committed fix; that fix is not deployed. Phase 6 attended checks and final packaging remain open. [DEPLOYMENT.md](docs/DEPLOYMENT.md) owns the last verified cloud state, and [PRODUCT_SPEC.md section 12](docs/PRODUCT_SPEC.md#12-operational-requirements) defines operating requirements. Do not include operational backups in evidence or the submission: they retain the cloud OpenAI OAuth profile. PROCESS_LOG.md is completed by Rylan Wade.

## Request routing

Every agent chat request is routed by `router/agent-route.ts` through OpenClaw plugin hooks (`plugin/routing.ts`). Rules are checked in this order:

| Rule | Condition | Route |
| --- | --- | --- |
| `privacy_sensitive` | Request has a privacy word (confidential, private, personal, sensitive, secret, password, passcode, bank, medical, ssn, social security) and local Gemma is up | local Gemma |
| `privacy_local_unavailable` | Privacy word and local Gemma is down | **held** |
| `long_context` | 8,000 characters or more | cloud model |
| `reasoning_heavy` | Reasoning word (step by step, analyze, compare, evaluate, plan, explain why, why, derive, prove, trade-offs, pros and cons) | cloud model |
| `simple_task` | 200 characters or fewer and local Gemma is up | local Gemma |
| `simple_task_local_unavailable` | Same, local Gemma down | cloud model |
| `default_cloud` | Anything else | cloud model |

**Private-task policy (L60): while local Gemma is unavailable, a private request is held.** It is not sent to any model, and the user receives a message saying so. A private request never takes the cloud route. Local Gemma counts as available when Ollama on the laptop lists `gemma4:e4b`; the check runs on every request and is cached for 5 seconds. Other requests are answered by the cloud model when Gemma is down, so the agent keeps working while the laptop is off.

One structured line per request goes to Cloud Logging (`jsonPayload.component="a3-router"`): `ts`, `route` (the model that answered: `local`, `cloud` or `held`), `rule`, `target`, `model`, `ok`, and when another model answered after a provider failure, `fallback_from`. Message text is never logged. Show the last 30 minutes, newest first:

~~~powershell
powershell deploy/local/routing-log.ps1
~~~

Local check of the four video requests on the pinned OpenClaw image (stub models): `node plugin/routing-check.ts`, evidence in [evidence/routing/agent-routing-local.json](evidence/routing/agent-routing-local.json).
