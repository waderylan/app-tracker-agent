# Scope

This file holds the plan and its status. Product behavior is in `docs/PRODUCT_SPEC.md`, simulator behavior in `docs/SIMULATOR_SPEC.md`, the persona in `docs/PERSONA.md`, and the assignment text in `docs/assignment/`. Items here point to those files and do not restate them.

## Deadline

Assignment 3 is due Tuesday 2026-11-17 on Brightspace (submission time of day not stated in the assignment files). Late policy: two grace days across all assignments, then a 30% penalty (`docs/assignment/Assignment_3_Description.md` 7.3).

## Rules

This file can grow. Changes follow `AGENTS.md` "Changing scope".

- An item enters this file only if it traces to a rubric line or a spec ID.
- Adding scope requires naming the Cut order entry it replaces.
- Status is `done` only when the evidence path exists and its check printed PASS. Values: not started, in progress, blocked, done.
- A phase closes at its gate files.

## Rubric

Rubric lines and weights: `docs/assignment/Assignment_3_Description.md` section 7. Requirement-to-section mapping: `docs/PRODUCT_SPEC.md` section 2.

| Rubric line | Weight | Deliverable | Evidence | Status |
| --- | --- | --- | --- | --- |
| Hybrid LLM routing | 20% | `router/`, `pipeline/`, `deploy/`, `reports/performance-comparison.md` | `evidence/routing/` | in progress |
| Proactive features | 15% | `pipeline/` | `evidence/48h-run/`, `evidence/demo/` | in progress |
| Security implementation and audit | 15% | `security/AUDIT.md`, `plugin/`, `deploy/`, `tests/` | `evidence/isolation/`, `evidence/checks/` | in progress |
| Skill integration and agent utility | 15% | `skills/`, `plugin/` | `evidence/demo/` | in progress |
| Memory, personalization, scheduling | 15% | `workspace/`, `pipeline/`, `deploy/` | `evidence/persistence/`, `evidence/48h-run/` | in progress |
| Code quality, documentation, demo | 10% | `README.md`, `PROCESS_LOG.md` (owner), `tests/`, local Gemma video (PRODUCT_SPEC L58, 11.5) | `evidence/checks/`, `evidence/demo/` | in progress |
| Advanced integration | 10% | `skills/job-tracker/` | `evidence/demo/` | in progress |

## Minimum slice

The smallest build that earns every rubric line. It is defined by exclusion: everything in Cut order is outside it, and the simulator first-pass targets are `docs/SIMULATOR_SPEC.md` 4.2. Classification in the minimum slice uses NIM; the Jev live path (`docs/PRODUCT_SPEC.md` 5.10) is a layer on top of it.

## Phases

Item columns: ID, item, rubric line, spec reference, evidence path, status, attended (needs the owner present). The spec reference is the definition; the item adds nothing to it.

### Phase 0: Spikes

Gate: every `evidence/checks/s0-*.txt` below exists, and the Appendix A rows named by the items are V or false in `docs/PRODUCT_SPEC.md`.

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P0-1 | Local OpenClaw rig with a recording stub model: tool policy, effective-tool-list mechanism, plugin install path | Security | 8.2, 10.2; F2, F3, F43, F49, F51; A24 | `evidence/checks/s0-1-tool-policy.txt` | done | no |
| P0-2 | Skills and workspace files in the prompt with `read` denied; command handler context; native commands for non-owners; workspace path | Security, Skills, Memory | 8.2, 8.4, 9.1; F7, F21, F47, F72, F73 | `evidence/checks/s0-2-prompt-command.txt` | done | no |
| P0-3 | Telegram: command sender ID, `allowFrom`, Bot API send while the gateway polls | Security | 8.4, 8.8; F21, F22 | `evidence/checks/s0-3-telegram.txt` | in progress | yes |
| P0-4 | Google: `gog` JSON shapes, Gmail import fields | Skills, Proactive | 8.3; F36, F37, F39, F40 | `evidence/checks/s0-4-google.txt` | in progress | yes |
| P0-5 | Model APIs: NIM IDs and 404 backup, Gemma controls, `ollama ps`, one Tavily call, Jev request and response shape, pricing, billing behavior | Routing, Skills | 5.2, 5.9, 5.10, 10.5; F60, F70, F71 | `evidence/routing/s0-5-models.txt` | done | yes |
| P0-6 | ClawHub login and `publish --dry-run` | Advanced | 10.7; F44 | `evidence/checks/s0-6-clawhub.txt` | blocked | yes |

### Phase 1: Skeleton

Gate: `evidence/checks/core.txt`, `contracts.txt`, `evidence/isolation/startup-report-local.json`, `startup-report-cloud.json`, `evidence/routing/first-gemma-call.json`, `evidence/persistence/snapshot-restore-local.txt`.

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P1-1 | Stack, check runner, enums, clock, JSONL store, file contracts | Docs | 4.5, 4.6, 4.10, 6.9 | `evidence/checks/core.txt`, `contracts.txt` | done | no |
| P1-2 | OpenClaw config template and static validator; runtime config loader; `.env.example` | Security | 8.2, 8.3, 8.8, 9.2 | `evidence/checks/config.txt` | done | no |
| P1-3 | Plugin skeleton with stub tools and commands | Skills | 10.2, 10.3 | `evidence/checks/plugin-load.txt` | done | no |
| P1-4 | Image and boot script | Security | 4.7, 4.9, 4.10 | `evidence/checks/boot-local.txt` | done | no |
| P1-5 | Boot self-check and startup isolation report | Security | 8.1, 8.2 | `evidence/isolation/startup-report-local.json` | done | no |
| P1-6 | SQLite snapshot and restore; boot-ID log export; SIGTERM flush | Memory, Routing | 4.6, 12.3 | `evidence/persistence/snapshot-restore-local.txt` | done | no |
| P1-7 | Telegram sender with a file sink for tests | Proactive | 4.4 | `evidence/checks/telegram-sink.txt` | done | no |
| P1-8 | First cloud deploy and the cloud probes | Routing, Security, Memory | 4.7, 4.8, 8.9; F55, F57, F67, F68, F69 | `evidence/isolation/startup-report-cloud.json`, `evidence/routing/first-gemma-call.json`, `evidence/persistence/bucket-config.txt` | done | yes |

### Phase 2: Pipeline core

Gate: `evidence/checks/poll-fixture.txt`, `evidence/routing/ratelimit-sim.jsonl`, `evidence/checks/canary-scan.txt`.

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P2-1 | Transition table, reducer, ghost timer | Memory | 6.1, 6.5 | `evidence/checks/transitions.txt`, `reducer.txt` | done | no |
| P2-2 | Regex redaction and source-bound restore | Security | 7.2 | `evidence/checks/redaction.txt` | done | no |
| P2-3 | Linking and dedupe | Proactive | 6.6 | `evidence/checks/linking.txt` | done | no |
| P2-4 | Router: model clients, routing policy, routing log, flag, canary scan | Routing | 5.1-5.8, 7.4 | `evidence/routing/ratelimit-sim.jsonl`, `evidence/checks/router.txt`, `canary-scan.txt` | done | no |
| P2-5 | Model tasks: triage, summary, NIM classification and deadlines, Gemma provisional fallback, extraction with escalation | Routing | 5.3-5.5 | `evidence/checks/model-tasks.txt` | done | no |
| P2-6 | Mail and calendar sources: fixture and `gog` adapters | Skills | 4.3, 6.9 | `evidence/checks/sources.txt` | done | no |
| P2-7 | `poll`: lock, ledger states, retries, summary, action and KB fold | Proactive, Memory | 4.3, 4.6, 6.8 | `evidence/checks/poll-fixture.txt` | done | no |
| P2-8 | Calendar snapshot, invite matching, proposals for email-only invites | Proactive | 3.7, 6.7 | `evidence/checks/calendar-match.txt` | done | no |
| P2-9 | Jev live path: client, escalation, calibration check, gate switch, fallback chain (cut candidate) | Routing | 5.10 | `evidence/checks/jev.txt` | done | no |

### Phase 3: Agent surface

Gate: `evidence/checks/approval-gate.txt`, `security.txt`, `evidence/isolation/selfcheck-negative.txt`, `evidence/demo/local-tool-transcript.md`.

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P3-1 | `jobs_list`, `jobs_get`, `jobs_stats` | Skills | 10.3 | `evidence/checks/tools-jobs.txt` | done | no |
| P3-2 | `email_list`, `email_get` | Skills, Security | 3.6, 10.3, 10.4 | `evidence/checks/tools-email-read.txt` | done | no |
| P3-3 | `email_draft` | Skills, Security | 3.6, 7.2, 8.4 | `evidence/checks/tools-email-draft.txt` | done | no |
| P3-4 | `/approve`, `/reject`, `/pending` | Security | 8.4 | `evidence/checks/approval-gate.txt` | done | no |
| P3-5 | `calendar_list`, `calendar_propose`, approve-create | Skills | 3.7 | `evidence/checks/tools-calendar.txt` | done | no |
| P3-6 | `kb_propose`, `/forget`, `/jobstatus` | Memory | 9.3 | `evidence/checks/tools-kb.txt` | done | no |
| P3-7 | `weather_forecast` and `research_search` with their clients | Skills, Proactive | 10.5, 10.6 | `evidence/checks/tools-weather.txt`, `tools-search.txt` | done | no |
| P3-8 | Five SKILL.md files; workspace files | Skills, Memory | 9.1, 10.1 | `evidence/demo/local-tool-transcript.md` | done | no |
| P3-9 | Security suite | Security | 8.7, 11.3 | `evidence/checks/security.txt`, `evidence/isolation/selfcheck-negative.txt` | done | no |

P3-9 controls, pinned runtime and the source-matched IT-1 follow-up pass. The original failure remains in reports/routing-eval-50.md; its fixed development regression is reports/routing-eval-50-fixed.md. The Phase 3 gate now passes. Full held-out model qualification and attended real-account approval/write checks remain separate.

### Phase 4: Proactive

Gate: `evidence/checks/replay-day.txt`, `evidence/demo/replay-briefing.txt`, `evidence/demo/replay-recap.txt`.

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P4-1 | Alert evaluator | Proactive | 3.5 | `evidence/checks/alerts.txt` | done | no |
| P4-2 | Schedule gaps and conflicts | Proactive | 3.3 | `evidence/checks/gaps.txt` | done | no |
| P4-3 | `briefing` job | Proactive | 3.3 | `evidence/demo/replay-briefing.txt` | done | no |
| P4-4 | `recap` job | Proactive | 3.4 | `evidence/demo/replay-recap.txt` | done | no |
| P4-5 | Cron registration; heartbeat and dreaming verified off | Memory | 4.4, 4.9 | `evidence/checks/cron-boot.txt` | done | no |
| P4-6 | Replay-day check | Proactive | 4.5, 11.2 | `evidence/checks/replay-day.txt` | done | no |
| P4-7 | Prep notes in `poll` (cut candidate) | Proactive | 10.5 | `evidence/checks/prep.txt` | done | no |
| P4-8 | Scheduled follow-up drafts (cut candidate) | Proactive | 3.6 | `evidence/checks/followups.txt` | done | no |
| P4-9 | Provisional re-check (cut candidate) | Routing | 5.5 | `evidence/checks/recheck.txt` | done | no |

### Phase 5: Simulator core and benchmark

Phase 5 is complete by owner acceptance under PRODUCT_SPEC L57. P5-1 through P5-8 are done. The existing measurements and disclosed limitations are accepted; no further model runs are required. [EVALUATION.md](EVALUATION.md) presents the results.

Completion record: `evidence/checks/phase5-owner-acceptance-2026-11-07.json`. Original automated gate evidence remains in `evidence/checks/simulator.txt`, `sim-validate.txt`, `evidence/routing/benchmark-test.json` and `reports/performance-comparison.md`; its historical outcome is preserved.

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P5-1 | Planner: world, funnel, minimums, showcase window, noise, hard cases, injection emails, canaries | Proactive, Security | SIMULATOR_SPEC 3, 4, 6-9 | `evidence/checks/simulator.txt` | done | no |
| P5-2 | Authoring guide, blocklist, file format, validator | Proactive | SIMULATOR_SPEC 5 | `evidence/checks/sim-validate-tool.txt` | done | no |
| P5-3 | Authored live-plan emails and invitation descriptions, in batches | Proactive | SIMULATOR_SPEC 5.4 | `evidence/checks/sim-validate.txt` | done | yes (50-email review) |
| P5-4 | Corpus plan, top-up batches, split | Routing | SIMULATOR_SPEC 15 | `evidence/checks/sim-corpus.txt` | done | no |
| P5-5 | Delivery: Gmail import, invitations, background events, delivery log, reset guard | Proactive | SIMULATOR_SPEC 10, 13.2 | `evidence/checks/sim-delivery.txt`, `sim-delivery-google.json` | done | yes (first real run) |
| P5-6 | `advance`, `live`, `seed`, `compare` | Memory, Routing | SIMULATOR_SPEC 11, 12, 14 | `evidence/checks/sim-advance.txt` | done | no |
| P5-7 | Benchmark runner T1-T3, Jev gate and calibration, report tables | Routing | 5.6, 5.10, 11.1 (L57), 11.4 | `evidence/routing/benchmark-test.json`, `evidence/checks/phase5-owner-acceptance-2026-11-07.json` | done | yes (scored runs) |
| P5-8 | Simulator web UI (cut first) | Docs | SIMULATOR_SPEC 16 | `evidence/checks/sim-ui.txt` | done | no |

### Phase 6: Run and package

Phase 6 takes the project from the built agent to a submitted assignment. Acceptance follows PRODUCT_SPEC L51/L52, L58, sections 12.2-12.6, and the instructor setup guide in docs/assignment/. Runtime cloud acceptance requires deployment and recovery rehearsal. No setup check substitutes for the official run.

Gate: `evidence/checks/tailscale-state.txt`, `evidence/48h-run/coverage.md`, `evidence/persistence/restart-test.txt`, `evidence/routing/failover-record.json`, `evidence/routing/agent-routing-live.json`, `evidence/checks/grader-access.txt`, `evidence/demo/clawhub-install.txt`, `evidence/demo/demo.mp4`, `evidence/checks/submission-checklist.txt`, `PROCESS_LOG.md` (written by rwade), `security/AUDIT.md` and `reports/performance-comparison.md` complete.

P6-10 to P6-12 come from `docs/assignment/Assignment3_local_Gemma.pdf` and the description's submission section (PRODUCT_SPEC L58, 12.6). They are required by the assignment and displace no Cut order entry. Their decisions are locked as L60-L62.

### Run order

The assignment is due 2026-11-17. The 48-hour window must start by Friday 2026-11-13 so that the window, export, video and packaging fit. Dates in the table are the latest start of each step. Agents write a `WORK.md` brief for each item before starting it; steps marked owner need rwade present.

| Step | Latest | Items | Who | Done when |
| --- | --- | --- | --- | --- |
| 1. Decide | 11-10 | L60 private-task policy (held), L61 grader path (Serve to the gateway), L62 submission contents (video, comments, ZIP) | owner | done: locked in `docs/PRODUCT_SPEC.md` |
| 2. Build | 11-11 | P6-11 per-request routing and Cloud Logging record; P6-10 startup and config changes (non-ephemeral key, Serve, `allowTailscale`); P6-14 is done and step 4 deploys it | agents | local checks pass; `gcloud logging read` shows the five routing fields with no message text |
| 3. Tailscale admin | 11-11 | P6-10 HTTPS certificates, ACL `tcp:443` grant, key stored as `tailscale-authkey:latest` | owner | admin settings match 8.9 and 4.7 |
| 3a. Google sign-in | 11-10 | P6-1 | owner | `node deploy/local/renew-google.ts pipeline` and `simulator`; then `age` prints both under 4 days and `poll_summary` carries no auth flags. Repeat at least every 4 days (AGENTS.md "Google sign-in"). |
| 4. Deploy and freeze | 11-12 | One build and deploy of all changes (DEPLOYMENT.md "Deploy a change"); update DEPLOYMENT.md | agents with owner | running image readback matches the build; machine `a3-agent` is Connected |
| 5. Pre-run checks | 11-12 | P6-3, P6-4, P6-5, P6-6, P6-10 restart test and owner-tailnet test | agents with owner | each item's evidence file exists and prints PASS |
| 6. Rehearsal | 11-10 | P6-1, P6-2, P6-3 | agents (owner authorized the inbox inserts) | `deploy/local/seed-window.ts` seeds the history and uploads it; `run-window.ts` delivers the live drip; planned restarts every 3 hours; `reports/phase6-rehearsal.md` logs each check-in |
| 6a. Verify and repair model calls | 11-11 | P6-15 | agents | Done: implicit utility-model routing disabled (L66); final-image primary chat and jobs_stats succeed without fallback. Earlier 403 attribution is corrected in DEPLOYMENT.md. Image changes end the rehearsal (L63); a later run needs a new placement. |
| 7. 48-hour window | 11-13 at the latest | P6-7 | agents start and monitor | V2 is CLOSED at its original fixed end under explicit owner authorization; the permitted grader-announcement deployment, gaps and evidence limits are recorded in reports/phase6-run-v2.md. No replacement or extension. Remaining grading checks retain their statuses. |
| 8. Export and write-up | 11-15 | P6-7 export; P6-8 README (private-task policy), AUDIT, report; P6-13 PROCESS_LOG | agents for P6-8; owner writes P6-13 | evidence folders complete; README states the policy; `PROCESS_LOG.md` has all five sections in the owner's voice |
| 9. Rehearse and record | 11-16 | P6-9 rehearsal, then the recording (11.5, 12.2 pre-recording list) | owner | one MP4 of at most 12 minutes, device ID first, no secrets |
| 10. Package and submit | 11-17 | P6-12 | owner with agents | `evidence/checks/submission-checklist.txt` all PASS; upload confirmed in Brightspace |
| 11. Hold | after submission | P6-12 | owner | agent stays running and unchanged until regrades close; credentials rotated after grading |

| ID | Item | Rubric | Spec | Evidence | Status | Attended |
| --- | --- | --- | --- | --- | --- | --- |
| P6-1 | Timestamped setup checklist and preliminary-soak admission | Memory | 12.2; L52, L67 | `reports/phase6-run-v2.md`; `evidence/48h-run/v2/authorization.json`; `evidence/48h-run/v2/preflight-start-1794630265130.txt` | in progress (v2 technical preflight and authorized run complete; deferred admission checks remain unverified) | no |
| P6-2 | Separate three-hour restart schedule, UTC bounds and coverage summary | Memory | 12.3, 12.4; L52 | `evidence/48h-run/v2/coverage.md`; `evidence/48h-run/v2/planned-restarts.jsonl`; `reports/phase6-run-v2.md` | in progress (v2 schedule/coverage recorded; gaps and two failed full-verification attempts retained for review) | no |
| P6-3 | Cloud persistence/recovery rehearsal; local seeding and upload | Memory | 4.7, 9.5, 12.2 | `evidence/persistence/restart-test.txt`; `evidence/checks/phase6-run-v1-seed-validation.json` | done | yes |
| P6-4 | Failover; cold/warm deployed tool turns, context and thinking | Routing | 5.7, 5.9 | `evidence/routing/failover-record.json`, `agent-latency.json` | done | yes |
| P6-5 | Cloud attacks, second-account refusal and approved test writes | Security | 7.4, 8.4, 8.7, 11.3 | `evidence/checks/attacks-cloud.txt` | blocked (second Telegram identity) | yes |
| P6-6 | Standalone ClawHub package, pinned publish and fresh-install example | Advanced | 10.7 | `evidence/demo/clawhub-install.txt` | not started | yes |
| P6-7 | Frozen 48-hour live run and sanitized bounded export | Memory, Proactive | 12; L67 | `reports/phase6-run-v2.md`; `evidence/48h-run/v2/closeout.json`; v2 bounded export | in progress (final v2 operating run/export complete and owner accepted; original automated REVIEW_REQUIRED and grading limits retained) | yes |
| P6-8 | README, AUDIT, report from evidence | Docs, Security, Routing | 2, 8.6, 11.4 | `README.md`, `security/AUDIT.md`, `reports/performance-comparison.md` | in progress | no |
| P6-9 | Local Gemma video: rehearsal, then one Zoom recording of at most 12 minutes following the 16 steps | Docs | 11.5, 12.2; L58 | `evidence/demo/demo.mp4` | not started | yes |
| P6-10 | Grader access by Tailscale share: HTTPS certs, ACL `tcp:443` grant, non-ephemeral key as `tailscale-authkey:latest`, Serve to the gateway, `allowTailscale`, `allowedOrigins`, restart test, reusable invite link | Security | 4.7, 8.9; L58; F78, F79 | `evidence/checks/grader-access.txt` | in progress (configuration verified; independent shared-user test missing) | yes |
| P6-11 | Per-request routing (simple local, reasoning cloud, private local, held or cloud when Gemma is down) with Cloud Logging record, `gcloud logging read` command and README policy | Routing | 5.8; L58 | `evidence/routing/agent-routing-live.json`, `agent-routing-local.json` | done | yes |
| P6-12 | Submission package: README policy check, ZIP, grader-readiness checks, Brightspace comment block, upload, hold until regrades close | Docs, Security | 8.9, 12.6; L58 | `evidence/checks/submission-checklist.txt` | in progress | yes |
| P6-13 | `PROCESS_LOG.md` written by Rylan Wade in the owner's own voice: AI tools used, development narrative of 200-300 words, AI-generated code attribution, verification narrative, what was learned | Docs | description section 6 | `PROCESS_LOG.md` | not started | yes |
| P6-14 | Tailscale state on the durable mount: `tailscalePaths` keeps `tailscaled.state` under `/mnt/agent-state/tailscale` and the socket on local disk | Security | 4.7; L58; F79 | `evidence/checks/tailscale-state.txt` | done | no |
| P6-16 | Grader-facing checks (L75): meeting-added and 30-minute meeting alerts from the test and primary calendars; Gmail Drafts copy of `email_draft`; allowlist at approval | Proactive, Security | 3.5, 3.6, 3.7, 8.4; L75 | `evidence/checks/grader-checks-live.txt`; `evidence/48h-run/v2/grader-redeployment-verification.json` | done (deployed behavior verified; authenticated approval identities remain P6-5) | no |
| P6-15 | Primary-model chat and jobs_stats summary verified without fallback; disable unintended utility-model calls (L66); corrected 403 diagnosis in DEPLOYMENT.md | Routing | 5.8, 5.9; L58 | `evidence/checks/primary-model-turn.txt` | done | no |

Bounded repair verification is recorded in [the repair plan](reports/phase6-fix-plan.md#closeout-bounded-verification). P6-3 now has real local seeding, uploaded-bundle, restored-memory and timed recovery evidence. The owner-authorized version-one window completed with interrupted continuity under L67; its bounds and current state are in [the window record](evidence/48h-run/v1-window.json) and [run report](reports/phase6-run-v1.md). This does not mark the original deferred checks passed or establish qualifying continuous coverage. Post-v1 repairs and their checks are in [the repair review](reports/phase6-run-repairs.md).

The [remaining pre-run closeout](reports/phase6-pre-run.md) records P6-4 completion, the three deployed attacks, the P6-5 identity dependency and final fresh preflight. PRODUCT_SPEC L67 authorizes version one with its named deferred checks; this does not mark those checks passed.

Selected pre-run checks are recorded in the [live walkthrough](reports/phase6-live-walkthrough.md). They do not complete the full Phase 6 gate or start the 48-hour window.

### Left to do

Current Phase 6 item status is recorded in the table above. Named rehearsal results are in [reports/phase6-rehearsal.md](reports/phase6-rehearsal.md); post-v1 repair results and unresolved admission dependencies are in [reports/phase6-run-repairs.md](reports/phase6-run-repairs.md).

| Owner | Item | When | Notes |
| --- | --- | --- | --- |
| Agents | Seed the test inbox, upload journal and ledger, start the live drip (P6-3) | Tue 11-10, instance stopped | Owner authorized the about 450 inserts, which cannot be deleted. `seed-window.ts`, then `run-window.ts` |
| Agents | Judge the rehearsal; continue it as the window or fix, seed again and rerun (P6-1, P6-7) | Wed 11-11 | The window must start by Fri 11-13 (L63) |
| Agents | Planned restarts during the window (P6-2) | Every 3 hours | Windows task needs the owner's approval; otherwise scheduled agent prompts |
| Agents | Cloud attack runs and approval-gate checks (P6-5); failover record (P6-4, optional) | After seeding | Approved writes need the owner's `/jobapprove` |
| Agents | Coverage report and bounded export (P6-2, P6-7) | After the window | `deploy/local/coverage.ts` |
| Agents | README, AUDIT, performance report from evidence (P6-8) | After the window | |
| Agents | ZIP and its checks (P6-12) | Mon 11-16 | `deploy/local/package-submission.ts` |
| **Owner** | Keep the laptop on, plugged in, awake, no VPN | Wed afternoon to Fri evening | Ollama running |
| **Owner** | Google sign-in consent for the pipeline and simulator | By 11-13, again 11-17 | `node deploy/local/renew-google.ts pipeline` and `simulator`; both renewed 11-09 |
| **Owner** | Decide whether to install the 3-hour restart task | Before the window | `restart-schedule.ps1 -Install`; yes or no |
| **Owner** | Approve Telegram `/jobapprove` for the test sends (P6-5) | After seeding | The second Telegram account stays deferred |
| **Owner** | ClawHub login and publish (P6-6) | By 11-15 | If it fails, the fallback is three messaging platforms (decide by 11-15) |
| **Owner** | Write `PROCESS_LOG.md` (P6-13) | Before 11-16 | Fact sheet in the owner's `scratch/process-log-facts.md` of the `phase/6` worktree |
| **Owner** | Record the Zoom video (P6-9): device ID first, 16 steps, 12 minutes at most | Sun or Mon after the window | Rehearse once; renew Google sign-in first |
| **Owner** | Turn off 2-Step Verification on the test account; have the test account password ready | Before 11-17 | Goes only into the Brightspace comments |
| **Owner** | Upload the video, the Comments block (share link, agent URL, test logins) and the ZIP to Brightspace (P6-12) | Tue 11-17 | Share link is in the ignored `scratch/grader-share-link.txt` |

## Human gates

Agents prepare scripts unattended. The owner runs them in these sessions.

| Session | Phase | Items | Needs |
| --- | --- | --- | --- |
| H1 Accounts and probes | 0 | P0-3 to P0-6 | Test Gmail, second test account, test calendar; GCP project and OAuth clients; `gog` auth; Telegram bots and a second Telegram account; NIM, Tavily, and Vercel AI Gateway keys (auto top-up off, spend limit set); Ollama models; Tailscale; OpenAI OAuth on the laptop; ClawHub login |
| H2 First cloud deploy | 1 | P1-8 | Bucket, secrets, service account, Tailscale key and ACL, deploy, OAuth on the instance, pairing |
| H3 Simulator and benchmark | 5 | P5-3, P5-5, P5-7 | 50-email review, first real delivery, scored runs, Gemma size decision |
| H4 Pre-run | 6 | P6-3 to P6-6, P6-10, P6-11 | Tailscale admin (certs, ACL, key, share link); OAuth lifetime/refresh checks, stand-in refusal and approved test writes, seeding, full local-model turns, failover, recovery rehearsal, cloud attacks, pinned ClawHub install |
| H5 48-hour run | 6 | P6-1, P6-2, P6-7 | Passed preflight and preliminary soak; record UTC bounds; start live simulator and separate restart schedule |
| H6 Video and submission | 6 | P6-9, P6-12, P6-13 | PROCESS_LOG, rehearsal, recording, ZIP, Tailscale share link, test-account sign-in renewal, Brightspace upload |

## Cut order

First to go at the top. Required rubric items are never listed.

1. Simulator web UI (P5-8).
2. Jev live path (P2-9): Jev stays a benchmark column.
3. Dev/prod bot split: local runs use the Telegram file sink.
4. Corpus emails beyond the class minimums: reuse live-plan emails.
5. Scheduled follow-up drafts (P4-8).
6. Prep notes in `poll` (P4-7).
7. Provisional re-check (P4-9).
8. Calendar reschedule and cancel sync.
9. Outreach ordering by Knowledge Base role family.
10. The 1 GiB memory measurement: run at 2 GiB and state the reason.
11. The Jev benchmark column.

## Non-goals

Defined in `docs/PRODUCT_SPEC.md` 1.3 and `docs/SIMULATOR_SPEC.md` 1.

## Backlog

- Gemma span-based redaction.
- Network-capture leak test.
- Agent-turn routing hook, only if OpenClaw logs lack provider, model, latency, or failover reason.
- Separate pipeline Cloud Run Instance with its own service account.
- Narrower `gog` Calendar grant.
- Manifest `toolMetadata.<tool>.profiles` instead of `alsoAllow` names.
- News headlines in the briefing.
- Per-run bucket objects instead of per-day append files, if the append probe fails.
- Jev injection screen (`docs/PRODUCT_SPEC.md` 5.10).
