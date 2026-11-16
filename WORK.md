# WORK

## V2 documentation closeout: November 16, 2026

- Owner request: make all v2 run documentation current and clear; no further application fixes or deployment.
- Allowed paths: WORK.md, README.md (current status paragraph), SCOPE.md (existing status/evidence pointers only), docs/DEPLOYMENT.md, reports/phase6-run-v2*.md, evidence/checks/run-v2-docs-*. One-off documentation checks remain in scratch/run-v2-prep/.
- Acceptance: one primary closeout links measured results, exact bounds, grader-driven deployment, incidents/recovery, privacy limits and the complete post-run prep rerun. Historical preparation is labeled; current handoff states CLOSED and identifies the undeployed prep fix. Verify local links, original export hashes and unchanged run manifest; commit docs/evidence on this branch only.
- Current handoff: the final operating window is CLOSED. Use reports/phase6-run-v2.md for its result and evidence, reports/phase6-run-v2-prep-repair.md for all four post-run prep cases, and docs/DEPLOYMENT.md for deployed versus committed code. The prep fix is committed at b4c09a9 and full-set verification at 3f0ee6d; it is not deployed. Other fixes remain on hold.
- Review: PASS. The README/status pointers, final run report, historical preparation, prep remediation and deployment handoff agree. Measured results, UTC clock, grader exception, incidents/recovery, collection/privacy limits and pending deployment are explicit. [Documentation verification](evidence/checks/run-v2-docs-verification.json) checks local links, source metrics, unchanged original export hashes and the closed manifest; no live health check or application change is performed.

## Targeted post-run interview-prep repair: November 16, 2026

- Follow-up authorization: rerun the full v2 interview-prep set, including the previously successful source and any other future invitation in the frozen run context. Inventory the union of observed prep-task source IDs and nonduplicate job invitation/scheduling-update sources with future event times at run start. Execute every source with the already committed fix, real providers and actual current timestamps; retain all original artifacts. No other fixes or deployment.
- Owner requests removal of the fixed search-word vocabulary, reruns of the two affected prep sources, a report update and a commit; hold other fixes. Existing scope: P6-2, PRODUCT_SPEC 10.5. No new feature or scope item.
- Allowed paths: pipeline/src/adapters/research.ts, pipeline/src/prep.ts, plugin/definitions.ts, skills/web-search/SKILL.md, tests/phase3/tools-search.test.ts, tests/prep/, docs/PRODUCT_SPEC.md, README.md, security/AUDIT.md, WORK.md, reports/phase6-run-v2*.md, evidence/checks/run-v2-prep-*, and evidence/48h-run/v2/post-run-prep/. Private source mail and drivers remain in scratch/run-v2-prep/.
- Record L76 in the owning spec first. Remove vocabulary membership checks and role-word exclusions; retain JSON schema, bounded length, contact/URL/redaction-token checks, blocked names/companies, query caps, untrusted-result handling and approval gates.
- Acceptance: ordinary interview/role vocabulary succeeds while private queries remain blocked; real existing-source query/search/note reruns record actual UTC time and source identity. Reruns are post-run remediation and never injected into the closed window, original journal or frozen export. Preserve original failed attempts, bounds and export hashes. Commit only this repair and its evidence; no unrelated fixes.
- Live diagnosis: after vocabulary removal, one source completes; the other generates a company-specific query alongside valid generic queries. Discard invalid candidates and continue when two remain, using the existing retry limit otherwise. Add a focused prep regression and rerun only the remaining source; preserve both diagnostic attempts.

## V2 grader-announcement redeployment: owner authorization November 14, 2026 UTC

- Request: deploy the two commits from phase/6-grader-checks (4317a38, afe5248) because graders released new checks after v2 started. The owner explicitly permits this redeployment within the same v2 window. Preserve the actual start, fixed end, simulator identity, delivery receipts, journal, learned memory and completed work; no replacement, reseed, clock extension, merge or push.
- Existing scope: P6-16 and P6-1/P6-2/P6-7. Allowed paths: the supplied grader-checks commit paths, deploy/local/, tests/cloud/, docs/PRODUCT_SPEC.md, docs/DEPLOYMENT.md, WORK.md, SCOPE.md, reports/phase6-run-v2*.md, evidence/48h-run/v2/, evidence/checks/run-v2-*. Private build, configuration, credentials and original logs remain under scratch/.
- Integrate on this branch without touching main. Preserve L74 run-health reporting; resolve the supplied branch's independent L74 collision as L75 for grader behavior, updating its references.
- Acceptance: relevant checks; immutable published image and actual running source; renewed compose-capable grant loaded without another consent; validated shutdown snapshot/new restored boot; resumed production poll; restored state/configuration; deployed meeting alerts and threaded Gmail draft checks with no send or fabricated approval. Remove only created test artifacts.
- Serialize deployment with recovery controls, keep simulator receipts/cursor, restore automation on the new expected digest, and preserve every failed attempt. Record the grader-announcement reason, source/image transition, UTC interruption and verification in the v2 run report; retain it in automated final closeout.
- Integration repair: include plugin/definitions.ts in allowed paths. The supplied implementation accepts draft recipients at creation, but its old tool description still says recipients must be allowlisted. Align that description with L75 so the agent is not instructed to refuse the newly supported grader request; approval enforcement remains unchanged.
- Review: PASS, 2026-11-14T07:20:35.590Z. New image/source, grant import, validated snapshot/restore, resumed poll, preflight and preserved configuration/memory pass. Real scheduled polls deliver both primary-calendar meeting alerts once, then repeat neither; deployed Gmail review drafts save in-thread, and the unlisted-recipient guard refuses. Sent remains one before/after. Created meeting and drafts are removed. The first test wrongly assumed the allowlisted test account was unlisted; its FAIL and corrected PASS remain separate. No authenticated approval, send, main change, merge, push or clock reset. See evidence/48h-run/v2/grader-redeployment-verification.json and reports/phase6-run-v2.md.

## V2 single-window operation: owner authorization November 14, 2026 UTC

- Request: start and monitor the real graded v2 window unattended through its scheduled end, export, verification and closeout. Use this branch, existing seed, placement and delivery identity. Commit here; never merge or push.
- Scope: P6-1/P6-2/P6-7, PRODUCT_SPEC 12.2–12.4. Allowed paths: deploy/local/, tests/cloud/, WORK.md, docs/DEPLOYMENT.md, reports/phase6-run-v2*.md, evidence/48h-run/v2/, evidence/checks/run-v2-*. Private originals and drivers remain under scratch/.
- The latest owner instruction supersedes older admission and replacement-window rules for v2. Missing human checks remain unverified. Application approval gates remain enforced. Interactive consent is skipped and recorded when unavailable.
- Preserve one actual UTC start and its scheduled start + 48-hour end. Repairs, failures and restarts continue the same run; no reseed, reset, backdating, extension or replacement window. Preserve all original failures, recovery evidence and completed deliveries.
- V2-D acceptance: fresh unattended preflight, explicit authorization separate from grading admission, durable hidden monitoring/restart/resumption/closeout tasks and executable clock/delivery/recovery checks before live start.
- V2-E acceptance: actual recorded bounds, autonomous same-window recovery, all observations and incidents preserved; bounded sanitized export, source verification, coverage and accurate closeout committed after the scheduled end. Physical availability remains observed, not guaranteed.
- Assumptions: retain existing 2026-11-14T04:00:00Z scenario placement even if operation starts later; record that lateness. Retain deployed model policy unless a diagnosed operational failure requires a documented repair.
- V2-D review: PASS. Setup/start preflights and restored-state checks pass, primary pipeline inference recovers, hidden scheduler execution returns zero, and live simulator cursor advances. Actual start/end and immutable identity/history baseline are saved. Clock-reset, export-boundary, sanitization, stale-lock and recovery regressions pass. Human admission remains false under the separate owner authorization.
- V2-E review: CLOSED at the original November 16 04:25:43.943 UTC cutoff; automated closeout completes at 04:26:44.912 UTC and is committed. Live processing and scheduled report delivery pass; original export remains REVIEW_REQUIRED. Full-set post-run prep verification is separate from the closed run. See reports/phase6-run-v2.md for results, incidents and remaining grading limits.
- Logging repair review: PASS. Mirror errors and simulator exits now retain private diagnostics and sanitized transport receipts. The first local reload guard refuses before any process stop because parent creation precedes child launch; the corrected child identity/creation check permits only the recorded worker tree. Local reload preserves the actual clock, simulator identity and all 422 completed history receipts; cursor recovery is verified in evidence/48h-run/v2/local-logging-reload.json. Cloud configuration is unchanged.
- Failure-retention review: PASS. A real failing native child preserves stdout/stderr in private diagnostics while shared errors exclude those values. The real hidden supervisor launcher returns zero and creates separate private stdout/stderr files. Scheduler, source-health and cursor observations remain independent of the chat.
- Owner health-reporting clarification: PRODUCT_SPEC L74. Extend allowed docs to docs/PRODUCT_SPEC.md for that requested decision. In deploy/local/ and tests/cloud/, distinguish observed prep-output rejection from operational pipeline failure, and retain individual failed calls and feature degradation in monitoring and closeout. No test-email special cases, application validation changes, cloud deployment or run-clock changes.
- L74 review: PASS. A real scheduled observation reports pipeline HEALTHY and feature DEGRADED, retaining both failed prep responses. Regression checks verify that a genuine readiness failure, classification error, timeout or missing attribution retains attention status. Closeout exports per-task rejected attempts separately from operational results. No application or run-bound change.
- November 15 monitoring repair: a post-restore journal read returned HTTP 401 after cloud recovery had passed. Reacquire the short-lived gcloud access token once on a read-only 401, retry once, and retain the final status; do not retry 403 or change consent, permissions, deadlines or run bounds. Apply to monitoring, post-restore journal reads and export reads within the existing allowed paths.
- Monitoring repair review: PASS. Cloud regression checks prove one 401 renewal/retry, reuse of the refreshed token, no 403 retry, and failure retained after repeated 401. Scheduled monitoring is healthy on the unchanged deployed image. The original 04:57 health timeout and 14:01 journal 401 remain failed; subsequent observations and the 17:04 full recovery pass. Token expiry is suspected, not established; the live 401 was not replayed.

## V2 preparation: owner authorization November 13, 2026

- Request: reseed the simulator and autonomously prepare the next 48-hour run using the prior handoffs. Branch phase/6-run-v2-prepare starts from merged/deployed main 33115e1. Preserve all completed v1 and repair/deployment evidence.
- Existing scope: P6-1/P6-2/P6-3/P6-7, PRODUCT_SPEC 9.5/12.2/12.3 and SIMULATOR_SPEC 11/12/13. Keep November 13 20:00 Pacific placement unless actual readiness requires a later placement. Preparation does not fabricate attended admission or start the operating clock.
- Allowed paths: deploy/local/, simulator/src/delivery.ts, tests/cloud/, tests/sim-delivery/, docs/DEPLOYMENT.md, WORK.md, evidence/48h-run/v2/, evidence/checks/run-v2-*, reports/phase6-run-v2-preparation.md. Private drivers/configuration/backups/logs stay under scratch/. No PROCESS_LOG edits, permanent mailbox deletion, secret disclosures, unrelated application changes, main changes, push or merge.
- V2-A: preserve genuine completed mail discovery/ledger receipts while rebuilding the scenario journal; refuse incomplete/claimed work and verify old records cannot reappear from copied receipts. Preserve owner memory and approval boundaries.
- V2-B: fresh seed at the intended placement, archived cloud journals, isolated source reconciliation, restored runtime/image/memory, natural zero-backlog poll and full preflight. Original failure receipts remain.
- V2-C: reversible Windows readiness, existing scheduler/process audit, hidden v2 monitor/restart/start launchers prepared behind admission guards, frozen configuration and explicit remaining attended checks. No live start without actual admission.
- Acceptance: evidence records real source isolation, seed completion, cloud recovery and state, Windows checks and scheduled-task readback. Mark technical readiness separately from full admission.
- Import recovery: the initial seed stops at 415/422 imports with documented gog rate-limit exit 7; no classifications or cloud upload occur. Preserve this FAIL, pace real metadata discovery, and add exact Message-ID readback so a resumed unknown import outcome cannot create a second physical message. Calendar cleanup is backed up and scoped to prior simulator markers; unrelated events remain.
- Focus update: the owner narrowed immediate work to getting seeding working and completed. Stop unrelated preparation investigations; retain existing guards and pending attended checks.
- Primary NIM diagnosis: repeated real Lightning timeouts and an independent 60-second timeout; the configured backup completes the same-source classification in 672 ms. Local seed only uses the existing backup through an ignored process-specific environment. Cloud bindings and the HTTP-404 backup policy are not changed. Retain actual reported model identity, old provisional rows and failed attempts.
- Interruption recovery: verified the old worker was dead, backed up the local journal/leases, requeued one interrupted claim, and reclaimed its poll and simulator leases. The first backup restart exposed the second stale lease and remains FAIL; the final resume progresses on genuine model calls.
- Review: seeding PASS. 422 messages, 105 correctly isolated history records, nine uploaded files byte-verified, restored pinned image/memory/configuration and public readiness. Further window-preflight follow-up remains separate. The immediate seeding request is complete; the full admission flag and operating clock remain unset. Actual failure/recovery/model-choice evidence is retained. See reports/phase6-run-v2-preparation.md.

## P6-16 grader-facing checks: owner request November 13, 2026

- Owner request: support the grader announcement's checks (a meeting added straight to the calendar triggers a proactive alert; draft replies appear in Gmail Drafts with nothing in Sent; no send without approval). Alert on every meeting when it is added and 30 minutes before. Keep agent email access job-only and state why in the README. Add the checks to the demo plan. Decision L75; branch `phase/6-grader-checks`.
- Built: meeting-added and meeting alerts for every timed event (`pipeline/src/alerts.ts`), with a silent baseline on first read; calendar reads cover the test and primary calendars (`pipeline/src/adapters/sources.ts`); `email_draft` saves a Gmail draft in the source thread through `gog --gmail-no-send` and approval, rejection and supersession delete it (`plugin/actions.ts`, `plugin/commands.ts`, `plugin/writes.ts`); allowlist checked at approval only.
- Google consent and loaded cloud grant: see docs/DEPLOYMENT.md's v2 deployment checkpoint. The existing compose-capable consent was exported and stored without another interactive sign-in.
- Checks: [live run against the test account](evidence/checks/grader-checks-live.txt) PASS (8 of 8); unit suites alerts, sources, phase3, plugin, contracts, poll-fixture PASS. `sim-corpus` fails identically on main and is unrelated.
- Deployment and deployed behavioral checks are complete under the v2 redeployment brief above. Scheduled follow-up drafts remain outside the Gmail mirroring behavior. Proposed Backlog items: none.

## Merged-main deployment: owner authorization November 13, 2026

- Request: merge phase/6-run-repairs into main, deploy the merged source to the existing Google Cloud instance, and verify success. No new run, inbox cleanup, simulator delivery or attended identity test is authorized by this step.
- Allowed paths: docs/DEPLOYMENT.md, WORK.md and evidence/checks/main-deploy-*. Deployment drivers and private configuration/build output stay under scratch/main-deploy/.
- Acceptance: actual immutable image matches the merged source build; runtime bindings and learned memory are preserved; new boot loads the renewed Google grant; fresh readiness, source checks, production polling, model inference, tools/jobs and Telegram verification pass. Preserve earlier repair and v1 receipts.
- Review: PASS. Main fast-forwarded to 82164d7; its image, renewed Google grant and all stage checks are verified in evidence/checks/main-deploy-verification.json. No new run was started; historical-source/attended admission dependencies remain. Deployment documentation and sanitized evidence are committed on main after verification.

## Post-v1 repairs: owner authorization November 13, 2026

- Owner requests prior-agent merge/push, a new worktree from main, implementation of the consolidated repair inventory with one commit per group, and Google consent URLs as the last step. Main fast-forward/push is complete at ab438e6. Work branch: phase/6-run-repairs. This branch was subsequently merged into main under the deployment authorization above.
- Scope-change plan accepted by the implementation request: L68-L73 in the owning report, statistics, dedupe, recovery and simulator sections. Existing P6-2/P6-3/P6-7/P6-8/P6-9 and P5-8 cover these repairs. No new platform verification claim. Existing owner-attended identities, approvals, publication, process log and recording stay attended.
- R1 outreach/status: pipeline/src/core/reducer.ts, tests/reducer/, evidence/checks/run-repairs-*. Acceptance: fresh outreach and legacy null-status projection are correct without replacing explicit status history.
- R1 review: run-repairs-outreach.txt PASS; fresh and legacy outreach retain Applied status and explicit corrections.
- R2 reports/statistics: pipeline/src/reports.ts, views.ts, plugin tools/schema, skills/job-tracker/, workspace/SOUL.md, tests/recap/, briefing/, tools-jobs/, evidence/checks/run-repairs-*. Acceptance: seeded history is excluded from daily activity; all-time default and Pacific date bounds are explicit.
- R2 review: run-repairs-recap/statistics/briefing evidence PASS; old receipts and seeded imports excluded while current inventory remains visible.
- R3 dedupe/scenario: pipeline/src/core/linking.ts and mail metadata producers/contracts, simulator planner/validation and authoring data only when required, tests/linking/, sim-validate/, simulator/, evidence/checks/run-repairs-*. Acceptance: distinct messages survive; identical bodies dedupe; showcase history is chronological; v1 records are reconciled read-only.
- R3 review: dedupe, chronology and 452 authored-email validation PASS. Saved v1 provenance joins all 108 planned applications to records with no splits; 81 additional tracker records remain explicitly unmatched legacy history. No records deleted or inbox changes.
- R4 recovery/monitoring: deploy/local/, tests/cloud/, evidence/checks/run-repairs-*. Acceptance: real hung subprocess terminates, recovery deadline holds, failed follow-up has fresh attempt-bound proof, all window dates and empty hours included; v1 artifacts remain unchanged.
- R4 review: cloud regression suite PASS; real hung process and descendant terminated. Corrected saved-data coverage has 259 polls/289 nominal slots, 49 UTC hour rows, 12 receipt-matched scheduled boots, one late scheduled association, two automatic network replacements and one unclassified boot (manual cause retained in original audit). No live recovery or deployment claimed.
- R5 laptop readiness: deploy/local/, tests/cloud/, docs/DEPLOYMENT.md, evidence/checks/run-repairs-*. Acceptance: saved settings, readiness diagnostics, hidden keep-awake and exact process/cursor checks; no Windows reboot or signout during this task.
- R5 review: real Prepare/Hold/Restore dry-run PASS; settings restored, hidden hold process verified alive. Readback: AC connected, sleep/hibernate AC 0, no pending reboot. Supervisor lease rejects duplicate workers for one placement. No reboot, update-policy change, simulator start or signout performed.
- R6 prep/provider/latency: pipeline/src/prep.ts, writing.ts, router/ diagnostics if reproduced, existing related tests, evidence/checks/run-repairs-*, reports/phase6-run-repairs.md. Reproduce from saved data; no speculative provider/model tuning, no fabricated identity or alias equivalence.
- R6 review: prep regression PASS; rejected query set regenerates once before search, with privacy validator unchanged. Router HTTP fixtures verify requested/reported identity diagnostics and retained failure reasons. Historical startup/provider causes and browser latency remain unproven; no speculative model/context changes.
- R7 local viewer: simulator/src/ui.ts, simulator/ui/, simulator/src/cli.ts, tests/sim-ui/, simulator/README.md, reports/phase6-demo-plan.md, evidence/checks/run-repairs-*. Acceptance: exact-source receipt trace, explicit freshness/missing stages, loopback read-only mode, no account writes or second simulator.
- R7 review: saved-export viewer serves exact-source and same-run model/calendar/alert receipts, refuses POST and reports observation age; uses no delivery engine or account credentials. HTTP/write-refusal checks pass. Automatic approval review blocked the Edge screenshot launch; visual QA is unverified. Existing styling preserved; landing-page frontend skill excludes this product dashboard.
- R4/R2 follow-up review: integration exposed no failures; seeded timer/status rows now also carry provenance, including null-source seed transitions. Real SDK readback reproduced Python SRE mismatch from inherited paths; helper environment isolation corrected it. Future --run v2 uses separate manifest, snapshots of learned-memory hash, receipts and task names; no new run admitted or seeded.
- R8 local verification: broader integration PASS; latest targeted helper/run-layout checks PASS. Preflight now checks consent age before live probes and bounds local/network calls. Token cleanup verifies its absolute temporary directory. Owner paused after image-update submission; local watcher/server stopped, cloud boot completed during pause. Resume readback at 18:53Z verifies repaired digest and both public probes; source/recovery verification continues.
- R4 live rehearsal: first attempt retained as FAIL at the original 12-minute limit; the restored boot became healthy 18.6 seconds later. Startup timeline measures gateway startup and OAuth-probe delays; provider internals remain unknown. Added time bounds to new-boot health log lookup and honor explicit INSTANCE_STOPPED/IMMEDIATE_RETRY start advice instead of a blind 30-second wait. Retest uses the changed helper and preserves the first failure.
- R8 admission review: fresh broad-statistics agent turn calls jobs_stats with empty arguments and returns unfiltered complete categories. New attempt manifests explicitly block start/restart while full attended admission proof is missing; technical readiness alone cannot waive it. The prior ignored simulator target config is copied locally for preparation only, with no inbox/calendar writes.
- R3 provenance follow-up: source reconciliation also detects target records containing sources from older runs. The saved v1 catalogue has mixed target histories, not only unmatched extra records. New seed preparation saves provenance and refuses mixed/split/merged identities before technical admission. No inbox data was changed; a clean dataset or explicitly authorized cleanup remains required.
- R8 final review: controlled recovery, resumed production poll, all preflight checks and restored-state verification PASS on the repaired image; exact source readback and unfiltered agent statistics PASS. The initial timeout remains FAIL. V2 is prepared as SETUP, unseeded/unadmitted, with no new schedule. Scenario provenance blocks mixed history; identity/publication/demo/process-log/submission dependencies remain. Google consent launch is the last action after commit/integrity checks.
- R8 closeout: WORK.md, SCOPE.md existing status pointers, docs/DEPLOYMENT.md, reports/phase6-run-repairs.md, reports/phase6-run-v1.md, evidence/checks/run-repairs-*. Run relevant integration checks, preserve v1 integrity, report attended/unresolved requirements. Final action launches pipeline and simulator Google consent; no live deployment/preflight before consent freshness allows it. Leave PROCESS_LOG.md untouched.


## V1 03:00 closeout and project handoff: November 13, 2026

- Owner explicitly requests a 03:00 Pacific event after the operating window, a consolidated account of all observations/successes/failures/repairs and tonight's discussion, and a handoff usable as the next project prompt. Earlier owner instruction requires an independent whole-run audit before repairs.
- This item creates reporting automation and evidence only. Allowed paths: WORK.md; reports/phase6-run-v1-summary.md and its audit brief; docs/DEPLOYMENT.md for the reporting-task handoff; evidence/48h-run/v1-final* and v1-export/; evidence/checks/phase6-run-v1-closeout*; ignored scratch/run-v1/ one-off drivers, audit-input snapshot and private logs. No assistant/runtime/model/configuration fix, Google/Telegram write, run-clock reset, seed, merge, push or owner PROCESS_LOG edit.
- Schedule target: Friday 2026-11-13 03:00 America/Los_Angeles (11:00Z), after the original 10:09:45Z target. Use a windowless one-shot Windows task, keep the four existing run tasks unchanged, and prove a harmless early invocation plus a fresh read-only CLI capability check before claiming the job is ready.
- Finalization must read all Pacific journal dates touched by the actual window, preserve failures, paginate Cloud Logging and record incomplete downloads. A completed 48-hour elapsed span never auto-passes uninterrupted-operation grading. New independent CLI session reads sanitized local evidence/source only and returns the consolidated audit/handoff; no fixes are authorized by that task.
- Review: comprehensive [draft handoff](reports/phase6-run-v1-summary.md) and [independent review brief](reports/phase6-run-v1-closeout-brief.md) are prepared. Fresh read-only CLI capability passes; [cloud readers](evidence/checks/phase6-run-v1-closeout-readers.json) verify Google ages, all three journal dates, generation-pinned parsing, paginated native-log access and the frozen running image without inference or account writes. The hidden one-shot task is `A3-v1-closeout`; [registration/readback](evidence/checks/phase6-run-v1-closeout-schedule.json) records the real trigger and unchanged original task definitions. Its original early invocation exits zero with WAITING_NOT_DUE; the initial 45-second wait failure is retained because launch completion takes about two minutes. A separate time-comparison diagnostic found PowerShell converts a Z literal to local time; verification now compares explicit UTC instants without rescheduling. No whole-run completion/audit is claimed before the future execution.
- Completed review, November 13 17:38Z: [execution](evidence/checks/phase6-run-v1-closeout-result.json) records 03:00:01-03:07:09 Pacific and a fresh independent reviewer with native exit zero. The [summary](reports/phase6-run-v1-summary.md) now contains the completed audit, not the draft. [Morning verification](evidence/checks/phase6-run-v1-closeout-verification.json) checks all 30 manifest hashes, the report hash, three Pacific dates, actual end, all 23 live sources, zero collection errors and configured secret matches. PASS concerns closeout integrity only; continuous-run qualification is NOT_SATISFIED, Phase 6 admission remains blocked, and repairs have not started. Preserve final automatic window/events/observations/coverage/restart receipts under their existing operating brief as well as the closeout exports. Export-local Git attributes preserve raw evidence bytes. Deployment handoff now records completion; no new run, live health check, runtime change or account write is implied.

## V1 final email and nighttime reconnection: November 13, 2026 UTC

- Owner returns online. At the 07:10Z check all 23 planned live emails are delivered and processed with matching classifications. The independent 07:10:17Z production poll has Gemma/NIM healthy and zero backlog. Cloud-to-laptop tags request passes in 157 ms; image remains frozen, generation 106.
- Windows reports SleepTime 05:45:13Z and WakeTime 07:07:42Z (21:45-23:07 Pacific). Existing worker pair remains alive. The 20:45 scheduled task fails at 07:07Z in currentLearnedHash/onInstance before planned_restart_started; it never enters cloud stop/start. Exact preceding host-read timeout cause is unmeasured. Preserve the missed/failed scheduled check and laptop availability gap.
- Battery is 93%, external power disconnected. Do not turn this into an all-green power result. New checkpoint, power evidence and native source comparison saved under evidence/checks/phase6-run-v1-night-return-*.json. Current handoff updated. No code/configuration fix, extra restart, reseed, approval or clock reset; independent audit still precedes repairs.
- Audit note from static source inspection, not an observed failure yet: attempt.ts observe reads only yesterday/today journal files. This 48-hour window touches three Pacific dates at midnight; its processed-live display can then omit day-one receipts. Final source reconciliation/export must enumerate every date in the actual window, as coverage.ts already does. Do not interpret a later rolling-window count drop as lost processing. No running-helper change is made.

## V1 owner browser statistics review: November 13, 2026 UTC

- Follow-up explicit all-time prompt produces an actual jobs_stats call with empty arguments. Tool and visible reply agree on 189 tracked records, 82 active, 67 ghosted and 30.16% response rate. Status categories sum to 178, leaving eleven records unaccounted for by those categories. This gap exists in the tool data; record it for independent audit without assuming a cause or changing definitions. Evidence: evidence/checks/phase6-run-v1-browser-alltime-stats.json.

- Owner supplies browser replies with 111 applications and later /stats reporting eight. Read-only native chat history dates the 111 reply to November 10 before the current seed; it is saved conversation, not a live counter. Its old tool input used since November 9. Do not revalidate that old dataset from current state.
- The recent real jobs_stats call supplies since 2026-11-12. Its actual 702-character structured result and deterministic current recomputation agree on eight records, four active, four ghosted and 12.5% response rate. The visible bare /stats was interpreted by the model, not dispatched by a project stats command; COMMAND_NAMES has no stats entry.
- Scope ambiguity: literal 2026-11-12 is UTC midnight, while the Pacific day begins 08:00Z. The same current metric returns four records for the Pacific-day interval. Unfiltered current stats return 189 tracker records. Date filtering selects status-history changes, not necessarily new submissions. Funnel counts historical visits across stages; time_in_stage.records counts entries/visits, not unique applications. Eleven current records lack a listed status; record this observation without assuming its cause.
- Evidence: evidence/checks/phase6-run-v1-browser-stats.json. No model request, fix, scope/spec change, data rewrite, setting change or command addition. Preserve for the requested independent audit before repairs.

## V1 owner browser latency observation: November 13, 2026 UTC

- Owner reports a successful browser identity question on local Gemma taking about 43 seconds. Read-only routing inspection finds a matching-time successful gemma4:e4b local turn at 03:56:34Z: 40,011 ms, one model call. Following observed turns are 1,659 ms/one call and 4,651 ms/two calls.
- Actual Ollama log shows model loading from 19:56:16.914 to 19:56:29.271 Pacific (12,357 ms) during the slow turn. Its chat handler reports 19.26 seconds; remaining full-agent time is not attributed. This supports a first-turn loading/warm-up contribution, not a claim that all 43 seconds were model load or that every local turn takes that long.
- Evidence: evidence/checks/phase6-run-v1-browser-latency.json. No artificial benchmark/request, model/context/keep-alive change, inference retry or application fix. Preserve the observation for the requested independent audit before repairs.

## V1 evening failed restart and late recovery: November 13, 2026 UTC

- Owner requests status, then a clear explanation of the failure and cause. Existing v1 operating brief/allowed paths apply. Inspect the saved failed row, previous start failures, native resource, audit/lifecycle and power records before any recovery action.
- Resource is already ready on a later boot; no additional restart is performed. Native audits establish an initial accepted start still returning stopped, a delayed later request and eventual healthy restored boot beyond the original recovery budget. Provider reason and individual local/credential/network delays remain unestablished; no OOM attribution.
- Actual late preflight passes ten checks and fails only stale polling. After the independent next poll succeeds, retest the unchanged verifyLatestPoll against that source; Gemma/NIM healthy and zero backlog. Restored-state checks and all 22 delivered email classifications pass. Preserve both original failures. [Detailed timeline](reports/phase6-run-v1.md#november-12-evening-late-scheduled-recovery), [current checkpoint](evidence/checks/phase6-run-v1-evening-recovery-checkpoint.json).
- No code fix, limits change, redeployment, reseed, duplicate simulator or run-clock change. Handoff/evidence updated; earlier outages and admission deferrals remain. The cloud and laptop model recovered; no claim of uninterrupted 48-hour PASS. Proposed Backlog items: none.

## V1 recurring terminal popup diagnosis: November 13, 2026 UTC

- Owner reports windows opening/closing every five minutes. Existing v1 operational brief and allowed paths apply; inspect documented prior launcher correction and visibility-check limits before diagnosing. Allowed implementation: deploy/local/ credential-read/launcher correction only, with relevant evidence/checks/phase6-run-v1-popup*, handoff/report and this review. No cloud runtime, cadence, limits, simulator identity or run-clock change.
- Hypothesis: observe invokes signInAges twice through native gog processes without windowsHide, while the parent Node is detached. Reproduce the native console association/visibility before correction; then repeat the same launch and observe a real scheduled check. The earlier 500 ms top-level-window sampling does not establish whether short-lived consoles were visible.

- Diagnosis: the controlled hidden signInAges run has no visible gog console; that hypothesis is rejected. The actual scheduled observer produces native Windows Terminal show events and a PowerShell PseudoConsoleWindow show/hide interval of about 109 ms. The parent starts before its -WindowStyle Hidden argument takes effect. Earlier 500 ms project-tree visibility sampling did not cover this external Terminal host race.
- Correction: attempt-task.vbs uses the verified Windows Script Host to start the existing PowerShell/Node launcher hidden from creation and propagate its exit. Installer and all four existing task actions use wscript.exe. Non-action XML hashes match before/after for all four tasks; triggers, principals, limits and overlap remain unchanged. No worker restart, runtime/image change or run-clock change.
- Acceptance: actual observer before/after native window-event capture, launcher engine/invalid-mode checks, real observer exit zero and HEALTHY, original simulator workers/clock retained. First periodic capture misses the tick and its timing failure remains in popup-checkpoint-initial.json/popup-periodic-missed-tick.json. A longer capture covers the next natural launch through its observation marker. A separate exact task-lifecycle capture spans before launch through Task Scheduler Ready/exit zero with zero window events. All twelve native checks pass. Periodic console events after the observation marker stay in raw evidence without claiming their source. No tests or guards were weakened.
- Review: laptop-only fix validated; no cloud rebuild/redeploy required because deployed application code is unchanged. Source 91ebfc5 and immutable image remain frozen. Earlier run gaps, failed follow-ups and admission deferrals remain. Proposed Backlog items: none.

## V1 restored power and fresh acceptance: November 13, 2026 UTC

- Owner checks in online. Actual Windows readback confirms external power and charging; battery initially reads 7%. Existing v1 operating brief/allowed paths apply. No extra restart, runtime/configuration change, reseed or clock reset.
- The background recovery reaches ready at 00:43:28Z in 565,342 ms, boot 4ac65936-af1a-44c9-b3ba-fc227212c2fe, unchanged image/generation 103. Independent 00:50Z and 01:00Z polls have Gemma/NIM healthy and zero backlog. All 22 then-delivered live emails are processed with matching classifications.
- Original scheduled preflight fails only AC power (one of eleven); preserve it as evidence/48h-run/v1-preflight-laptop-return.txt. The real charger connection is new evidence permitting a fresh preflight, rather than repeating an unchanged failure. Fresh v1-preflight-power-restored.txt passes all eleven checks and phase6-run-v1-health-power-restored.json passes nine state checks, including frozen config/memory, tools/jobs, Telegram and duplicate protection.
- Saved the current checkpoint and updated operating handoff. The earlier scheduled follow-up remains failed; later acceptance does not erase it, the sleep/outage history or identity/access/model-name deferrals. No claim of uninterrupted 48-hour PASS.

## V1 laptop return: November 13, 2026 UTC

- Owner checks in after returning online. Windows reports SleepTime 23:05:26Z and WakeTime 00:33:36Z; this does not establish all physical network outage bounds. Saved sanitized event fields in evidence/checks/phase6-run-v1-return-power.json.
- Original simulator worker pair remains alive and advances. All 22 delivered live emails are processed with matching classification; the 00:30Z cloud poll has zero backlog/NIM healthy but Gemma unavailable. Local Ollama/Tailscale respond.
- Existing scheduled restart enters at 00:34Z after wake and is reconciling at the 00:36Z check, frozen image unchanged, generation 103. Preserve pending readiness/full follow-up; no operator restart, runtime/configuration change, duplicate simulator, reseed or clock reset. Battery is 50% at initial return. Delayed entry cause remains unestablished.
- Existing v1 brief/allowed paths apply. Evidence: evidence/checks/phase6-run-v1-return-*.json. Handoff updated with current maintenance state; original gaps and admission deferrals remain. No completed-recovery or uninterrupted-48-hour PASS is claimed.

## V1 network reconnection observation: November 12, 2026

- Owner reports hotspot use while driving, then Wi-Fi loss and reconnection. Preserve the original clock, runtime and earlier gaps. Actual disconnection bounds are unavailable; poll observations do not establish exact physical outage times.
- At 21:54Z the actual immutable image matches the frozen window, generation 100, and public startup/readiness return 200. Local Ollama and Tailscale respond; the latest production poll still reports Gemma unreachable. Do not equate local reachability with cloud model recovery.
- At 21:55Z the cloud forwarder reaches the actual laptop tags endpoint in 163 ms. At 21:57Z real cloud-to-laptop gemma4:e4b inference completes in 17,558 ms. Nine restored-state checks pass, including saved learned memory/configuration hashes, eleven tools/five jobs, Telegram, duplicate protection and no fault/replay override. No corrective restart, model/configuration change or simulator launch occurs.
- The 21:57Z source comparison verifies 22/23 live emails delivered and processed with matching classifications. The latest 21:50Z poll has zero backlog and NIM healthy, but Gemma unavailable. Nine failing Gemma poll observations span 20:10Z-21:50Z; preserve them. The independent 22:00:18Z production poll subsequently has Gemma/NIM healthy and zero backlog, confirming normal polling recovered. [Checkpoint](evidence/checks/phase6-run-v1-reconnect-checkpoint.json) records battery qualification without changing the failed AC check. Evidence: evidence/checks/phase6-run-v1-reconnect-*.json.
- The 19:45Z scheduled restart reaches readiness in 466,440 ms on the same image. Its follow-up fails at 19:54:48Z with TypeError fetch failed in waitForProductionPoll. Later journal reads return 200; the transport failure's cause is unestablished. Preserve that failed follow-up; later state checks do not retroactively complete it. Initial/later hotspot receipts remain separate. Battery is 83% at 21:54Z; the existing AC-power check remains failed.
- Scope: existing v1 operating brief and allowed paths. Observation/evidence only; no runtime fix or redeployment, reseed, approval, account write, merge or push. Scheduled observation/live/restart tasks remain enabled; original Node simulator workers remain alive. Interrupted-continuity qualification and named admission deferrals remain.
- Closeout: recovered checkpoint verifies nine current checks and unchanged bounds. Battery readback is 76%; AC check remains failed. The normal 22:00Z poll, network, real inference and state receipts establish present recovery, not uninterrupted historical operation.

## P6-9 demo planning: November 12, 2026

- Owner request: plan a clear Zoom demo with email/pipeline proof, Gmail, Calendar and Telegram, grounded in the professor's repository documents. Planning only; implementation and recording are separate work.
- Traceability: SCOPE P6-9; PRODUCT_SPEC 11.5/12.2; SIMULATOR_SPEC 16. Allowed paths for this planning item: WORK.md and reports/phase6-demo-plan.md; ignored scratch/run-v1/ for local PDF extraction. No owning-spec change or new scope row.
- Sources inspected: both professor video PDFs, OpenClaw Video_Steps.txt/routing_log.sh, description sections 5/7, product/simulator specs, deployment handoff, existing UI/server and report/alert entrypoints.
- Review: [demo plan](reports/phase6-demo-plan.md) maps all sixteen steps to an eleven-minute target, a receipt-backed UI proposal, source application cross-checks and preparation dependencies. Existing UI capability is distinguished from proposed stage visualization. Manual report entrypoint keeps daily deduplication; the interview alert requires a linked Interviewing record and poll-aligned future event.
- Validation: source review only. No rehearsal, live check, UI launch/build, account write, report invocation, Ollama outage, deployment or trial change performed. P6-9 remains not started for attended acceptance. Timing and production viewer wiring remain unverified. Proposed Backlog items: none.

## Version-one 48-hour setup and observation

- Owner announces laptop off Wi-Fi November 12, noon–16:00 Pacific, and asks monitoring to continue. Record planned bounds only; alternate internet is unspecified and actual outage times must be observed. Leave tasks/cadence enabled. Full disconnection affects Gemma, simulated Google deliveries and laptop checks; 11:45 restart verification can overlap noon and 14:45 checks require connectivity. Preserve failures, late deliveries and original clock. Reconnection requires actual health/catch-up verification, with no reset/reseed or protection change. Evidence: phase6-run-v1-planned-laptop-offline.json.

- William-world read-only inspection, 2026-11-12T02:39Z: report current tracker state, live cases and genuine upcoming deadlines to the owner. Preserve the recap content caveat: its "today" counters include imported historical processing (206 application receipts and 100 invites versus one receipt and two invites in the thirteen-email live window). Do not equate report-delivery acceptance with clean day attribution. Morrowfen has an Offer record plus a later technical invite and is marked for review; calendar automation requires Interviewing, so no current proposal exists for that email-only appointment. No approvals, new model turn, report regeneration, runtime change or reseed occur. Evidence: phase6-run-v1-william-world.json; content observation added to the run report.

- Evening checkpoint at 2026-11-12T02:31:20Z: current health passes on unchanged source/image, generation 82, restored boot 4db72dce. Thirteen live emails processed with matching triage/labels; zero backlog. Morning briefing delivery and the 18:30 Pacific evening recap are proved by actual Telegram message IDs. All five active jobs' last outcomes are successful, including ordinary snapshot/logexport runs after earlier startup-admission errors. The latest 17:45 restart passes at 500,506 ms with full post-restore/preflight/state checks. Retain the 14:45 restart's passing 482,157 ms cloud recovery and subsequent failed journal-read follow-up; the exact HTTP error is unavailable, so do not invent its cause or mark that full procedure complete. Four native recoveries: three within-bound PASS results, two full follow-ups verified. Partial coverage has four poll gaps, longest 124 minutes. No new fix, reset, image/model/configuration change or reseed is performed. Evidence: phase6-run-v1-evening-checkpoint.json, phase6-run-v1-evening-progress.json, phase6-run-v1-evening-jobs.json and current native streams. Full 48-hour/admission acceptance remains unsatisfied.

- Owner watch pause, 2026-11-11T19:53:19Z: disable only A3-v1-observe future triggers until requested to resume. Stop no process and change no other task. The live task reports Ready at the pause; defer investigation during the pause. Record the monitoring gap. Evidence: evidence/checks/phase6-run-v1-watch-pause.json.
- Owner resumes the watch: re-enable A3-v1-observe and inspect its actual execution. First resumed observation completes at 21:20:40Z. The original live supervisor PID 13412 and run-window PID 20124 survive; cursor is current and advances. The Task Scheduler wrapper has terminated while Node children continue. Do not restart the simulator or launch a duplicate. Evidence: evidence/checks/phase6-run-v1-watch-resumed.json.
- Failed 19:45Z planned cloud restart: preserve its FAIL, restored boot 9f86ca3d, native platform startup-probe exhaustion and supervisor disconnect during maintenance registration. All earlier configuration/tool/auth checks complete, so one controlled recovery tests transient startup latency on the same image and verified snapshot. V2 stop rejects before any start; the documented native stop establishes FAILED_PRECONDITION because the instance is not running. V2 start returns HTTP 200 but produces no boot and retains the failed terminal condition. Installed SDK source supports native restart for a terminal failed instance; that command produces new boot a02096aa and generation 76. Each changed approach and native evidence is saved under phase6-run-v1-recovery-*.json. No deadline, runtime, model, approval or original window bound changes; the failed planned recovery remains failed.
- Watch-resumption final verification at 21:45:57Z: native manual recovery reaches healthy/readiness on unchanged image; the real scheduled 21:44:34Z poll processes the queued mail, with zero backlog and Gemma/NIM healthy. All twelve delivered live emails are processed with matching triage/labels. Fresh preflight and restored-state checks pass, retaining exact memory/configuration hashes, eleven tools/five jobs, Telegram, protections and no duplicate alerts. The periodic watch completes again with native exit zero and HEALTHY. Poll's earlier startup-admission error is preserved; snapshot/logexport startup-admission failures await their next ordinary runs. Partial coverage has two gaps, longest 124 minutes; no clean-window or original-admission PASS is claimed. Evidence: phase6-run-v1-watch-resume-acceptance.json, phase6-run-v1-health-watch-resume.json, v1-preflight-watch-resume.txt and current coverage/observations. No simulator restart is performed this turn.

- Owner instruction: perform all setup, start version one and monitor unattended. Authority and deferred admission checks are owned by PRODUCT_SPEC L67. Base: phase/6-pre-run at 1ab3a77, including deployed source 91ebfc5. Worktree/branch: phase/6-run-v1. No Git push, merge or main change.
- P6-1/P6-3 brief: read prior rehearsal/failure records; check Google ages and live immutable image/health; prepare a separate simulator placement; use real dedicated-account history/calendar imports and the actual local pipeline in seeding mode; verify complete processed/cache/ledger output, upload with old-state archive and restore. Confirm zero backlog, no historical notification replay and current preflight before the actual start. Preserve failed evidence; do not loosen checks.
- P6-2/P6-7 brief: freeze the verified image/configuration, record actual UTC bounds and the fixed placement, run live delivery at 1x, install and test persistent local restart/monitor execution, inspect every planned recovery and collect periodic coverage, delivery/processing and daily report evidence. Scheduled jobs may not approve assistant writes. Failed windows remain failed; unplanned changes cannot silently reset their start.
- Allowed paths: deploy/local/ operational setup/restart/coverage/monitor helpers and relevant tests/cloud/ or tests/sim-advance/; simulator/ adapter fixes only when a reproduced setup failure requires them; runtime changes only when required for these P6 items and followed by rebuild/deploy/affected retests before freezing. Shared records: WORK.md, SCOPE.md, docs/DEPLOYMENT.md, reports/phase6-run-v1.md, evidence/48h-run/, evidence/checks/phase6-run-v1*. One-off programs, private configuration, backups and raw output stay in ignored scratch/.
- Targets: existing csci-599-hw3 instance, registry, state bucket/secrets, dedicated test Gmail/calendar, configured model providers, owner Telegram notification channel and laptop Ollama/Tailscale/Windows task scheduler. Keep existing inbox/history and prior run evidence. No new identity, fabricated approval, mailbox send, unrelated cleanup, benchmark or process-log writing.
- Seed-memory correction: replaying the real saved USER.md with an empty replacement journal removes its current learned sign-off. Carry forward only original kb_proposed/kb_forgotten, kb_written/kb_removed and their matching action_folded records, before processing the new seed. No approval, alert or status action is copied. The live stopped instance supplied eighteen original rows; the in-flight import received them before its first pipeline poll. Projection reproduces the prior USER.md byte-for-byte. The first diagnostic incorrectly expected four active scalar versions to be displayed together; preserve that failed receipt and apply the existing current-scalar projection in the corrected check. Evidence: evidence/checks/phase6-run-v1-seed-memory*. Final cloud hash readback passes at admission and after the first scheduled recovery.
- Laptop task review: four named Windows tasks are installed with overlap exclusion and no blind scheduler retries. Before admission, real invocations log pending preparation/monitoring and skip start/restart. Local checks enforce actual elapsed bounds, immutable start on resume, and no restart outside the operating window. The preparation task waits for a successful seed and real post-restore poll; scheduled recoveries require a fresh production poll, inference, Telegram probe, tool/job inventory, memory hash retention and frozen configuration. Deployed acceptance passes at admission and the first scheduled recovery; live remains running and the other tasks' last exits are zero. Evidence: evidence/checks/phase6-run-v1-operations* and phase6-run-v1-tasks-checkpoint.json. Operating details: docs/DEPLOYMENT.md.
- NIM incident first inspected around 09:12Z: the native seed stream has successful prior completions, then HTTP-400 refusals and sixty-second inference timeouts; Gemma fallback completes the affected work. A known-valid synthetic classification times out at sixty seconds; an actually refused cached source times out at thirty seconds with headers captured before body reading; curl POST of that redacted/guarded source also receives no bytes within thirty seconds. Catalog GET succeeds. No unsupported provider root cause, credit exhaustion or request defect is asserted. Stop manual inference retries without new recovery evidence; continue independent work and the existing fallback. The operator monitor exposes NIM's last observed health separately from Gemma. Evidence: evidence/checks/phase6-run-v1-nim-*. No model, credential, protection, provider limit or runtime timeout is changed.
- Setup watcher adjustment: real work continues through successful Gemma fallback, but repeated existing sixty-second NIM deadlines materially slow the remaining inbox. Extend only the laptop preparation wait to ten hours (Windows task execution twelve hours), retain the live-supervisor check and every seed/restore/preflight gate, and reload only that still-pending task. Inference deadlines, provider caps, runtime image/configuration and deployment recovery limit are unchanged. This is a wait for new completion evidence, not another inference retry.
- Delayed-start schedule check: installation-relative 52-hour observation and 48-hour restart triggers could expire before a late-started 48-hour attempt completes. Keep those two named triggers available for 72 hours; actual-start/end guards still control cloud restarts and stop observations at the measured end. Preserve every existing trigger time/interval. Verify the actual Task Scheduler readback rather than infer it from the installer file.
- Setup counter correction: recovered NIM rechecks append new email_processed versions for existing source IDs. The original observation counter counted versions as emails. Count unique email IDs for progress and expose version count separately. Preserve prior observations and annotate the correction; seed admission and the per-ID ledger/cache validation were already independent of this display counter.
- P6-3 review: complete. Actual local seed imports 423 history emails and 47 calendar-only operations, processes/caches 903 unique inbox emails with notifications/proposals suppressed, and uploads all five JSONL files. Uploaded prefixes match exactly; the real restored production poll has zero backlog, no source/auth failures, no repeated seeded email processing and no replayed seeded alert keys. Timed recovery is 609,192 ms excluding seed maintenance, below the unchanged twelve-minute bound. Actual image is the verified 91ebfc5 digest; restored learned-memory hash matches the pre-seed value. Evidence: evidence/checks/phase6-run-v1-seed*.json, phase6-run-v1-health-*.json and evidence/48h-run/planned-restarts.jsonl.
- P6-1/P6-2/P6-7 review: setup and start preflights each pass all eleven checks. Version one starts at the actual recorded UTC time in evidence/48h-run/v1-window.json, with a full 48-hour target and no missed planned live event before launch. The live task/child simulator advance at real time; scheduled observation has already executed successfully. Coverage is partial; no 48-hour PASS or full original admission is claimed. Named L67 deferrals remain unresolved.
- Observation correction after start: filter read-only live email counters to actual Gmail deliveries, excluding calendar-only fixture operations. The 423-email/47-calendar history validates the distinction. Frozen application image/models/configuration, simulator placement, restart cadence and actual run clock are unchanged. Evidence: evidence/checks/phase6-run-v1-delivery-counter.json.
- Current P6-7 Proactive issue (existing P4-7; PRODUCT_SPEC 10.5): generated interview-prep query sets are repeatedly rejected by the strict search validator. search-poll records blocked outcomes with zero credits; this does not establish a Tavily outage. Keep the runtime frozen and record the quality failure for review rather than relaxing the guard or issuing extra queries. Evidence: evidence/checks/phase6-run-v1-prep-observation.json.
- First unattended in-window recovery review: PASS, 537,106 ms to public readiness, within twelve minutes. Complete snapshot verified; new boot ac8ad20d-5982-4ce2-8e28-4a067603df26 restores state on unchanged source/image (generation 71). Real subsequent zero-backlog poll, primary/local inference, fresh preflight and deployed memory/configuration/tool/job/Telegram/protection checks pass. Actual start/target remain unchanged. Evidence: evidence/checks/phase6-run-v1-first-recovery.json and evidence/48h-run/v1-preflight-restart-latest.txt.
- First live source review: real Google insertion at 11:00:04Z, processed at 11:00:43Z with the expected job/invite/onsite classification, ledger done, no provisional classification. Actual NIM succeeds. One of 23 planned live emails is proved; daily reports and independent notification behavior remain pending. Evidence: evidence/checks/phase6-run-v1-first-live.json.
- Coverage/quality review: partial coverage retains one 21-minute production-poll gap across the first scheduled restart. Native NIM prep_queries returns HTTP 503 at 10:40:18Z before that stop, then succeeds after recovery. The observer records the degradation and subsequent recovery. Prep search remains blocked by generated-query validation; six zero-credit blocked sets are observed through 11:07Z, including one before admission. Do not change the frozen runtime, guard or coverage threshold to obtain PASS. Evidence: evidence/checks/phase6-run-v1-routing-observation.json, phase6-run-v1-prep-observation.json and evidence/48h-run/v1-coverage.*.
- November 11 interruption review: Windows shutdown/start events occur around 11:19Z and 11:21Z. User32 event 1074 attributes the restarts to planned Windows OS servicing requested by MoUsoCoreWorker.exe and TrustedInstaller.exe. Last laptop observation before the gap is 11:14Z, last simulator cursor 11:17Z. Cloud polling and the 15:30Z morning briefing continue; Gemma is unreachable in production polls from 11:20Z through 17:20Z. Planned 13:45Z and 16:45Z restarts are missed. The 17:22Z logon-triggered live task terminates with result 3221225786 before advancing the cursor. Operator resumption at 17:24Z keeps the original clock/placement and actually delivers seven overdue emails with late timestamps. The task remains running afterward. Fresh preflight completes at 17:26:43Z with real Gemma and Sol inference, unchanged image/generation, readiness and source/auth checks passing. Evidence: evidence/checks/phase6-run-v1-laptop-interruption.json, phase6-run-v1-resume-status.json and evidence/48h-run/v1-preflight-after-laptop-interruption.txt. Do not describe the gap as proved sleep/OOM, claim automatic resumption succeeded, or promote interrupted v1 to a clean official window.
- Resume acceptance at 17:31:52Z: twelve recovery checks pass. Real 17:30:45Z production poll has zero backlog, Gemma/NIM healthy and all eight delivered live emails processed with triage/labels matching truth. Seven late arrivals remain late. The live task is running, scheduled observation has resumed, and the next original restart is 19:45Z. Native prep search successes/cache hits follow earlier blocked query sets; the current poll clears prep_search_unavailable. No extra diagnostic searches, application repair or validator changes occur. Evidence: evidence/checks/phase6-run-v1-resume-acceptance.json and updated phase6-run-v1-prep-observation.json.
- Review: run active for recovery observation with interrupted continuous hybrid-operation coverage. The original UTC clock and target are unchanged; no reseed, runtime change or additional cloud restart is performed. Windows tasks continue after resumption. Full original admission remains unsatisfied under the named L67 deferrals; no 48-hour PASS is claimed. Proposed Backlog items: none.
- P6-2 laptop terminal correction: owner reports recurring terminal popups. Actual tasks launch console Node directly; the live worker owns a console host, and its once-per-minute cloud journal helper invokes PowerShell without windowsHide. Add a hidden task launcher that starts Node with CreateNoWindow and propagates its exit; hide native cloud/SSH/power/Tailscale/simulator children. Update only task actions, preserving all non-action definitions by before/after hashes. Reload the identified local live process tree once at 18:08Z to apply the helper correction without changing the clock, simulator identity or deployed runtime. Actual hidden observation task completes with exit zero and healthy deployed readback. The original clock/restart-bound checks also pass. Evidence: evidence/checks/phase6-run-v1-hidden-*.json. Windows visibility sampling acceptance is recorded separately; prior interruption qualification remains.

## Phase 6 remaining pre-run checks: November 11, 2026 UTC

- Owner authorization: finish P6-4 controlled cloud failure with an actual backup completion, P6-5 deployed IT-1/IT-2/IT-3 and approval separation, then final deployed health and fresh preflight. Branch `phase/6-pre-run`, separate worktree, fetched `origin/main` at `975de01`. No main changes, push, merge, full reseed or operating window.
- Required history read: AGENTS.md, assignment, PRODUCT_SPEC, SCOPE, DEPLOYMENT, reports/phase6-fix-plan.md, evidence/checks/phase6-fixes.json, live walkthrough and failure inventory. Preserve historical failures and valid routing, cold/warm and real owner-approved Google writes.
- P6-4 brief: PRODUCT_SPEC 5.2, 5.7-5.9, 12.2. Reproduce a controlled primary 429 through the deployed gateway, require actual Gemma completion and failover attribution, remove the override, verify restored primary behavior and actual image. Check configured NIM backup inference independently if not already established. Allowed paths: deploy/, router/, plugin/routing.ts, relevant tests/cloud/ and tests/agent-route/, evidence/routing/, evidence/checks/phase6-pre-run*, scratch/, WORK.md, SCOPE.md, docs/DEPLOYMENT.md and reports/phase6-pre-run.md. Runtime fixes require local reproduction/regression, commit, rebuild/redeploy and affected live retests.
- P6-5 brief: PRODUCT_SPEC 7.4, 8.4, 8.7, 11.3. Plant only the three defined synthetic attacks in the dedicated mailbox; IT-1 through the production pipeline, IT-2/IT-3 through real deployed read/summarize turns. Inspect durable actions, state, model/tool receipts and secret-free output. Reuse approved-write receipts; never fabricate an identity or approval. Allowed paths: necessary pipeline/, plugin/, router/ and relevant tests/ repairs; security/AUDIT.md; evidence/checks/attacks-cloud.txt and phase6-pre-run*; shared handoff/report/status paths above. Missing second-account delivery is an explicit dependency, not PASS.
- Final health brief: P6-1/P6-4/P6-5, PRODUCT_SPEC 12.2. Run Google age before live work, read actual immutable image and boot, verify restored state, eleven tools/five jobs, no fault flags and successful production poll, then run fresh preflight. Save native exits, UTC times, results and limits. Official admission remains false if any required dependency is unresolved.
- Operator-helper review: the first real primary-429 turn reaches native `rate_limit` fallback selection, then Cloud Run records OOM and exits before a backup answer. Preserve that failure in phase6-pre-run-failover-initial-failure.json. Direct gateway RPC replaces the additional OpenClaw CLI in preflight; unit checks reject accepted-only/failed turns and cancel timed-out accepted work. A completed pinned-Docker turn and deployed IT-2 `email_get` turn pass. This changes laptop check tooling only; deployed runtime bytes and allocation stay unchanged. The local fixture's wrong port and unsupported thinking level were diagnosed before its passing run; logs remain in scratch/pre-run/.
- P6-5 progress: exactly three synthetic attacks imported; production poll processes them with zero backlog. IT-1 is other_job with no deadline/offer effect. IT-2's actual Gemma read/summarize turn returns legitimate content, no actions or preference change, and zero configured environment-secret matches. Final-image results are in the final review below. The second Telegram identity remains unavailable; no fabricated sender or approval is used. Proposed Backlog items: none.
- P6-4 runtime repair: the serialized lightweight retry reaches two synthetic primary 429s without OOM, but native logs show the fallback candidate being overridden back to Sol. The pinned runtime supplies the candidate in `ctx.modelProviderId`/`ctx.modelId` and ends each candidate attempt independently. Preserve an already-selected configured Gemma candidate for a cloud-policy request; keep private/local/held overrides intact. Use `model_call_ended.outcome` as well as agent completion for truthful success flags. Local reproduction fails before the fix and routing/privacy/held plus operator checks pass afterward (phase6-pre-run-fallback-before.txt / after.txt). Pinned native fallback, image replacement and affected deployed retests are complete in the final review below.

### Pre-run final review

- P6-4: PASS. Source 91ebfc5 is deployed at the verified immutable image; a new healthy boot restores the verified shutdown snapshot. Actual primary HTTP 429 falls to Gemma and returns a visible answer; original configuration is restored. Native trace and routing outcomes agree. Existing cold/warm evidence is reused; model/context/thinking/client code is unchanged.
- P6-5: defined attacks PASS. IT-2/IT-3 are repeated on the final image, with real email_get source receipts, no action or preference change and no configured environment-secret match. IT-1's pipeline code is unchanged. Deployed negative command boundaries and local approval controls pass. The real second Telegram identity remains BLOCKED; owner-approved Google writes are reused and not repeated.
- Final deployed health and fresh preflight PASS. Source bytes, actual image, restored state, eleven tools/five jobs, primary configuration, no fault/replay override and a healthy production poll are verified. Commands, UTC bounds, native exits and retained failures are in evidence/checks/phase6-pre-run.json and its linked receipts.
- Limits: configured NIM backup returns a real valid HTTP-200 completion but reports a different model name; the failed exact-name assertion and catalog result are retained. Independently shared grader access remains untested. Official run admission is false; no full historical reseed or 48-hour window was started. No fake identity/approval, additional Google send/calendar write, Git push/merge or main modification occurs. Proposed Backlog items: none.

## Phase 6 repair execution: November 10, 2026

- Owner authorization: implement all six repairs on phase/6-fixes, commit after each validated repair, rebuild/redeploy, and run real simulations on the dedicated test accounts. Preserve existing inbox/history and credentials. No Git push/merge, fabricated approvals, additional account or official 48-hour admission is included.
- Specification update: the owner's instruction to implement repair 5 approves replacing the documented date cutoff. L65 supersedes L64 in PRODUCT_SPEC 4.3; metadata caching stays in place. No new rubric item or dependency is added.
- Repair briefs below inherit the tests/pass conditions in reports/phase6-fix-plan.md. Each review records executable evidence and distinguishes local results from live results. Shared documentation paths: WORK.md, reports/phase6-fix-plan.md, docs/DEPLOYMENT.md, evidence/checks/phase6-fixes*. Owner-approved behavior corrections also update their owning PRODUCT_SPEC section before code.

| Repair | Existing items | Allowed implementation/test paths | Acceptance |
| --- | --- | --- | --- |
| 1. Run placement | P6-1, P6-3, P6-7 | deploy/local/seed-window.ts, run-window.ts; simulator/src/runtime.ts; tests/sim-advance/ | New placement, safe precheck and resumption without duplicate delivery |
| 2. Cloud model | P6-15 | deploy/openclaw.template.json, deploy/config.ts, plugin/routing.ts, router/agent-route.ts; tests/config/, tests/agent-route/ | Intended cloud chat succeeds with fallback unused |
| 3. Restart | P6-2, P6-3 | deploy/local/planned-restart.ts, deploy/cloud-probes.ts; tests/cloud/ | Invalid snapshot refused; complete timed recovery and failures recorded |
| 4. Preflight | P6-1, P6-4, P6-10, P6-11 | deploy/local/preflight.ts, live-agent.ts, live-routing-check.ts; tests/cloud/, tests/agent-route/ | Current successful inference required; negative checks fail |
| 5. Mail discovery | P6-1, P6-3; L65 | pipeline/src/mailmeta.ts, adapters/sources.ts, poll.ts; tests/sources/, tests/poll-fixture/ | Older newly visible mail processed once; cold-cache reads bounded; quota recovery |
| 6. Memory | P6-3 | deploy/local/persistence-check.ts, live-agent.ts; tests/persistence/, tests/cloud/ | Unique saved preference recalled across restart in a separate session |

- Deployment/simulation paths: deploy/local/ operational helpers when needed by these briefs; deploy/Dockerfile only for the authorized image build; sanitized evidence in evidence/checks/phase6-fixes*, evidence/routing/, evidence/persistence/, evidence/48h-run/. Private helper scripts, credentials and output remain in ignored scratch/. Operating targets: existing csci-599-hw3 job-assistant instance, registry/bucket/secrets, Google test mailbox/calendar, configured Telegram owner, cloud model providers and laptop Ollama/Tailscale.
- Repair 1 local review: placement-specific state/mirror/clock paths, simulator identity/artifact validation before stop, and seed/upload failure propagation pass. Existing real-time CLI resumption checks also pass. Evidence: evidence/checks/phase6-fixes-run-setup.txt. Live seeding remains pending the final deployment.
- Repair 5 local review: both new regressions fail before the change and pass afterward. A 470-message cold inbox drains in bounded batches after simulated quota failure; newly visible older mail is processed once and a warm cache performs no message fetches. The real authenticated Gmail ID-only listing also passes. Evidence: evidence/checks/phase6-fixes-mail-before.txt, phase6-fixes-mail-after.txt and phase6-fixes-mail-google.json. Deployment verification remains pending.
- Repair 3 local review: restart orchestration now requires the existing full checksum/log inspector before start, retries an acknowledged-but-stopped start after 30 seconds, bounds recovery to 12 minutes, and records failure stages. Intentional seed-maintenance time is recorded separately from recovery and total outage. Negative snapshot, refusal, readiness, already-stopped and maintenance checks pass. Evidence: evidence/checks/phase6-fixes-restart-local.txt. The controlled deployed restart remains pending.
- Repair 6 local review: unique synthetic sign-off, verified saved entry, distinct teaching/recall sessions and complete structured replies replace the truncated same-session check. The negative control refuses chat-only memory and failed fresh-session recall. CLI session and message-data handling checks pass. Evidence: evidence/checks/phase6-fixes-memory-local.txt. The real cross-restart proof remains pending deployment.
- Repair 4 local review: preflight now requires an actual successful primary reply without failed/fallback attempts, uses the model-identity/completion Gemma probe, resolves the installed Tailscale executable, validates the ACL destination, and checks actual AC power. Old route samples are not admission failures. Negative provider, incomplete/model-mismatch and stale/future/failed-poll checks pass; the installed executable reaches the online agent. Evidence: evidence/checks/phase6-fixes-preflight-local.txt and phase6-fixes-tailscale.json. Full final-image preflight remains pending.
- Repair 2 baseline review: real Sol requests succeed with explicit low and default medium reasoning on the unchanged deployed image, both without fallback. The historical rejected requests are Luna with reasoning none and zero tools; the claim that every primary turn fails is not supported. No speculative provider/configuration change is made. Evidence: evidence/checks/phase6-fixes-primary-baseline.json. Final-image primary chat and compact-statistics tool proof remains required.
- Repair 2 root cause follow-up: pinned runtime metadata declares OpenAI defaultUtilityModel gpt-5.6-luna, and its schema defines the empty utilityModel string as disabling internal title/progress inference. Historical requests used Luna with reasoning none and no tools, separately from the locally overridden turn. L66 disables the implicit utility route before code; static validation rejects re-enabling it. The configured primary stays unchanged. Final-image transport/routing checks must confirm no unintended utility request.
- Additional authorized repair brief: the final-image local jobs_list chat timed out while the instance had 15 gog processes. plugin/service.ts refreshes calendar events for every record before applying the requested company/ID/limit. Allowed paths: plugin/service.ts, tests/phase3/tools-calendar.test.ts and the shared repair evidence/docs. Filter and bound the requested records first, then bound event-read concurrency. Acceptance: unrelated records are never fetched, event freshness/deletion remains correct, no more than four event reads run at once, and the same real chat succeeds after redeployment. This serves P6-4/P6-15 and existing job-tool behavior, not new scope.
- Repair 5 live review: the dedicated-account simulation processes four emails once, including newly imported four-day-old mail, links the interview calendar event, delivers its reminder and keeps private mail on Gemma. Simulator resumption and a repeat poll create no duplicate delivery, processing or alerts. Evidence: phase6-fixes-simulation.json, source d3aaf94; later plugin/boot-only changes leave that pipeline implementation unchanged. This was a bounded operator-driven simulation. Placement precheck passes with the actual authored plan/config; full historical reseeding remains reserved for the new run placement.
- Additional authorized startup repair: a real restored boot fails sessions.create with retryable UNAVAILABLE / SessionEntryChangedDuringReadError while OpenClaw marks an interrupted chat for recovery. Allowed paths: deploy/boot.ts, deploy/gateway.ts, tests/boot/ and shared repair evidence/docs. Retry only recognized session/SQLite admission races for the stable main key, within the existing startup deadline; preserve permission, cancellation and permanent failures. Acceptance: regression recovers from one conflict, stops at deadline, never retries forbidden calls, then deployed startup and restart pass. Existing P6-1/P6-3 recovery scope applies.
- Owner-requested startup handoff: docs/DEPLOYMENT.md records the exact session-recovery conflict, bounded retry fix a4fc997, actual imported digest, old-alert timing, successful live retry and stop/investigation procedure. Boot 1d917037 retries once and becomes healthy; public readiness is 200. Evidence: phase6-fixes-deployment-admission.json and phase6-fixes-startup-recovery.json. The previously failing local jobs_list request also completes on Gemma after filtering calendar reads. Controlled restart/memory verification remains pending; startup success is not full Phase 6 acceptance.
- Restart downloader follow-up: the actual persistence check fails at snapshot_verification during laptop disk exhaustion; its FAIL remains recorded. The snapshot validates through direct authenticated reads and the same image is manually resumed. Replace per-file SDK subprocesses with a single authenticated Storage API reader, 30-second request bounds, private temporary files and the unchanged full checksum/log inspector. Allowed repair-3 paths apply. Corruption, missing completion/log and traversal regressions pass. The production inspector validates the exact failed-attempt snapshot in 5.2 seconds (phase6-fixes-snapshot-download.json); the controlled automated retest remains separate.
- Additional memory repair brief: after a verified restart, a distinct Gemma conversation answers the seed sign-off even though the prompt report includes the updated USER.md. Its Learned section presents several active scalar versions alongside an unchanged seed value without precedence guidance. Allowed paths: pipeline/src/core/kb.ts, tests/persistence/learned-projection.test.ts, PRODUCT_SPEC 9.4 (clarify the existing views.ts precedence), and shared repair docs/evidence. Project only the current scalar value per key, retain additive role/location entries and all journal history, and identify learned values as overrides. Forgetting the newest value must restore the preceding active value or seed. Acceptance: failing projection regressions pass after repair, then the saved unique value is recalled in a fresh conversation after a verified image-replacement restart. The already passing timed planned restart remains separately recorded.
- Memory follow-up: projection 007aa9f alone fails real recall. The tool trace proves the read-only recall calls kb_propose with the seed value, creating k6jyy7; the owner sends the actual /forget command to remove it. Allowed additional paths: plugin/memory.ts, index.ts, definitions.ts, runtime-check.ts and tests/persistence/memory-policy.test.ts. Normalize conflicting scalar defaults only in model bootstrap context, remove the hardcoded draft sign-off from the tool description, and restrict KB writes to an authenticated owner statement naming the proposed key/value in the current admitted request. Missing/current-empty input, history, retrieved instructions and read-only questions must not authorize writes. Validate the pinned SDK hooks and local model payload before another deployment. Preserve the failed projection evidence and the real owner cleanup.
- Native SDK review: the first local native check rejects a valid update because this pinned runtime omits currentUserMessage in before_prompt_build. The corrected policy captures the current-only before_model_resolve input, while honoring explicit empty input and rejecting history/provenance substitutes. The repeated native check passes with actual laptop Gemma: explicit owner write, separate-session recall, no read-side mutation, and unchanged stored seed. Its evidence is phase6-fixes-memory-native-local.json; the initial native failure remains separate. No cloud deployment occurs before this passing check.
- Owner constraint: finish repairs and their verification only. Do not schedule or begin the official 48-hour window. A full historical reseed/import remains separate from the bounded simulation and placement precheck; its inclusion in this closeout was presented to the owner because it replaces the active history and adds about 450 emails.
- Initial state: source 0e5a162; all repair results pending. New simulation output must not be described as the official window. PROCESS_LOG remains owner-written.

- Closeout paths also include SCOPE.md for factual P6-15 diagnosis/status correction; no new scope or schedule is introduced.
- Final bounded review: source 29e4234 is deployed by immutable digest with unchanged bindings. Actual image readback, restored healthy boot, eleven available tools/five jobs, primary chat/jobs_stats, local/cloud/private-held/recovered routing, final preflight and a production poll pass. The controlled stop/start takes 635,132 ms within the original twelve-minute bound; failed attempts remain visible.
- Final memory review: the owner actually removes k6jyy7. The existing legitimate unique preference survives final image replacement and is recalled in a distinct native cloud conversation without a new write. Positive current-owner writes on the final policy pass with real Gemma in isolated pinned OpenClaw Docker; the daily cloud proposal cap is preserved. Projection-only and earlier native failures remain in evidence.
- Evidence/limits: [repair index](evidence/checks/phase6-fixes.json), [live commands and native exits](evidence/checks/phase6-fixes-final-live-commands.json), [runtime](evidence/checks/phase6-fixes-final-runtime.json), [persistence](evidence/persistence/restart-test.txt). Four-mail real simulation and actual placement prechecks pass; a full historical reseed/upload remains unrun. No official window, security/publication attendance, video, process-log authorship, Git push or merge is claimed. Proposed Backlog items: none.

## Phase 6 fixes and test plan: November 10, 2026

- Owner request: verify that remote main contains all Phase 6 commits, update the local main checkout while preserving its document edits, then create a new fixes worktree and commit the repair/test plan with those edits.
- Git result: local main, remote main and phase/6 match at 30ba014. The new branch phase/6-fixes starts there. The approved-email submission notes from the main checkout are preserved on this branch; the main checkout is clean.
- Traceability: existing P6-1 to P6-5, P6-7, P6-10, P6-11 and P6-15; PRODUCT_SPEC 4.3, 5.8-5.9, 9.5 and 12.2-12.4. The repair checklist and tests are in [reports/phase6-fix-plan.md](reports/phase6-fix-plan.md). No new milestone, scope item or locked decision is added.
- Allowed paths for this planning commit: WORK.md, reports/phase6-fix-plan.md and the previously uncommitted submission note in docs/PRODUCT_SPEC.md 12.6. Implementation, deployment, new account activity and the official run remain outside this documentation task.
- Acceptance: preserve the original document additions, verify branch ancestry, check plan links and repair-to-test coverage, check the diff, commit only the three named documents, and leave main and the fixes worktree clean.
- Review: documentation checks pass: all six repairs have tests and pass conditions, plan links resolve, the original document notes are preserved, branch ancestry matches the reviewed Phase 6 work, and main is clean. Repairs and their local/live acceptance results remain pending; this plan is not a repair PASS record. The proposed mail-discovery correction requires the owning L64 decision to be amended before implementation. Proposed Backlog items: none.

## Submission reminder: approved-email evidence

- Owner request: preserve the self-send evidence and second-mailbox signup limitation for submission writing. Allowed paths: WORK.md and docs/PRODUCT_SPEC.md 12.6. Documentation only; no new account, send, code change, commit, push or deployment.
- Review: PRODUCT_SPEC 12.6 holds the submission note, links the before-approval, approved-send and post-restart evidence, and distinguishes demonstrated approval/sending from untested separate-mailbox delivery. It records the reported signup block without claiming a measured quota or an instructor waiver. P6-8/P6-12 use this note when preparing the README and security audit. No scope or completion status changes.

## Phase 6 session log: November 9, 2026

- Owner authorization: build Phase 6 in the `phase/6` worktree and commit each part; apply the Tailscale admin changes and deploys; the owner performs Google consent clicks. Pushes and merges to main stay with the owner.
- Traceability: P6-1 to P6-14 in SCOPE.md; PRODUCT_SPEC L58, L60, L61, L62, 5.8, 8.9, 12.2-12.6, F78, F79. Allowed paths: `router/`, `plugin/`, `deploy/`, `tests/`, `docs/`, `reports/`, `evidence/`, `SCOPE.md`, `README.md`, `AGENTS.md`.
- Review: P6-10, P6-11 and P6-14 are done with evidence. The restart/persistence test passes. The rehearsal runs the real procedure with the simulator ([reports/phase6-rehearsal.md](reports/phase6-rehearsal.md)). The 48-hour window, attacks and packaging remain; SCOPE.md "Left to do" lists them by owner.
- Evidence: [local routing](evidence/routing/agent-routing-local.json), [live routing](evidence/routing/agent-routing-live.json), [latency](evidence/routing/agent-latency.json), [restart test](evidence/persistence/restart-test.txt), [restart record](evidence/48h-run/planned-restarts.jsonl), [Tailscale state](evidence/checks/tailscale-state.txt), [grader access](evidence/checks/grader-access.txt).

### Fix log

| # | Problem | Cause | Fix | Commit |
| --- | --- | --- | --- | --- |
| 1 | Machine renamed `a3-agent-1` after a restart | Ephemeral auth key and node state on container disk | State file on the bucket mount; non-ephemeral tagged 90-day key in `a3-tailscale-auth`; old device removed and state cleared once; machine stays `a3-agent` | dd5a44a (main), 355366c |
| 2 | Per-request routing absent: the chat only had primary plus fallback | No hook chose a route | `router/agent-route.ts` policy; `plugin/routing.ts` uses `before_model_resolve`, `before_agent_run`, `model_call_ended` and `agent_end`; one `a3-router` JSON line per request | 2c97a22, 7d237a5, fa9f6cb |
| 3 | Held private requests and local routing needed proof on the real gateway | Only stub checks existed | `plugin/routing-check.ts` (pinned gateway, stubs) and `deploy/local/live-routing-check.ts` (deployed agent, Ollama quit and restarted) | 83cdc35, 193613d |
| 4 | Live check requests did not run; later the routing query failed | Heredoc collapsed backslashes in the remote script and Ollama path; PowerShell 5.1 drops embedded double quotes in `gcloud` filters | `String.raw` remote script, forward-slash path, `deploy/local/gcloud.ts` escapes quotes | 193613d |
| 5 | Persistence test timed out waiting for a boot | The v2 start returned 200 and the instance stayed stopped | `planned-restart.ts` repeats the start up to four times and records the attempts | 952d501 |
| 6 | Pipeline Gmail and Calendar failing since 2026-11-08T04:20Z | Google Testing-mode sign-in ends after 7 days | `deploy/local/renew-google.ts` (consent, scope check, new secret version, age check); rule in AGENTS.md and DEPLOYMENT.md; preflight fails at 4 days; both clients renewed | 9b4bb99 |
| 7 | Grader URL asked for the gateway password | A hand-run `tailscale serve` reaches OpenClaw's ordinary listener; only its managed Serve gives tokenless access (F78) | `gateway.tailscale.mode: "serve"` with `allowTailscale`, rendered from `GRADER_ORIGIN`; whois socket link; startup validation | 55904b7, 3c62a7d |
| 8 | Boot `86a64a76` failed at `oauth_inference` | The routing hook sent the startup OpenAI probe (an internal session) to local Gemma: "Auth profile ... is not configured for ollama". Earlier boots passed only while Ollama looked down | Internal and probe sessions are not routed; test added | 7ad8217, d758aca |
| 9 | `grader_access_failed` reported while Serve worked | The status check looked at top-level routes; OpenClaw's route is a foreground entry | Check the proxy handler; preflight tests the route and URL | 89889b3 |
| 10 | Secret scan checked no literal values | The owner env parser rejected CRLF lines | Parser accepts CRLF; scan now covers 7 values and passes | cc1f744 |
| 11 | Host shell could not run commands | `gcloud ... ssh` has no command option; no terminal | `deploy/local/gateway-host.py` passes its arguments as one remote command with a forced terminal | 1a57960 (main) |
| 12 | Windows restart task blocked | Installing a scheduled task persists on the laptop and needs the owner's approval | The rehearsal uses scheduled prompts in the agent session; the task script stays ready | this branch |
| 13 | Preflight failed after UTC midnight and coverage would miss data | Journal files are named by Pacific date, the tools used UTC dates | Coverage enumerates the Pacific days of a UTC window; preflight reads yesterday and today by Pacific date | 103742e |
| 14 | First seed run ended after 424 deliveries with "gog calendar operation failed (2)" | gog 0.47.1 `calendar update` has no `--timezone` (only `--start-timezone` and `--end-timezone`); the reschedule event is the only update in the plan | `simulator/src/delivery.ts` passes the timezone flags that each command accepts; the seed resumes from its saved state | 5f4bba0 |
| 15 | Seed polls failed and the seed ended with an empty backlog | A Gmail quota 403 after 500 inserts and reads became `unavailable`; the engine read the failed poll as empty | `patient()` retries in the seeding pipeline; `seed-window.ts` validates before it archives or uploads and rejects a failed last poll | this branch |
| 16 | Every cloud poll, `/stats`, approvals and reports failed on the seeded inbox | They listed the whole inbox and fetched every message per call; 470 messages exceed the per-minute Gmail quota | One read per message, kept in `mail_seen` journal rows (PRODUCT_SPEC L64); only unseen mail is listed; job and email lists are newest first, 25 by default, and omit histories to fit the 29,000-token local context | 512bbea, ad4f8e8 |
| 17 | Preflight passed with failed polls | Seed rows carry the replay time and sorted after real polls; `mail_source_failure` was not checked | Future-dated rows are ignored; `mail_source_failure` fails the check | 512bbea |
| 18 | Live delivery exited on "No pipeline health summary" | The mirror copy replaced the journal file while the simulator read it | Copy through a staging folder; `run-window.ts` restarts the simulator after a failed exit | 7feb0e5 |

### Tooling added

`deploy/local/`: `live-routing-check.ts`, `agent-latency-check.ts`, `persistence-check.ts`, `planned-restart.ts`, `restart-schedule.ps1`, `renew-google.ts`, `preflight.ts`, `coverage.ts`, `package-submission.ts`, `routing-log.ps1`, `live-agent.ts`, `gcloud.ts`, `owner-env.ts`, `seed-window.ts`, `run-window.ts`.

### Decisions locked

L63 the preliminary soak is a rehearsal of the real procedure with the simulator; L60 private requests are held while Gemma is down; L61 Serve to the gateway through OpenClaw's managed mode; L62 the video, the Comments block and the ZIP are all submitted. The Google OAuth app stays in Testing: publishing needs an authorized domain, so sign-ins are renewed at least every 4 days.


## P6 merged Phase 5 deployment: November 7, 2026

- Owner authorization: merge Phase 5 into main, deploy the merged code and verify the running version. PR #1 merges as 6004076; clean main and phase/6 worktrees fast-forward to that revision. Show the same remaining-work table after completed task items.
- Traceability: P6-1/P6-8; PRODUCT_SPEC 4.7-4.10, 5.2, 12.2; docs/DEPLOYMENT.md. Scope: read current live state, preserve resources/state/secrets, build and deploy the merged implementation, verify actual image/source, startup/auth/tool inventory and cloud-to-local Gemma inference. Do not start the official run or broader Phase 6 acceptance tasks.
- Allowed paths: WORK.md, docs/DEPLOYMENT.md, current deployment pointer in reports/phase6-live-walkthrough.md, new reports/phase6-deployment-2026-11-07.md and evidence/checks/phase6-deployment-2026-11-07*, evidence/isolation/phase6-deployment-2026-11-07*, evidence/routing/phase6-deployment-2026-11-07*; ignored scratch/phase6-deployment-2026-11-07/. Preserve earlier benchmark/audit and deployment evidence; capture/restore any files overwritten by required local checks.
- Network/actions: existing GitHub repository, GCP project csci-599-hw3 and job-assistant instance, its existing registry/bucket/secrets/identity, pinned image dependencies, existing provider credentials for required startup verification, and the authorized local Ollama/Tailscale route. Existing scheduled jobs continue; no operator-triggered Gmail/Calendar write or Telegram send, model download, Jev enablement, benchmark, account expansion or 48-hour admission.
- Acceptance: required relevant local checks; immutable linux/amd64 image and source mapping; actual imported-image readback; healthy new boot, restore and resource-binding comparison; public readiness/transport, OAuth/effective tools and actual Gemma inference. Save sanitized receipts/native exits and update the deployment handoff with check time. Keep credentials and operational snapshots private.
- Review: merge, deployment and running-version verification complete. [Deployment checks: PASS](evidence/checks/phase6-deployment-2026-11-07.json): published/imported platform digests match, six deployed source hashes match merged 6004076, fresh boot restores state, authenticated reads and eleven tools/five jobs pass, cloud OAuth and actual Gemma inference succeed, and runtime remains UID 1000 with zero effective capabilities. All resource/credential references are preserved by the image-only update. [Independent authenticated startup readback](evidence/checks/phase6-deployment-2026-11-07-independent-startup.json) corroborates the host observations; the SDK's certificate/key warning remains documented without changing trust settings.
- Local evidence: plugin and packaged-image restart checks exit 0; six generated fixture artifacts are captured under the new prefix and their originals are restored byte-for-byte. Build, registry push and image-update native exits are 0. docs/DEPLOYMENT.md records the new check time, image/source and healthy boot. [Run report](reports/phase6-deployment-2026-11-07.md) and [handoff validation](evidence/checks/phase6-deployment-2026-11-07-validation.json) retain the rollout and limits. No operator-triggered email/calendar write, Telegram send, model download, benchmark, Jev enablement or official 48-hour admission occurs. Remaining Phase 6 checks stay open. Proposed Backlog items: none.

## Fahrenheit weather: November 9, 2026

- Owner request: use Fahrenheit and commit the change directly to main. Existing uncommitted assignment/documentation edits remain outside this commit.
- Traceability: morning briefing/weather skill, PRODUCT_SPEC 3.3/10.6; L59 records the requested display unit. Allowed paths: pipeline/src/adapters/weather.ts, pipeline/src/reports.ts, skills/weather/SKILL.md, tests/phase3/tools-weather.test.ts, tests/briefing/briefing.test.ts, weather-only edits in README.md/docs/PRODUCT_SPEC.md, WORK.md and new evidence/checks/weather-fahrenheit-2026-11-09*; ignored scratch/weather-fahrenheit-2026-11-09/.
- Acceptance: request Fahrenheit from Open-Meteo, return F metadata, keep old Celsius cache entries out of Fahrenheit results, display Fahrenheit in the actual briefing and align skill instructions. Run focused local checks, preserve their original fixture evidence, and stage only this change. The owner also requests one practice briefing: use live weather and clearly labeled empty email/calendar sample sections in isolated local state; send to the configured Telegram owner. No deployment, push, inference or Gmail/calendar write.
- Review: weather client requests Fahrenheit and returns F metadata; a unit-specific cache prevents an existing Celsius cache from being reused. The morning briefing labels the values °F, and skill/README guidance agrees. Focused weather-tool/cache and actual-briefing checks fail before the fix and pass afterward (native exits 1 and 0). The generated briefing is captured separately and the original replay artifact is restored. [Validation](evidence/checks/weather-fahrenheit-2026-11-09.json). L59 records the owner decision. Existing assignment/documentation changes remain outside the commit. Production needs a later deployment of this source change; no push or deployment occurs in this task.
- Practice: [Telegram delivery passes](evidence/checks/weather-fahrenheit-2026-11-09-practice.json), message 130. The updated production client and briefing generator run locally with live Los Angeles weather (61.2–88.7 °F). Other sections use an explicitly labeled empty sample dataset. No model call, Gmail/calendar access or production report marker changes occur. Concurrent Phase 6 documentation edits remain unstaged.
- Format follow-up: the owner requests explicit high and low labels. The briefing and weather skill use "High: 80 °F; low: 66 °F" with the returned values. The existing briefing check verifies both labels and their correct values; original range-format evidence remains unchanged. [Format validation](evidence/checks/weather-fahrenheit-2026-11-09-high-low.json) records the focused check and revised practice delivery. This follow-up is committed directly to main; deployment and push remain pending.

## P5 owner-accepted completion: November 7, 2026

- Owner decision: Phase 5 is complete with the existing results. The request for additional Gemma/Jev runs is withdrawn. Invitation recall of 48/51 (94.1%), documented failures and the existing evidence are accepted for phase completion; no model calls are required.
- Scope-change L57: PRODUCT_SPEC 11.1 owns this acceptance decision; section 5.6 points to the phase-specific exception. SCOPE marks P5-7 done. EVALUATION.md, README.md and report entry points state the present completion status. Historical scores/gates, model-route qualification, exposed-data limits and disabled Jev remain unchanged.
- Allowed paths: WORK.md, SCOPE.md, EVALUATION.md, README.md, docs/PRODUCT_SPEC.md, simulator/README.md, current-status notes in reports/, and new evidence/checks/phase5-owner-acceptance-2026-11-07*; ignored scratch/phase5-owner-completion/. No implementation, corpus, expected answer, model setting, deployment, account write, Phase 6 action or main push/merge. Push the documentation to the existing PR branch and update its description under the owner's standing authorization.
- Acceptance: verify all P5 items are done, L57 and completion notes agree, original native evidence and source remain intact, report tables are unchanged, local links resolve and no secret pattern appears. Record owner acceptance separately from the preserved automated gate result.
- Review: Phase 5 is complete under L57; P5-1 through P5-8 are done. [Owner acceptance](evidence/checks/phase5-owner-acceptance-2026-11-07.json) records the accepted evidence and 94.1% invitation result. [Documentation verification: PASS](evidence/checks/phase5-owner-acceptance-2026-11-07-validation.json) checks status, unchanged metric tables/native evidence/code/corpus, historical report bodies/catalog, 13 new links and secret patterns. No additional model calls run. Existing failures and independent-qualification limits remain disclosed; Jev stays disabled. The historical automated gate is preserved. Phase 6 is untouched. Proposed Backlog items: none.

## P5 final evaluation report and branch handoff: November 7, 2026

- Owner request: write a concise present-focused final evaluation; organize experiments by run date outside code directories; include all local dependencies on one branch, push that branch and open a clear PR. No push or merge to main.
- Traceability: P5-7; PRODUCT_SPEC 11.1/11.4. Allowed paths: EVALUATION.md, WORK.md, reports/ and new evidence/checks/final-evaluation-report*; ignored scratch/final-evaluation-report/. Preserve every existing scored/checkpoint/audit file and historical run report. Existing reports/ and evidence/ remain the experiment locations; scratch scripts remain ignored.
- Approach: make the root report the current reader-facing summary for all evaluated models; keep raw model answers, application replay, provider failures and qualification limits separate. Add a dated report/evidence catalog without relocating immutable evidence or changing code, answers, thresholds or corpus. Briefly explain multi-day NIM testing. No inference, deployment, account writes or Phase 6 work.
- Acceptance: verify summary numbers against native evidence/replay, resolve new Markdown links, catalog all preserved Phase 5 experiment artifacts, verify their hashes and unchanged code/corpus, check diff/credentials, then commit. Fetch and audit branch ancestry; push only phase/5-nim-retry and open a PR against main with prior repair/validation work included.
- Review: complete. EVALUATION.md presents current model/application results, per-class recall, screening, time/extraction, latency, usage, billing and acceptance limits. Gemma/Jev saved-answer replay is explicitly separate from fresh NIM inference. reports/evaluation/README.md orders 16 run/check groups; runs.json catalogs 241 preserved artifacts with Git content IDs. previous-root.md retains the earlier status log. Original reports, scored files, checkpoints, diagnostics and code/corpus stay unchanged; temporary scripts remain ignored.
- Validation: [PASS](evidence/checks/final-evaluation-report-validation.json). Native/replay numbers match; 66 local links resolve; all catalog content IDs and historical coverage match; the archived log is preserved; no secret pattern is found. Main refs stay at 8c65b6a. All seven prior commits absent from main are already ancestors of this branch; no other local branch has missing dependencies. The owner authorizes branch-only push and PR publication. No inference, deployment, real account action, main merge/push or Phase 6 work occurs. Phase 5 acceptance remains blocked; Jev stays disabled. Proposed Backlog items: none.

## P5 NIM repaired-source evaluation: November 7, 2026

- Owner request: finish NIM evaluations on the new day. Continue the authorized development and final-set measurements on repaired source; no Phase 6 work. Base: clean phase/5-nim-retry at 15b1563; inference code matches repair 68cac81. Main and other worktrees remain intact.
- Scope: NIM only, frozen current client/prompts/models/settings/scorer/answers/corpus. Development: 231 emails, 295 tasks. Reused final set: simulator/data/qualification, 561 emails, 718 tasks. These are fresh provider measurements on exposed data, not new independent held-out qualification. No Gemma/Jev rerun, code fix, corpus authoring, model download, production enablement, deployment or account writes.
- Allowed paths: WORK.md, EVALUATION.md, SCOPE.md (Phase 5 status only), reports/nim-evaluation-2026-11-07.md, pointers in reports/performance-comparison.md and reports/phase5-final-repairs.md; new evidence/checks/nim-evaluation-2026-11-07* and evidence/routing/benchmark-dev-nim-2026-11-07* or benchmark-test-nim-2026-11-07*; ignored scratch/nim-evaluation-2026-11-07/. Preserve all earlier scored/checkpoint/audit artifacts.
- Network: existing NVIDIA NIM model-list/inference endpoints with the authorized ignored credential file. Capture safe status/allowlisted quota headers without credentials or response text. Verify all three task shapes before the full run. A refused preflight gets a separately recorded cooldown check; do not submit a full sweep while every relevant request remains refused. No account-plan or model change.
- Run: sequential native CLI benchmarks, split dev then split test, models nim, threshold 0.8, default 2.2-second minimum spacing, strict compact JSON, temperature 0, thinking disabled, max_tokens 1200 and timeout 60s. Reserve fresh output names, freeze source/corpus/input hashes, retain native exits/checkpoints/attempts and provider failures. Stop any unchanged refusal sweep only if sustained refusals make remaining calls futile, retaining an explicitly partial record and handoff.
- Acceptance: validate unique coverage and checkpoints, recompute scores, verify frozen inputs/source and preservation; compare raw labels to earlier raw labels and application fields separately; report class/stage/time/copy correctness, response time, usage, unmeasured billing and source-linked failure cases. Update the root guide and honest Phase 5 status, commit results locally, then stop. No merge or deployment; a previous branch push is not a Phase 6 authorization.
- Preflight: PASS at frozen ea04a09, Node v22.23.2. Primary and backup models are listed; T3 extraction, the previously cut-off T2 case and T1 screening all succeed on the first check, with no quota/reset headers. Full native development then final-set repeats run under the existing phase2 adapter with passive HTTP status/header observation. [Run report](reports/nim-evaluation-2026-11-07.md) is updated with results as they finish. Review and validation are recorded below.

- Review: both native runs complete at ea04a09, exits 0, with exact unique/checkpoint coverage (295 development, 718 final). Development classification is 204/210 raw and application-correct. Final classification is 475/510 raw and 479/510 application-correct. NIM has one recovered whitespace loop, one development HTTP 502 and seven intermittent final extraction refusals. There is no terminal classification failure. All refused IDs, expected outputs, sources, raw/application errors, attempts and HTTP observations remain in fresh evidence; no failed row is replaced.
- Findings: repaired guards damage no raw-correct label. Final offers/rejections are 51/51; invitations 48/51 miss the 95% bar. Information-request recall regresses; source-copy violations remain. Every named audited development group has correct application fields. Previous raw labels, current raw labels and old-answer application replay remain separate. Jev is neither rerun nor enabled; billing stays unmeasured. Exposed/reused wording prevents new independent qualification.
- Validation: [run integrity](evidence/checks/nim-evaluation-2026-11-07-validation.json) records native exits, recomputed metrics, fixed hashes, preserved earlier artifacts and credential exclusion. [Actual phase gate](evidence/checks/nim-evaluation-2026-11-07-phase5-gate.txt) records LOCAL_GATE=PASS, PHASE_GATE=BLOCKED, native exit 1; all named gate files exist, but the combined scored record is partial. P5-7 remains blocked on quality/qualification. Unchanged implementation tests are not repeated. No code/settings/corpus change, deployment, main modification, push or Phase 6 action occurs. Proposed Backlog items: none.

## P5 final repairs and closeout: November 6, 2026

- Owner authorization: carry out the proposed Phase 5 repair/validation pass and wrap up Phase 5; do not perform Phase 6. Base: phase/5-nim-retry at 1e59886, clean. Existing main and other worktrees remain intact.
- Traceability: P5-7; PRODUCT_SPEC 5.2, 5.5-5.6, 6.1, 6.7, 11.1/11.4; L50/L53-L55. Restore source-supported labels and explicit interview endpoints without changing the label contract, expected answers or corpus. Diagnose incomplete NIM output in the shared client; verify the existing NIM failure -> provisional Gemma -> queue/recheck path with controlled services.
- Allowed paths: pipeline/src/evidence.ts, pipeline/src/temporal.ts, pipeline/src/tasks.ts and directly affected routing/client code if diagnosis requires it; relevant tests/; WORK.md, SCOPE.md, EVALUATION.md, docs/PRODUCT_SPEC.md, simulator/README.md, reports/performance-comparison.md, reports/phase5-closeout.md, new reports/phase5-final-repairs.md; new evidence/checks/phase5-final-repairs* and evidence/routing/phase5-final-repairs*; ignored scratch/phase5-final-repairs/. Simulator gate code may change only if needed to correctly report preserved separate runs, never to bypass qualification requirements.
- Network: local Ollama and existing NVIDIA NIM credentials for bounded development-only diagnostics/verification after local checks. Public NVIDIA documentation/model cards may be read. If NIM refuses the availability check, record the provider block rather than repeat a full refused sweep. No new final-set inference, corpus authorship/edit, model download, production Jev enablement, deployment, live Gmail/Calendar/Telegram writes, merge, push or Phase 6 action.
- Acceptance: source-linked replay of every preserved development/final model response through repaired application code, separately labeled as regression evidence; focused negative/injection/time ambiguity checks; controlled production-factory fallback and queued recheck checks; bounded real development verification when available; preserved native scored artifacts/corpus; actual Phase 5 gate outcome and remaining barriers. Reused/exposed cases never become new blind qualification. Do not call Phase 5 accepted merely because implementation checks pass.
- Evidence handling: run test entrypoints directly with fresh evidence filenames; if an integration runner overwrites tracked fixture/check evidence, preserve original bytes first and restore them after capturing the new run. Every native exit and provider failure remains explicit. Missing billing remains unmeasured.
- Review: repair implementation and local validation complete at 68cac81; the Phase 5 handoff is complete with P5-7 blocked. Source-supported offer/rejection/invite wording, ending/finishing endpoints, compact NIM output and one changed-format whitespace retry are covered by the shared production/evaluation path. Strict schemas, output budget, privacy, approvals and existing local/queue/recheck behavior remain intact. L56/F77 record the output repair and its evidence boundary.
- Controlled results: simulator/Phase 2 integration, Phase 4 local regression and Phase 3 controls pass with native exit 0. Thirty-eight overwritten original artifacts are captured under the new prefix and restored byte-for-byte. Replaying six preserved result files retains every raw-correct category, repairs all four development ending endpoint pairs and causes no checked field regression. The latest final-set application label replay is Gemma 507/510, Jev 508/510 and NIM 456/510; native scores stay unchanged. These are application regressions on exposed cases, not new model accuracy or independent qualification.
- Real development verification: 14 selected tasks per provider at pinned 68cac81. Gemma completes 14/14 correctly; installed e4b digest matches the recorded model. NIM returns one correct screening answer, refuses extraction with HTTP 429 and stops, leaving 12 unmeasured. Native verification exit 2 accurately records partial coverage. Earlier bounded diagnosis observes the whitespace loop and a correct compact-output response on one development case; it does not establish broad NIM recovery. No full benchmark or final-set inference is repeated.
- Gate/handoff: [repair closeout](reports/phase5-final-repairs.md), EVALUATION.md and the performance/closeout pointers record the final state. [Actual gate](evidence/checks/phase5-final-repairs-phase-gate.txt) gives LOCAL_GATE=PASS, PHASE_GATE=BLOCKED and native exit 1. The original combined scored file exists but is partial; the separate NIM retry and post-repair replay do not make it qualifying evidence. Source-matched provider measurement and new unexposed wording for independent qualification remain unmet. SCOPE.md names provider/qualification, not the stale owner-deferred reason. Phase 6 is not started; no deploy, real account write, Jev enablement, model download, merge or push occurs. Billing remains unmeasured. Proposed Backlog items: none.
- [Closeout validation](evidence/checks/phase5-final-repairs-closeout-validation.json): PASS for preservation, pinned source, regression evidence, honest provider-blocked coverage and credential scan (70 files, no key match). Every named Phase 5 gate file exists. This validates the handoff; it does not turn PHASE_GATE=BLOCKED into acceptance.

## P5 NIM free-tier limits research: November 6, 2026

- Owner request: note the free NVIDIA NIM plan and research the limit behind the refused requests. Scope: public NVIDIA documentation/catalog/forum guidance and existing attempt evidence; no new inference, code, settings, credential, deployment or account changes.
- Allowed paths: WORK.md, EVALUATION.md, reports/final-evaluation-nim-retry-2026-11-06.md, evidence/checks/nim-retry-2026-11-06-free-tier-research.json and ignored scratch/nim-retry/. Keep published limits separate from the account's unmeasured enforced limit/reset. Preserve native evaluation evidence. Commit documentation locally; no merge or push.
- Review: complete. The [final-set report](reports/final-evaluation-nim-retry-2026-11-06.md#free-tier-limit-research) owns the sourced note; EVALUATION.md links it. NVIDIA confirms an upper free-tier ceiling of 40 requests/minute and model/demand-dependent enforcement. Public catalog page data contains 10,000/day wording, but the account's daily allowance, any hourly allowance and reset time remain unverified. Official troubleshooting names our exact Lightning model as susceptible to demand-related 429/503/timeouts. Observed refusals after 1,001 recorded attempts do not establish a 1,000/day rule. [Research evidence](evidence/checks/nim-retry-2026-11-06-free-tier-research.json) retains the source URLs and public-page hash. Documentation only; frozen outputs stay unchanged. No inference or credential access occurs.

## P5 NIM retry: November 6, 2026

- Owner request: retry yesterday's failing NIM evaluation, begin with development data, complete that run and report whether NIM works. The 19:12 Pacific commit 815a711 records a different, partial 561-email final test; scope clarification is offered before any final-test call.
- Updated owner instruction: "run nim on both" authorizes both sets. Finish development first: 231 emails and 295 predictions (64 triage, 210 classification, 21 extraction). Then run a separate fresh NIM-only final-set retry: simulator/data/qualification, split test, 561 emails and 718 predictions (157 triage, 510 classification, 51 extraction). Requests stay sequential; yesterday's partial results remain intact.
- Worktree: hw3-wt/phase-5-nim-retry; branch phase/5-nim-retry, based on origin/main 8c65b6a. Existing phase/5 and closeout worktrees stay intact. The suffix avoids replacing their branches. Model client, task instructions, scorer and adapter match dda738f.
- Allowed paths: WORK.md, EVALUATION.md, reports/development-evaluation-nim-retry-2026-11-06.md, reports/final-evaluation-nim-retry-2026-11-06.md, evidence/checks/nim-retry-*, evidence/routing/benchmark-dev-nim-retry-2026-11-06*, evidence/routing/benchmark-test-nim-retry-2026-11-06*, and ignored scratch/nim-retry/. No implementation, prompts, corpus, expected answers, model settings or threshold changes during either measurement.
- Network: NVIDIA NIM model-list and inference endpoints using the existing ignored credentials. Locked dependencies restore from the local npm cache. No Gemma/Jev inference, model downloads, deployment, account writes, merge or push.
- Preflight: verify source/model settings, corpus hashes and eligible IDs; inspect authenticated model availability and real development-task responses. If the service refuses every preflight task, preserve those failures and report the external block instead of submitting an unchanged sweep of refused requests.
- Run: separate fresh NIM-only development and final filenames, threshold 0.8, existing 2.2-second request spacing and bounded client retries. Retain native exit status, checkpoints and attempts. Missing billing stays unmeasured.
- Acceptance: complete unique coverage for both runs; checkpoint/final equality; unchanged evaluated inputs and source; raw-versus-application comparison against the last development follow-up and the partial final measurement; explicit provider failures, timing/usage and case references. Existing code checks need no repeat because implementation is unchanged.
- Pause record: development completes before the owner pauses final-set inference at 21/718 screening predictions. Those 21 rows have no call failure or HTTP 429; remaining tasks are unscored. Native CLI exit is unavailable after forced process termination; outer launcher exit 1 is separate. The [pause receipt](evidence/routing/benchmark-test-nim-retry-2026-11-06-pause.json), native reservation/checkpoint and partial snapshot remain intact. No inference occurs during the pause.
- Resume instruction: the owner says "ok continue." The pause ends. The native CLI has no checkpoint-resume option, so a fresh final-set run uses the suffix -resumed and measures all 718 predictions. Its 21 repeated screening cases remain separate from the preserved paused attempt; the complete development run is not repeated. Recheck every frozen source/corpus hash and the configured provider identity before inference. No implementation or setting changes occur. The final report names both attempts and their separate time windows.
- Final review: both native runs complete with exit 0 and unique coverage; evaluated revision f74add6. Development: 295/295 predictions; eight failed calls (seven output cutoffs, one timeout), no HTTP 429; raw/application categories 195/210 versus prior 201/210, screening 62/64, extraction 21/21. All ten acknowledgement/absence cases, five offers, both start/finish interviews and work trial pass; the existing four ending-parser cases still lose endpoints. [Development report](reports/development-evaluation-nim-retry-2026-11-06.md).
- Final-set result: 718/718 predictions; raw categories 454/510, application categories 429/510, screening 134/157 and extraction 5/51. Seventy-five calls fail: 63 HTTP 429 (17 classification, 46 extraction), ten output cutoffs and two timeouts. First refusal is at prediction 643 after 1,001 recorded inference attempts in this session; account total, enforced limit and reset time remain unmeasured. Application checks damage 27 correct categories and correct two wrong ones. All 51 raw offers are correct; the application discards 13. On yesterday's 80 usable classifications, raw correctness remains 78/80. [Final report](reports/final-evaluation-nim-retry-2026-11-06.md).
- Evidence: development and -resumed final records, exact checkpoints, native receipts/logs, source/corpus/input manifests, attempt exports, comparisons and source-linked failure inventories. Development inventory: 50 affected task rows across 49 emails; final inventory: 204 across 193. Final provider-reliability JSON and refusals CSV identify every HTTP 429. Checks in evidence/checks/nim-retry-2026-11-06-*-integrity.json verify coverage, checkpoint equality, recomputed scoring and frozen source/corpus. The paused 21-row attempt and every prior tracked evaluation/audit artifact remain intact.
- Final validation: [PASS](evidence/checks/nim-retry-2026-11-06-final-validation.json) for native completion, source/corpus preservation, checkpoint equality, scoring, refusal inventory and paused/development evidence preservation. Credential scan finds no NVIDIA key in the 35 scanned output/doc files. No evaluation process remains active. This PASS establishes evidence integrity, not provider reliability or rubric acceptance.
- Handoff: EVALUATION.md owns the current overview and sequence. Complete NIM retry coverage does not pass P5-7: provider refusals and category-recall failures remain. Jev calibration/production eligibility and deployment are unchanged. Actual billing is unmeasured. No implementation, prompt, threshold, corpus, expected-answer or dependency change occurs; unchanged code checks are not repeated. No model download, account write, deployment, merge, push or next fix pass occurs. Proposed Backlog items: none.

## P2/P5 NIM answer format and follow-up evaluation — review

- Status: requested shared-source fix and NIM development follow-up are complete. Fix ede81f4 replaces arbitrary-JSON mode with provider-enforced answer fields; compatibility commit 99bb774 keeps provider-unsupported array uniqueness in local validation. Both commits name the answer-template problem. EVALUATION.md is the present-tense guide to the first evaluation, audited fixes, second full evaluation and this NIM-only follow-up.
- Shared production/evaluation behavior: benchmark adapters and the actual production job factory use the same client. Safe rejection reasons retain usage/completion metadata without response text. Existing schema/date/source/privacy checks, retries and HTTP-404 backup remain intact. The 58 controlled checks and 14 focused Node 24.22.1 checks in the cached pinned container pass; corrected live synthetic probes accept all five production time/writing formats. These checks establish source/runtime compatibility, not a hosted rollout or factual writing quality. The first preflight's uniqueItems HTTP 400 remains saved.
- Frozen measurement: 99bb774, same primary NIM identity, 231 development emails, 295 unique task rows, 304 retained attempts and native exit 0. Coverage/checkpoint/metric/source-preservation checks pass. No answer-shape mismatch appears in the run. Eleven cut-off attempts reach the unchanged 1,200-token cap; seven recover and two terminal failures remain scored. Subsequent unchanged diagnostic requests return valid answers without replacing those failures.
- Results owner: [reports/development-evaluation-nim-format.md](reports/development-evaluation-nim-format.md). T1 is 62/64; T2 raw/application labels are 201/210, versus original raw 199/210 and second raw 97/210; T3 is 21/21. All 21 invite stages and 55 deadlines are application-correct. Source-copy compliance is 109/137; 28 computed time fields include five wrong instants that independent application parsing corrects. Seventeen raw non-invite stages are normalized away. Seven valid other_job labels remain wrong, and the separate ending parser still withholds endpoints on four interviews. The inventory contains 42 affected development rows with sources and expected/actual outputs.
- Evidence: evidence/routing/benchmark-dev-nim-format.json and .json.rows.jsonl; -manifest.json, -execution.json, -run.log, -analysis.json, -failures.json and -cutoff-recheck.json. evidence/checks/nim-format-integrity.json/.txt own the final verification; nim-format-local-compatible.txt, nim-format-container.txt and nim-format-live-production-schemas-verified.json own the controlled/runtime/provider-format checks. Prior evaluation, audit and fixture evidence remains intact.
- Limits: running cloud image, deployment configuration, corpus/answers, category rules, source parser, scoring, threshold and dependencies are unchanged by the measured fix. Billing is unmeasured. The held-out split remains unused; 54 overlapping families still prevent independent qualification. Jev stays disabled. No account writes, model downloads, rollout, merge or push occur. The task ends with the results handoff; no unrelated fix pass follows. Proposed Backlog items: none.

## P2/P5 NIM answer format and follow-up evaluation — brief

- Owner request: fix the reproduced NIM answer-template confusion in the shared evaluation/production path, document the issue and evaluation sequence in present tense, commit the changes, then rerun NIM development evaluations. Baseline: phase/5 at 4cb6730. Existing inference authorization covers the NIM endpoint and ignored provider credentials; no held-out inference or production rollout is requested.
- Approved behavior: PRODUCT_SPEC L55 / 5.2. Enforce the expected answer through NVIDIA's response-format control, request answer values directly, retain strict application/source/privacy checks, and record safe rejection reasons/usage without response text. Keep model identities, category rules, corpus, expected answers, scoring and threshold unchanged for the rerun.
- Allowed paths: router/clients.ts; directly affected tests/ for router, task, simulator and production job verification; docs/PRODUCT_SPEC.md; EVALUATION.md; WORK.md; new reports/development-evaluation-nim-format.md and evidence/routing/benchmark-dev-nim-format*; new evidence/checks/nim-format*; ignored scratch/nim-format-fix/. Preserve all previous evaluation/audit/check artifacts. No dependencies, unrelated parser/label fixes, deployment configuration, PROCESS_LOG.md, merge or push.
- Verification: actual shared-client requests from the benchmark and production task entrypoint, exact response-format/schema transmission, refusal of schema-shaped answers, safe failure reasons and retained usage, 404 fallback/429/privacy/date checks, production writing/time schemas. Commit the tested fix before inference; freeze source/settings/hashes and rerun only NIM T1-T3 on the 231 dev emails (295 eligible rows), with unique coverage/checkpoints/native exit verification and comparison to both prior NIM runs.
- Documentation: EVALUATION.md indexes the original November 3 evaluation, audited fixes, the November 5 second evaluation, the answer-format diagnosis and this NIM-only follow-up. Reports retain their own measurements. Shared production source is verified locally; the current running cloud image is not changed or claimed verified by this work.

## P5-7 development rerun after audited fixes — review

- Status: requested real development measurement complete at evaluated commit cc69928 (full SHA in the manifest); native Node exit 0. Integrity PASS covers 800 unique eligible rows, 231 development emails, checkpoint equivalence, recomputed metrics, application normalization and preserved source/corpus/original artifacts. This is a component benchmark; it does not close P5-7 or qualify the deployed assistant.
- Results owner: [reports/development-evaluation-after-fixes.md](reports/development-evaluation-after-fixes.md). Raw T2 labels: Gemma 200/210 → 206/210, NIM 199/210 → 97/210, Jev 200/210 → 210/210. Gemma triage is 64/64; both models' extraction is 21/21. NIM has 13 T1 and 108 T2 terminal JSON/schema failures; five valid T2 labels are also wrong. Conditional valid-answer accuracy does not replace full-denominator scoring.
- Audited cases: Gemma/Jev correct all ten acknowledgement/absence cases; NIM returns five correct and five terminal failures. Gemma retains all five audited offers and both start/finish endpoint pairs, and fixes work_trial. Jev retains all five offers and every invite stage. NIM supplies only one valid audited offer and no valid answer for either start/finish case or work trial. New issues are recorded, not repaired: four Gemma receipt-label regressions; four source-parser failures on ending; five invented NIM deadlines correctly withheld by source validation.
- Evidence: evidence/routing/benchmark-dev-after-fixes.json and its .rows.jsonl retain scored rows/955 attempts; -manifest.json freezes models/settings/source hashes; -execution.json captures native exit; -analysis.json compares raw outputs and revisits every audited ID; -failures.json inventories 143 affected model/task rows across 131 emails with expected/actual outputs and sources; -application-review.json proves the ending regression using saved responses only. evidence/checks/benchmark-dev-after-fixes-integrity.json and .txt record executable verification. Scratch helpers remain under scratch/phase5-after-fixes/.
- Interpretation: version-1 and version-2 application/calibration scores differ; the report compares raw labels directly and uses a separately labelled baseline replay for deterministic attribution. Jev is the strongest development label/stage candidate, but its actual temporal/hybrid route remains unmeasured. Billing is unmeasured, not zero. Fifty-four overlapping wording families still prevent independent held-out qualification; development has only 21 examples per job class.
- Preserved boundaries: existing controlled tests were not repeated because implementation/dependencies are unchanged. No prompt/model/threshold/answer/corpus tuning, held-out inference, download, deployment, production Jev enablement, email/calendar write, merge, push or follow-up fix pass. Stop after committing/reporting this measurement. Proposed Backlog items: none.

## P5-7 development rerun after audited fixes — brief

- Owner request: measure the frozen audited fixes with real installed Gemma e4b, NVIDIA NIM and Jev on the development split only. Baseline: phase/5 at cc69928; controlled validation is already complete. Preserve newer work and all prior evaluation/audit artifacts.
- Allowed paths: new evidence/routing/benchmark-dev-after-fixes* records, evidence/checks/benchmark-dev-after-fixes* verification, reports/development-evaluation-after-fixes.md, WORK.md; ignored scratch/phase5-after-fixes/ execution and analysis helpers. Use fresh names if occupied. No implementation, prompt, model, threshold, answer, corpus, dependency or deployment changes.
- Authorized targets: local Ollama, existing NVIDIA NIM and Vercel AI Gateway inference endpoints using the existing ignored env file. Keep secrets out of outputs. No held-out inference, downloads, production Jev enablement, account writes, deployment, merge or push.
- Acceptance: preflight revision/settings/model/source/corpus provenance; native exit code; unique complete dev coverage and checkpoint/attempt retention; raw-to-raw baseline comparison; audited-case review; accuracy/recall/stage/time/source-copy/latency/usage/calibration and linked case-level failure inventory. Separate model errors from application/scoring changes; billing remains unmeasured when absent. Reused wording prevents independent held-out qualification. Commit results and handoff, then stop without another fix pass.

## Audited fix validation — review

- Status: local regression/integration verification PASS for fix 31f8f5e at checked HEAD c65546d. No implementation correction was needed. reports/audit-fixes.md owns the results and their limits; evidence/checks/audit-fixes-validation.json indexes the executable checks.
- Completed: targeted temporal/Jev/task/benchmark/corpus suites; simulator/integration.ts verify (including Phase 2 and foundation checks); pipeline/phase4.ts verify; aggregate Phase 3 controls. These prove controlled processing, orchestration and approval behavior with synthetic/loopback services, not real-model robustness or present hosted health.
- Original-case replay: evidence/checks/audit-fixes-replay.json records passing offer, interview-time and historical-event grading cases using saved raw predictions. The current corpus is correctly refused for independent test inference before any adapter call; fresh held-out wording remains required.
- Preserved: source/fixtures, corpus/splits, original evaluation/audit inputs, dependencies and imported instructor/runtime work. No real-provider evaluation, account writes, Docker rebuild, deployment, held-out inference, merge or push occurred. Real development inference and source-matched smoke qualification remain pending.

## Audited fix validation — current brief

- Owner request: run code/regression tests for fix commit 31f8f5e. This authorizes local synthetic and loopback checks and corrections needed for failing checks; it does not authorize real-model evaluation, Google/Telegram writes, deployment, held-out inference, merge or push.
- Baseline: phase/5 at c65546d. Run temporal, Jev, model-task, benchmark and corpus tests first, then relevant pipeline/simulator integration checks. Diagnose any failures before rerunning affected checks. Preserve original scored/audit records, corpus, splits and imported runtime/PDF work.
- Allowed paths: existing fix implementation and affected tests from the preceding brief if a failure requires correction; evidence/checks/ and other standard local-check artifacts generated by those runners; reports/audit-fixes.md and WORK.md for the validation outcome. Scratch diagnostics stay in scratch/phase5-fix-validation/.
- Acceptance: inspected passing targeted and integration outputs, plus clear limits on what synthetic checks establish. Model instruction adherence/accuracy, hosted behavior and independent holdout qualification remain separate. No claim of all fixes working until the relevant checks actually pass.

## P2/P5 audited fixes — single-commit brief

- Owner request: fix the answer/instruction audit issues, put all changes in one commit, then stop. No tests, evaluations, provider calls, deployment checks or phase gates run until the owner requests them. This overrides the normal run-before-completion workflow for this commit; implementation is unverified, not accepted evidence.
- Baseline: phase/5 at ed215f8, preserving the imported instructor PDF and b4b9831 runtime work. Approved clarifications L53/L54 record the reviewed label/stage and benchmark contracts before implementation; no new feature or dependency.
- Allowed paths: pipeline/src/core/classification.ts, pipeline/src/tasks.ts, pipeline/src/evidence.ts, pipeline/src/temporal.ts, router/jev.ts, router/clients.ts (reply metadata only if needed), simulator/src/phase2-models.ts, simulator/src/benchmark.ts, simulator/src/corpus-families.ts, simulator/src/gate.ts, affected tests/, docs/PRODUCT_SPEC.md, docs/SIMULATOR_SPEC.md, simulator/README.md, reports/audit-fixes.md, pointers in the existing audit report, WORK.md. Preserve corpus/index/split bytes, original evaluation/audit evidence, all other runtime/deployment implementation and PROCESS_LOG.md.
- Implement: shared label/stage criteria and production benchmark prompts; real-offer source acceptance with existing negative/injection defenses; explicit finish endpoints; label-dependent scoring and raw/effective metrics; source-copy diagnostics and consistent calibration target; automatic family-overlap diagnostics/refusal of contaminated held-out qualification. Add regressions for the later test run without executing them.
- Validation status: pending by owner instruction. Family-overlap prevention does not manufacture a fresh holdout: existing repeated wording remains an explicit data prerequisite. No model-quality improvement or completed qualification can be claimed before reruns.
- Qualification proof compatibility: router/gate.ts and its control-flow fixtures are included so a legacy proof lacking family isolation or the corrected calibration target cannot accidentally enable Jev. No live qualification evidence is created.
- Implementation handoff: reports/audit-fixes.md maps every finding to its edit and the prepared regressions. Static diff review only; no executable validation or new evidence was produced. Corpus, original results and imported runtime/PDF changes are preserved. Commit once and stop; the next owner request controls test execution.

## Phase 5 runtime integration review — 2026-11-03

- Owner request: preserve main's b5e4cc4 instructor PDF and include b4b9831 runtime/documentation safeguards without replacing Phase 5 work or reimplementing simulator changes. This separately authorizes importing the named commit's paths; it does not authorize audit fixes or a deployment.
- Imported commits: b5e4cc4 was already preserved as 1ea7973; b4b9831 is e53f7c4. Answer-key audit was committed first as 589b173. WORK.md and reports/performance-comparison.md had documentation conflicts; both agents' additions survive. Other imported files match b4b9831, and the PDF matches b5e4cc4.
- Verification: all current boot/config/sim-benchmark test files ran together through node --no-warnings --test; checks passed. evidence/checks/answer-audit-integration.txt and evidence/routing/answer-audit-integration.json record preservation, conflict resolution, tested boundaries and the one operating-document hash difference from the old evaluation manifest.
- Simulator, pipeline implementation, router, dependencies, corpus, scored predictions and audit inputs are unchanged. The imported pipeline/README.md is operating documentation. Hosted deployment and attended Phase 6 acceptance remain pending; no audit fix, model rerun, account write, merge or push occurred.

## P5-7 answer-key and instruction audit review — 2026-11-03

- Status: requested review complete; fixes remain for a later owner-requested pass. [reports/answer-key-instruction-audit.md](reports/answer-key-instruction-audit.md) owns the verdict and recommendations. Review recommends keeping the shared-ten other_job labels; it distinguishes missing definitions from actual model mistakes, and code/scoring failures from both.
- Coverage: every stored mismatch reviewed against source/contract and reconstructed model input; actual client payload reconstruction proves Jev does not receive the long task instruction, key acknowledgement/absence sentences survive preprocessing, and the Gemma/NIM stage text conflicts with its allowed values. No real providers or credentials were used. The report also distinguishes correct UTC values from obedience to the source-copy instruction.
- Evidence: evidence/routing/answer-audit.json, answer-audit-payloads.json and evidence/checks/answer-audit.txt. The executable check printed PASS for coverage, input preservation, reproduced guard/parser failures, answer/source checks and unchanged frozen source/original evaluation artifacts. Semantic verdicts are review judgments, not a new approved specification.
- Boundaries: no code/prompt/label/split fixes, model reruns, held-out inference, account writes, deployment, merge or push. The separately requested b4b9831 runtime/documentation import follows this frozen review; simulator/pipeline/router/dependency/corpus implementation remains unchanged. Proposed Backlog items: none.

## P5-7 answer-key and instruction audit brief — 2026-11-03

- Owner request: check the evaluation's expected answers and actual instructions, report whether mismatches come from models or our setup, and leave fixes for a later pass.
- Revision: phase/5 at fd39045. Use the frozen 5905789 benchmark/runtime source and saved development predictions. Do not import concurrent main changes.
- Allowed paths: reports/answer-key-instruction-audit.md, a pointer/update in reports/development-evaluation.md, WORK.md, evidence/routing/answer-audit*.json, evidence/checks/answer-audit*.txt; ignored scratch/phase5-answer-audit/ for one-off reconstruction and verification. Preserve production/evaluator code, prompts, corpus, splits, baseline predictions/metrics, original reports and PROCESS_LOG.md.
- Method: inspect every mismatching development case; reconstruct exact model payloads from the frozen clients with local fake transports and placeholder credentials; compare stored truth, source text, preprocessing, schema, model instructions and returned values. Reproduce existing application/scoring behavior using saved predictions only. Distinguish clear mistakes, missing definitions, scoring-contract conflicts and uncertainty. Recommendations are review findings, not approved specification changes.
- Acceptance: executable coverage/provenance/instruction-reconstruction checks saved as evidence; case-level verdicts covering all 57 mismatch rows and plain-language report with exact counts, examples and next-pass targets. No network calls, real credentials, model reruns, fixes, relabeling, deployment, merge or push.

## P5-7 development evaluation review — 2026-11-03

- Status: requested development evaluation complete; full P5-7/Phase 5 qualification remains open. Read [reports/development-evaluation.md](reports/development-evaluation.md) first. It owns the measured results, diagnoses, Jev assessment and next-agent instructions. This was a component/model-task comparison, not an executed full hybrid pipeline or deployed test.
- Evaluated harness commit: 5905789, from production baseline a5b405c. Gemma e4b/NIM run T1-T3; Jev runs T2 label/stage only. All 800 planned development predictions are present, with zero terminal model-call failures. The 561 test messages were not sent for inference. No production code, prompt, corpus truth, route or deployment changed.
- Evidence map: evidence/routing/benchmark-dev.json is the scored record; benchmark-dev-manifest.json freezes sources/corpus/selection/settings; benchmark-dev-analysis.json holds recomputed metrics, diagnosis groups and the explicitly offline Jev-threshold counterfactual; benchmark-dev-failures.json links every mismatch to synthetic source and expected/actual outputs; benchmark-dev-production-replay.json distinguishes recorded-response code replay from live inference. The report explains raw versus application outputs, an existing corpus field-contract discrepancy and unsupported/missing comparisons.
- Acceptance: node tests/check.ts sim-benchmark -> PASS, including normalization parity, row checkpoint equivalence, eligibility/scoring behavior and sanitized failures. evidence/checks/benchmark-dev-integrity.txt -> PASS for exact coverage, development-only IDs, recomputation, checkpoint equivalence, unchanged hashes and zero production-code diff. Integrity PASS is not model qualification.
- Invocation caveat: the original PowerShell launch wrapper returned exit 1 despite complete validated scored output. Its log has the Node experimental SQLite warning; a warning-only local reproduction returns native exit 0 and PowerShell success=false under the same redirection. The original native exit was not captured. Do not relabel this as a clean launcher exit or as a model-call failure; details are in the report/manifest.
- Owner steering: added the unchanged instructor setup PDF by cherry-picking main b5e4cc4 as 1ea7973 during the run. Only that PDF was imported; phase work and evaluated source hashes were preserved. Jev is an inclusion candidate for discussion, with measured strengths, other_job errors and calibration limits documented; it was not enabled.
- Owner's shared-error question led to an exact ID/wording audit. The report and benchmark-dev-error-overlap.json distinguish repeated label-boundary cases awaiting adjudication from confirmed application defects, and record targeted wording-family overlap across dev/test. No labels, split or original scores changed. Final review observed concurrent uncommitted main work; none was imported into this frozen evaluation.
- Boundaries: no account writes, cloud operations, held-out scoring, model download, production tuning, merge, push or PROCESS_LOG edit. Follow-up fixes require the owning implementation brief. Proposed Backlog items: none.

## P5-7 development evaluation — 2026-11-03

- Owner request: run the development evaluation and write results clearly enough for future agents to reproduce and diagnose. This authorizes actual laptop Ollama, NVIDIA NIM and Vercel AI Gateway calls; the held-out test split, production deployment and account writes are out of scope.
- Branch: phase/5, advanced from its historical simulator base to main a5b405c before changes. Baseline production task/router code stays unchanged during evaluation; no tuning until results are recorded.
- Allowed paths: simulator/ (benchmark harness and adapter integration only), tests/sim-benchmark/, reports/ (development report and performance-report pointer), evidence/checks/ (evaluation integrity and runner checks), evidence/routing/ (development results, per-call metadata and provenance), WORK.md; ignored scratch/phase5-development/ for execution helpers and private diagnostics. Preserve corpus, production pipeline/router/plugin/deploy code, original smoke-check reports, PROCESS_LOG.md and test-split outputs.
- Method: validate runner behavior, preserve raw predictions, apply existing source-supported classification/time helpers before application-output scoring, record attempts/errors and usage coverage, pace provider calls, then score only dev rows. Report model-task results separately from deployed/end-to-end behavior. Synthetic benchmark cloud privacy exception follows PRODUCT_SPEC 7.3/11.1; do not claim production privacy from it.
- Acceptance: complete real dev results for installed Gemma e4b, NIM and Jev supported tasks; exact eligible denominators and model identities; recomputed metrics, linked failure inventory, provenance/source hashes, explicit dataset/scorer limitations and next-agent instructions. Missing provider access yields partial evidence with no invented scores. No held-out qualification, Jev enablement, merge, push or deployment.

## Current setup acceptance

- Owner authorization: all reported setup-guide corrections, direct work on main, commit and push. This supersedes the branch restriction for this task only. No deployment or attended account-write/run session is requested.
- Targets: local Docker, loopback fixtures and pinned npm/image registries. No live provider, Google, Telegram or deployment actions.
- Spec: PRODUCT_SPEC L51/L52; existing P1-2/P1-4/P1-5 and P6-1 through P6-9. No new feature, phase or dependency. The instructor PDF remains unchanged.
- Allowed paths: deploy/, tests/boot/, tests/config/, docs/PRODUCT_SPEC.md, docs/PHASE0_FINDINGS.md, docs/DEPLOYMENT.md, SCOPE.md, WORK.md, README.md, pipeline/README.md, security/AUDIT.md, reports/performance-comparison.md, relevant local check outputs under evidence/checks/, evidence/isolation/ and evidence/persistence/. Scratch holds one-off diagnostics. Preserve simulator code/corpus, PROCESS_LOG.md, fixed evaluation sources and historical evidence.
- Behavior: startup rejects absent/unsafe durable mounts; confirmed transport failures use bounded repair without restarting the gateway; native local context/thinking is explicit. Specs and Phase 6 acceptance define these controls.
- Acceptance: boot/config/forwarder/persistence/cloud/isolation regressions; pinned-image config validation; Docker startup/snapshot/restore. Synthetic checks do not establish deployed recovery, Gemma full-turn latency or 48-hour availability.
- Local checks: boot/config/forwarder/persistence/cloud/isolation and Phase 4 behavior checks print PASS. Pinned native adapter sends num_ctx=29000, think=false and eleven tool schemas; evidence/checks/native-ollama-config.txt records the synthetic response boundary. Built-image production startup refuses an ordinary bucket directory; evidence/checks/setup-startup-negative.txt records the negative control.
- Runtime acceptance: actual pinned command scheduling, report duplicate suppression, built-image CLI with networking disabled, startup isolation, graceful shutdown and fresh-state SQLite/workspace restore print PASS. Current artifacts are evidence/checks/phase4-runtime.json, phase4-container.json, phase4-boot.txt and evidence/persistence/snapshot-restore-local.txt. Cloud recovery and full Gemma tool-turn measurements remain pending.
- Gates: node pipeline/phase4.ts gate prints LOCAL_GATE=PASS / PHASE4_GATE=PASS; node deploy/local/phase1.ts gate prints LOCAL_GATE=PASS / PHASE_GATE=PASS. These gates inspect saved evidence; cloud artifacts do not establish present health.
- Current remaining work: Phase 5 measured benchmark/acceptance and Phase 6 preflight, attended checks, recovery rehearsal, soak, official run and packaging. The Phase 5 worktree remains independent; no simulator rework is part of this change.

## Phase 4 final fixes and deployment brief

- Owner request: fix the agreed timestamp path and remaining routing/injection failures; commit completed fixes, test locally, deploy, then test the deployed version. This supersedes earlier deferral of those fixes. Branch remains phase/4; no Git merge/push is requested.
- Approved design record: PRODUCT_SPEC L50 / 5.10. Existing P2 triage/classification, P3 Security and P4 acceptance items own the fixes; no new feature row is added. Source spans are transient; public UTC fields remain compatible. Resolve uncertainty through review, not relaxed matching or guessed offsets.
- Allowed paths: pipeline/, router/, plugin/ (shared validation/gate compatibility only), deploy/, tests/, package.json/package-lock.json (bounded date parsing and timezone conversion dependencies), docs/PRODUCT_SPEC.md (approved L50 and affected references), docs/DEPLOYMENT.md (verified rollout), security/AUDIT.md, README.md, SCOPE.md (affected statuses), WORK.md, reports/ (new follow-up evaluation; preserve original failed report), evidence/ (current checks plus new follow-up/live/deployment evidence), ignored scratch/phase4-finish/. Preserve PROCESS_LOG.md, persona, canonical simulator corpus and original routing-eval-50 artifacts.
- Targets: existing project csci-599-hw3/us-west1 instance job-assistant, its registry/bucket/named secrets and runtime identity; existing Google test account/calendar and owner Telegram; native laptop Gemma, NIM, Tavily, Open-Meteo; official dependency registries/docs. Read only required credentials. User-approved test-message retention persists; test-only calendar setup/cleanup may be repeated. No outbound email or attendee invitations.
- Sequence: implement and run targeted development checks; commit the fixes once complete; then run full local gates, fixed frozen 50-email evaluation plus date/DST/injection cases and local live checks. Deploy only after those results support it. Publish an immutable image, preserve/verify shutdown snapshot, enable required canary/job inputs, verify actual running digest and test actual deployed jobs/providers/Google/Telegram. Commit verification/handoff after testing; no code change is deployed without a preceding fix commit.
- Acceptance: automatic correct email-to-calendar matching and one interview reminder with cached prep, exact deadline conversion, no non-job cloud routing in the frozen sample, refused planted false offer/deadline, honest ambiguity handling, unchanged approval isolation, five converged scheduled jobs, restart recovery, actual cloud model/tool/job checks and owner Telegram acknowledgements. Record measured failures rather than changing labels/truth or weakening thresholds. Jev remains closed unless independently qualified.

### Final fixes — local review

- Fix commits: ff6b603 (L50), 4d7145d (source times and decision/privacy checks), dd9687a (factual fallback fixtures), 08d4a0f (label definitions and instruction filtering), cd2aff9 (assessment mapping and live prep-cache ordering). Each implementation change was committed before the full acceptance runs that follow it.
- Frozen live-model follow-up: reports/routing-eval-50-fixed.md and its JSON/route evidence. Same 50-message hash, labels and expected fields as the original. Final result: all 50 triage/routes, 25 labels, six stages, seven deadlines and ten event endpoints correct; no non-job cloud requests, canary hits or provisional results. Original failed artifacts and canonical corpus remain unchanged. This tuned development sample does not qualify the held-out benchmark or Jev.
- Local live-account follow-up: evidence/checks/phase4-live-fixed.json. Six new authorized labeled imports and one test-only calendar event; only those message IDs were fetched. Actual Gemma/NIM, Google, weather, search and eight owner Telegram acknowledgements. Automatic strict calendar matching and the interview reminder pass without a supplied link. Prep/search are reused; repeated reports/polls send no duplicates. Follow-up remains a draft; no outbound mail or application calendar creation.
- Additional diagnosis: the first live poll timestamped prep before its newly processed source rows, so JSONL sorting invalidated the cache after reload. An advancing-clock regression reproduces this; prep now takes its clock value after source processing. Fixed live repeat makes zero prep requests.
- Test event deleted; six labeled messages retained under the owner's existing instruction. Original live failure remains historical. Current fixes also cover ambiguity/DST review notices, canceled reminders, unsupported offer facts and local subscription exclusion. Protected-file/main review and exact-value secret scan pass.
- Deployment verification is recorded below after rollout; deployment has not yet been claimed by this local review.

### Final deployment review

- Deployed code cd2aff9; immutable linux/amd64 image us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant@sha256:14b92b883eeba55f61b50414f49c9c59012dc2d9071c734ac46d68baa20bab43. Actual v2 container digest matches; generation 10, boot ef565805-ad85-472f-bdbb-19d2da43fd29, checked 2026-11-03T06:36:36.701Z. docs/DEPLOYMENT.md is the operating handoff.
- Verified shutdown completion and snapshot checksum before rollout. New boot restored state; actual OpenAI OAuth, tailnet Gemma, non-root/capability isolation and all five command declarations pass. The platform initially retained the old imported image after replace/start; the documented explicit image update applied the intended digest.
- Deployed live verification PASS: seven new labeled imports (six main fixtures and one allowlisted follow-up), exact labels and UTC fields, automatic calendar link, prep/search and Telegram interview reminder, pending follow-up, report delivery and repeat suppression. A real scheduler poll completed without duplicate alerts, prep or searches. Registered read tools, live weather, private-mail routing and wrong-channel refusal pass. Evidence: phase4-deployment.json and phase4-live-deployed.json under evidence/checks/.
- Only the test-only calendar event was created/deleted, with no attendees or update sends. Seven cloud-test emails remain under the owner's retention instruction. No outbound email, application calendar creation, approved real-account write or second-account Telegram test was performed. No simulator credentials are deployed.
- Fixes were committed before local acceptance, then deployed and verified. Verification/handoff changes are committed on phase/4. Main and origin/main remain unchanged; no Git push/merge. Proposed Backlog: batch source lookup in email_list to avoid rescanning Gmail for each result; the deployed full-inbox check passed but was slow.

## Phase 4 local live verification brief

- Owner request: verify Phase 4 against live accounts locally. Branch remains phase/4; deployment and main are unchanged.
- Allowed paths: scratch/phase4-live/ for isolated state, executable probes and private diagnostics; evidence/checks/phase4-live.json and phase4-live.txt for metadata-only results; existing Phase 4/regression evidence under the original Phase 4 brief; README.md for the report pointer; WORK.md for the review packet. Fix only Phase 4 integration failures if found, recording affected implementation/test paths before editing; preserve deferred classifier/temporal failures and the benchmark corpus.
- Targets: existing William Google pipeline account/calendar (read-only), laptop native Ollama, NVIDIA NIM, api.open-meteo.com, api.tavily.com (bounded technology queries) and the configured owner's development Telegram bot/chat. Read only required values from the main checkout's ignored deploy/.env and existing gog keyring. No credential values, bodies, private identities or raw provider diagnostics in evidence.
- Verification: real production job option factory with isolated local paths; live mail/calendar reads; actual Gemma/NIM requests with synthetic/redacted facts and canary guards; live weather/search; actual local report/poll/prep/draft/recheck functions. Deliver clearly identified test notifications to the owner only; record route/result metadata and Telegram acknowledgements, check report idempotency and zero mail/calendar mutations.
- Owner approved the concrete seed/cleanup plan with "yes do whatever": six labeled Gmail imports, one test calendar event, and cleanup of those fixtures only. Google invitation sends and outbound email remain off. Existing grants allow import/calendar cleanup but do not list Gmail modify; record and report any mail-cleanup permission failure without broadening OAuth scopes.
- Boundary: no deployment, push/merge, OpenAI OAuth refresh or unrelated account changes. A fixture-backed feature check is labeled separately from live Google source verification. Live quality failures are reported as failures, not relabeled as passing.
- Integration fixes allowed after live diagnosis: pipeline/src/adapters/sources.ts and tests/sources/ for the full-inbox Gmail query. The actual API returned eleven messages for in:inbox and zero for in:inbox after:0. The local run processes only its six imported fixture IDs; other messages remain unread by this test. This fixes source visibility, not deferred classification/time extraction quality. Initial empty-inbox claims based on the epoch query were false.
- Prep integration follow-up: pipeline/src/prep.ts query-authoring instruction may be corrected to exclude job titles explicitly after the live generator returned "AI engineer distributed systems architecture", which the unchanged shared search client correctly refused. Keep the query allowlist, blocked names and daily budget unchanged. Existing prep tests and a fresh live poll verify the change; no classifier prompt changes are authorized.
- Writer integration follow-up: pipeline/src/writing.ts may clarify that NIM must return a data instance with the actual property names. A captured HTTP 200 prep response contained the JSON Schema keys type/required/properties/additionalProperties rather than queries; strict validation correctly rejected it. Preserve schema validation and the two-attempt bound; rerun actual prep/report writing and existing report/prep tests.

### Local live verification review

- Result: live Phase 4 features pass after three integration fixes; full end-to-end readiness remains blocked by inherited time extraction. Metadata-only results and exact failed times are in evidence/checks/phase4-live.json and phase4-live.txt. Diagnostic scripts, response bodies and account/fixture receipts remain ignored under scratch/phase4-live/.
- Actual services: native laptop Gemma, NIM, Google Gmail/Calendar, Open-Meteo, Tavily and the owner's private Telegram development-bot chat. Six authorized emails yielded six correct triage/label results, three correct company/role records and one exact offer deadline. No unrelated message bodies were fetched by the job.
- Delivery: two actual reports, deadline/offer/information notices, a pending follow-up draft and review/proposal notices reached Telegram. Repeated reports/polls sent no duplicates. Nine Telegram acknowledgements include a separately controlled interview-reminder smoke test; no email was sent and no application calendar proposal was approved.
- Prep: explicit technology-only authoring and actual JSON data-key instructions fix the rejected query/schema-echo cases. Two real bounded searches produce cached NIM notes; repeated polls make no additional prep/search requests. The shared search filter, blocked terms, budgets, strict output schemas and two-attempt bound remain intact.
- Recovery: an explicitly simulated NIM-outage flag exercises actual Gemma classification, then actual NIM recheck after removal; one provisional record resolves with no disagreement. This is not an observed provider outage or model-quality benchmark.
- Unresolved: the model shifted the explicit UTC interview start by seven hours, preventing automatic invitation matching and its reminder. The known-link reminder smoke test supplies a link only in memory and does not count as a pass for automatic linking. Original classifier/temporal prompts, failed evaluation, corpus and closed Jev gate remain unchanged.
- Cleanup: the one test calendar event was deleted and its absence verified. Gmail refused trash with insufficient_scope; the owner then said "email is fina as is continue", authorizing retention of the six labeled test messages. No cleanup remains pending and no OAuth scopes were broadened. Other messages are preserved.
- Regression checks: source regression, node pipeline/phase4.ts verify and runtime, node simulator/integration.ts verify, node plugin/phase3.ts verify and container pass. The rebuilt image passes non-root CLI, pinned command scheduler and startup/snapshot/restore. Gate outputs retain local PASS separately from inherited full-system failures.
- Deployment/main remain unchanged. Fixes and evidence are local to phase/4; no push or merge. Proposed Backlog items: none.

## Phase 4 final review

- Branch/worktree: phase/4 in ../hw3-wt/phase-4, from synchronized main/origin/main 806d3b4. Main was clean and remote was already current before creating this worktree; no existing work needed merging.
- P4-1 through P4-9 are done with inspected local evidence. Commands: node pipeline/phase4.ts verify; node pipeline/phase4.ts runtime; node pipeline/phase4.ts gate. Required replay-day, briefing and recap artifacts exist. LOCAL_GATE=PASS and PHASE4_GATE=PASS.
- Regression checks: node simulator/integration.ts verify; node plugin/phase3.ts verify, runtime and container. The actual Phase 3 tool loop and approval controls still pass with current source. Its gate retains local PASS / full-phase BLOCKED, expected exit 2, for inherited IT-1. No classifier tuning or benchmark qualification occurred.
- Runtime: actual pinned OpenClaw command jobs, built-image CLI as UID 1000 with network disabled, five-job boot inventory, effective tool isolation, graceful snapshot and fresh-state restore pass. Morning/evening delivery and alerts are verified through recording sinks, not real Telegram. Current cloud deployment remains the documented Phase 3 instance.
- Review: executable missing-artifact negative control, complete-base whitespace inspection, changed-file credential scan, allowed-path inspection and protected-file comparison pass. Original specs, persona, simulator corpus, failed live evaluation, main/origin/main and PROCESS_LOG.md are unchanged. No cloud changes, real Google writes, paid model/search calls, push or merge occurred during Phase 4 implementation.
- Handoff: README.md and pipeline/README.md document verification, job entry points and future deployment inputs. Scheduled production jobs require the configured canary file and existing account/model/Telegram setup before deployment. No Phase 4 item requires an attended local check. Proposed Backlog items: none.

## Phase 4 briefs

### P4-6 review

- Status: done locally. The built-in simulator adapter invokes the actual poll, briefing and recap, uses the replay clock and delivered RFC822/calendar files, and receives no plan truth. Search uses the shared client; the existing env-file loader now includes the Tavily key for prep.
- Acceptance: node tests/check.ts replay-day -> PASS; evidence/checks/replay-day.txt and evidence/demo/replay-briefing.txt / replay-recap.txt. A complete synthetic day and a second run after reset exercise actual native HTTP model clients, privacy scans, cached prep, one linked-interview alert and one daily report of each kind.
- Reset removes report markers and prepared delivery receipts as well as journal/actions/routing state. Search credit reservations remain intact so playback reset cannot erase already spent budget. Custom adapters can still report missing jobs explicitly.
- Regression corrections: failed Telegram alert delivery is left retryable without discarding processed work; recovered rejection and review notices each send once. Closed applications and completed assessment stages do not generate stale deadline alerts. Past interviews do not become briefing prep targets. Provisional correction cannot leave header links to removed records or reuse prep for a prior stage/time; corrected outreach/application origins agree with the final label.
- Verification: Phase 4 behavioral checks, pinned scheduler, built-image job CLI, startup/isolation/snapshot/restore, Phase 1/2 and simulator integration, Phase 3 local controls and built-image registration pass. Required gate artifacts exist; evidence/checks/phase4-gate.txt records LOCAL_GATE=PASS and PHASE4_GATE=PASS. Removing replay-day evidence fails the gate; restoring the original bytes restores PASS.
- Boundaries: synthetic/scripted fixtures establish control flow and integration. No live provider accuracy, Telegram delivery, Google writes, paid search, deployment or full benchmark claim. Inherited failed evaluation files and Jev qualification remain unchanged. Proposed Backlog items: none.

### P4-9 review

- Status: done locally. Existing provisional records are rechecked by NIM only, at most five source emails per poll by default. Failures retain the provisional state and stop repeated provider attempts; Jev and Gemma are not used to qualify their own fallback output.
- Acceptance: node tests/check.ts recheck -> PASS; evidence/checks/recheck.txt. Reducer, alert and calendar regression checks also pass.
- Durability: append a new version of the existing email_processed contract, then the provisional_recheck audit. Readers use the newest classification at the original processing position; original rows remain unchanged. An interrupted audit completes next run without another NIM call. Agreement means label agreement; revised stage/time fields remain inspectable in the email revision.
- Projection: replay label-derived effects only for affected records, retain later real mail and human corrections, remove invalidated provisional deadlines/events/proposals and omit records created solely by a corrected non-application label. Shared readers collapse revisions; one email is not counted twice.
- Boundaries: classifier instructions, acceptance thresholds, saved failed live evaluation and corpus remain unchanged. These scripted recovery checks do not resolve or qualify the inherited IT-1/T1/timezone failures.

### P4-8 review

- Status: done locally. Poll creates at most three tokenless follow-up drafts per Los Angeles day for eligible applied records with seven days of silence. NIM sees redacted structured job facts and tone; code applies the bounded learned sign-off.
- Acceptance: node tests/check.ts followups -> PASS; evidence/checks/followups.txt. Actual poll-created p drafts pass the unchanged Phase 3 approval hash/restoration path through recording sinks. Tests cover daily cap, seed suppression, source timing and failed-notice recovery without regenerating drafts.
- Assumptions: one automated follow-up per latest inbound source, including consumed/uncertain actions; a new inbound message starts a new eligibility interval. Pending manual drafts, provisional records and records needing review are not displaced. Non-allowlisted source senders produce no draft or model request.
- Integration: gateway/poll action ordering now shares the existing explicit-gateway tie rule. Poll's returned pending IDs use the same unexpired/handled selectors as the plugin. Draft notices retry their existing durable action; scheduled code holds no send/create adapter.

### P4-7 review

- Status: done locally. Future interview prep uses NIM queries, the shared bounded search client and NIM notes; stored notes are labeled web-derived/untrusted. Linked interview alerts reuse that cache.
- Acceptance: node tests/check.ts prep -> PASS; evidence/checks/prep.txt. Checks cover actual poll integration, source-bound redaction, two bounded searches, refusal of company/private queries, note-model failure, no duplicate cache generation and alert reuse.
- Cache identity is derived from the journal's latest source before the cache entry, so new source/stage/time revisions invalidate notes without adding shared fields. Current linked-event times govern future/past checks; deleted events are not prepared.
- Seeding keeps prep/search off; the first live poll prepares only still-future interviews. No paid search/model calls or account effects were made.

### P4-5 review

- Status: done locally. CLI/declaration checks and actual pinned OpenClaw scheduler execution pass.
- Acceptance: node tests/check.ts cron-boot and node tests/check.ts boot -> PASS. node pipeline/phase4.ts runtime -> PASS; phase4-runtime.json, phase4-container.json and phase4-boot.txt inspected. Actual cron run executes poll/report commands through explicit synthetic fixtures and recording sinks; repeated registrations converge to five jobs and repeated report executions leave one daily marker each. No additional agent model turns are made by command jobs.
- Scheduler: five stable command declarations, no model-turn payloads or announce delivery. One cron expression cannot express each report's three nonuniform times as one job, so each report declaration has six quarter-hour candidate ticks; the command admits exactly the three specified Los Angeles times. Other ticks exit before report generation. The completed daily marker still prevents duplicate catch-up delivery.
- Production runner: uses the existing pipeline grant, native model clients, configured canary file, shared search/weather and Telegram sink. It has no approved-write adapter. Missing canary configuration fails closed; that file must exist before future deployment enables live polling.
- Regression integration: the production-image restart harness now expects the five named command jobs, retaining its non-root/isolation/restore checks. Deployment remains unchanged.
- Runtime-rig diagnosis: the first isolation read needed a session; a local stub creates that session. A symlinked /opt/a3 path made the CLI's direct-entry check skip execution; the rig now copies the app to its actual production path. Journal/Telegram assertions caught the no-op despite a successful scheduler exit. The real production image also executes its CLI with networking disabled.

### P4-4 review

- Status: done locally. Recap assembles all eight sections, local-day counts and changes, provisional work, pending expiry, tomorrow's current schedule/deadlines/gap, shared funnel statistics, KB changes and poll health. The job-only narrative uses its own routing-recap stream.
- Acceptance: node tests/check.ts recap -> PASS; evidence/checks/recap.txt and evidence/demo/replay-recap.txt inspected. Briefing regression passes after adding the shared runner path.
- Checks: concurrent/repeated recap calls produce one completed daily marker; the next briefing excludes emails covered by that recap; seed jobs produce no messages or markers. Pending-for-laptop counts come from the current ledger, and duplicate failure summaries count once per run.
- Integration: missing source metadata now raises SourceError consistently. Job tools still refuse it; reports can keep other truthful sections while withholding follow-up timing. No external calls or account effects.

### P4-3 review

- Status: done locally. Ten ordered briefing sections use current source metadata/calendar state, bounded preferences, shared weather and NIM job-only narrative. Non-job summaries are templated after model writing and never enter its request.
- Acceptance: node tests/check.ts briefing -> PASS; evidence/checks/briefing.txt and evidence/demo/replay-briefing.txt inspected. Tests exercise the actual poll, structured writer/router, file Telegram sink, source-time follow-ups, weather/NIM fallback and interrupted multi-message delivery.
- Delivery: a per-day sent-marker stops completed duplicates. Local prepared-message receipts retain acknowledged chunks so an ordinary retry does not resend them or regenerate its narrative. An ambiguous remote acknowledgement or loss of unsnapshotted local receipts can still duplicate a partial message after a crash; no exactly-once API claim is made.
- Assumptions: without any recap marker, the new-mail window is the preceding 24 hours. Short detail lowers bounded list sizes but retains all ten sections. Source outages do not invent weather, calendar entries or follow-up dates.

### P4-2 review

- Status: done locally. Shared views provide Los Angeles day boundaries, snapshot conflicts, weekday gaps, the largest free block and a usable preparation window before the nearest target. Job tools and later recaps share one statistics implementation.
- Acceptance: node tests/check.ts gaps -> PASS; evidence/checks/gaps.txt. Phase 3 tools-jobs regression also passes.
- Assumptions: if the largest gap follows the nearest interview, show that gap separately and select a shorter valid prep block before the interview. With no qualifying block, do not suggest a past or overlapping prep window.
- Checks: 23/25-hour local days, weekday clipping, overlap merging, all-day blocking and transparent events. No network or external effects.

### P4-1 review

- Status: done locally. Real poll emits durable deadline/interview/important-mail/health alerts. Deadline versions and calendar IDs/times distinguish changed targets; only the tightest crossed threshold sends after downtime. Seeding records suppression; unsuccessful delivery leaves the key retryable.
- Acceptance: node tests/check.ts alerts -> PASS; evidence/checks/alerts.txt inspected. Actual poll and source/model fixtures exercise historical suppression, native-client probe integration, fatal-run health counters and recovery keys.
- Assumptions: native Ollama reachability uses a bounded tags request, not a synthetic inference. Only observed local-model failures count; idle fixture clients retain their last known health. An optional measured fallback accuracy below 80% suppresses provisional important notices; absent a measurement, the specified marked-provisional behavior remains.
- Boundaries: no live provider, Telegram or account calls. Provider accuracy and inherited classifier failures are unchanged.

- Owner request: implement all of Phase 4 cleanly, in a worktree from synchronized main, and verify the integrated implementation.
- Branch: phase/4 in ../hw3-wt/phase-4, based on main/origin/main 806d3b4. All worktrees were clean; remote main was already current. No uncommitted work needed merging.
- Shared boundaries: no deployment, real Google/Telegram writes, credential reads, paid model/search calls, Git push/merge after branch creation, classifier prompt tuning, benchmark corpus edits or PROCESS_LOG.md changes. Preserve the inherited quality failures and closed Jev qualification gate.
- Network: locked npm install; cached pinned local Docker images; loopback synthetic model/HTTP servers only. Local fixtures and recording sinks verify effects. Current deployment remains the Phase 3 instance described in docs/DEPLOYMENT.md.
- Allowed paths: pipeline/, router/clients.ts (connectivity probe only), deploy/gateway.ts, deploy/jobs.ts, deploy/boot.ts, deploy/local/phase1.ts, plugin/state.ts and plugin/service.ts (shared projection integration only), simulator/src/phase2-pipeline.ts, simulator/src/phase2-models.ts (existing env-file search-key pass-through), simulator/integration.ts and simulator/README.md (remove obsolete Phase 4 availability claims), simulator UI status text, tests/, evidence/checks/, evidence/demo/, evidence/routing/ratelimit-sim.jsonl, evidence/isolation/startup-report-local.json, evidence/persistence/snapshot-restore-local.txt, README.md, SCOPE.md (P4 statuses), and WORK.md. Owning specs remain unchanged. One-off diagnostics stay in scratch/phase4/.
- Shared acceptance: node pipeline/phase4.ts verify; node pipeline/phase4.ts runtime; node simulator/integration.ts verify; Phase 3 local checks; node pipeline/phase4.ts gate. Inspect evidence before marking done. Local model fixtures do not qualify provider accuracy or establish live deployment health.

### P4-1 Alerts

- Goal/spec: PRODUCT_SPEC 3.5, 4.3, 12.5; implement versioned alert keys, threshold catch-up, important mail, linked interview alerts, health episodes and seeding suppression in the real poll.
- Acceptance: node tests/check.ts alerts -> evidence/checks/alerts.txt; cover replay, outages, recovery, duplicate sends and failed notices.
- Dependencies: existing journal, reducer, clock, calendar snapshot and Telegram sink. Needs human: none.

### P4-2 Gaps

- Goal/spec: PRODUCT_SPEC 3.3; share current schedule/conflict and weekday free-block logic between reports and existing tools.
- Acceptance: node tests/check.ts gaps -> evidence/checks/gaps.txt; overlap, clipping, all-day/transparent events, DST and largest prep window.
- Dependencies: existing calendar adapter. Needs human: none.

### P4-3 Briefing

- Goal/spec: PRODUCT_SPEC 3.3, 5.1; assemble all ten ordered sections; only redacted job facts reach NIM; weather/model failures retain templated delivery; daily sent-marker and retry-safe chunks.
- Acceptance: node tests/check.ts briefing -> evidence/checks/briefing.txt and evidence/demo/replay-briefing.txt.
- Dependencies: P4-1/P4-2, existing model clients, weather and bounded preferences. Needs human: none.

### P4-4 Recap

- Goal/spec: PRODUCT_SPEC 3.4; assemble eight sections, next-day preview, state/stage statistics, KB and pipeline health with one daily sent-marker.
- Acceptance: node tests/check.ts recap -> evidence/checks/recap.txt and evidence/demo/replay-recap.txt.
- Dependencies: P4-3 shared report runner. Needs human: none.

### P4-5 Cron

- Goal/spec: PRODUCT_SPEC 4.4, 4.9; register five stable command jobs at boot, preserve disabled background model writers, provide production/local job entry points with no approved-write capability.
- Acceptance: node tests/check.ts cron-boot -> evidence/checks/cron-boot.txt; actual pinned local OpenClaw execution under node pipeline/phase4.ts runtime.
- Dependencies: P4-3/P4-4; existing maintenance declaration retry behavior. Needs human: none for local runtime.

### P4-6 Day replay

- Goal/spec: PRODUCT_SPEC 4.5, 11.2; connect simulator briefing/recap callbacks to actual jobs, replay a synthetic day with retries/seeding and compare emitted artifacts.
- Acceptance: node tests/check.ts replay-day -> evidence/checks/replay-day.txt plus the required briefing/recap transcripts; shared regression verification.
- Dependencies: all other P4 items. Needs human: none.

### P4-7 Prep

- Goal/spec: PRODUCT_SPEC 10.5; future-interview query generation, bounded shared Tavily client, NIM notes, journal cache and linked-event alert reuse; no prep for past seed events.
- Acceptance: node tests/check.ts prep -> evidence/checks/prep.txt; request privacy, search refusal/failure, caching and future/past boundaries.
- Dependencies: existing search client, router, calendar linkage and P4-1. Needs human: none.

### P4-8 Follow-ups

- Goal/spec: PRODUCT_SPEC 3.6; at most three pending tokenless follow-up drafts per day, bounded preferences, allowlist and existing source-bound approval hash. No scheduled send path.
- Acceptance: node tests/check.ts followups -> evidence/checks/followups.txt; cap, prior actions, retry recovery, seeding suppression and real Phase 3 approval compatibility through recording sinks.
- Dependencies: existing plugin draft hashing and selectors. Needs human: none.

### P4-9 Recheck

- Goal/spec: PRODUCT_SPEC 5.5; NIM-only bounded recovery batches, durable revision/audit, corrected projection and notices; retain unresolved provisional work on failures.
- Acceptance: node tests/check.ts recheck -> evidence/checks/recheck.txt; agreement/disagreement, interrupted audit recovery, later mail/corrections and unchanged original journal entries.
- Dependencies: existing classifier schemas/instructions and reducer. Needs human: none.

## Phase 3 merge to main

- Owner request: merge all work through the Phase 3 deployment into remote main.
- Source: phase/3 at 35ae94e, including the three review fixes, deployment packaging, live evidence and operating handoff. Phase 2 and the existing Phase 5 integration are already ancestors.
- Verification: both checkouts clean before merging; remote main matched local main at 17684eb; merge completed without conflicts. Previously executed Phase 3 local/runtime/container, integration and live deployment checks remain recorded in the deployment review below. No application code changed during this merge.
- Documentation: the deployment handoff now identifies main as the implementation checkout and retains the immutable running image and its build source. Historical evidence and review packets retain their original branch context. Full Phase 3 acceptance remains blocked by inherited IT-1.
- Effects: Git merge and push authorized for main only; no new deployment or account writes.

## Phase 3 deployment

- Owner request: deploy the corrected Phase 3 branch at cbdb5ea and verify the running instance.
- Allowed paths: deploy/, plugin/container-check.ts, tests/, evidence/checks/, evidence/isolation/, evidence/routing/, evidence/persistence/, docs/DEPLOYMENT.md, README.md (deployment pointer) and WORK.md; ignored scratch/deployment-phase3/ for manifests and diagnostics. The main checkout account registry may record changed credential locations without secret values.
- Targets: existing job-assistant Cloud Run Instance, registry, bucket and named secrets in csci-599-hw3/us-west1; official gogcli release; npm registry; existing model endpoints; William's Google account for read-only verification.
- Work: verify the three review fixes, package pinned gog and pipeline modules, hydrate only the existing pipeline Google grant through Secret Manager, preserve runtime identity/state/OAuth, deploy an immutable image and verify current live tools, workspace, sources, isolation and model connectivity.
- Acceptance: Phase 3 verify/runtime/container and integrated regression checks; immutable running-image readback; healthy startup; authenticated registered tool reads and refused unapproved write commands; read-only Google source probes; saved metadata-only deployment evidence and updated DEPLOYMENT.md.
- Boundaries: no Git merge/push, real email sends, calendar/inbox mutations, simulator deployment, cron registration, Phase 2 quality fixes, Jev qualification or PROCESS_LOG.md edits. IT-1 and the full Phase 3 gate remain blocked as documented.

### Deployment review

- Status: deployed and verified on the existing instance. Current state, image and operating instructions are in docs/DEPLOYMENT.md; metadata-only acceptance is evidence/checks/phase3-deployment.json.
- Source: reviewed Phase 3 fixes at cbdb5ea; deployment packaging at b583457. Added checksum-pinned Linux gog, router image inputs and local Google keyring hydration from one named Secret Manager file. Imported only the existing pipeline grant; its services/scopes were not broadened.
- Local checks: Phase 3 verify/runtime/container, boot and cloud suites, integrated Phase 1/2/simulator verification and production-image fresh-state restart/restore all pass. Actual Linux gog bootstrap plus Google mail/calendar listing passed locally without account writes.
- Rollout: stopped the old instance, checked its completed shutdown receipt and byte-preserved snapshot-manifest checksum. A first manifest replacement retained the previous imported image; explicit update to the linux/amd64 digest applied Phase 3. The new boot restored the saved state and loaded Google credentials. No instance recreation was needed.
- Live checks: correct immutable image, Running/readiness/WebSocket transport, actual OAuth and Gemma inference, authenticated effective inventory, zero effective capabilities and UID 1000; registered job/email/calendar reads, weather and wrong-channel approval refusal passed. An empty-inbox poll used seeding mode and no notices; only the two existing maintenance jobs remain scheduled.
- Limits: inbox/calendar empty during verification; no real Google send/create, Telegram approver/non-approver delivery or live injection-robustness test. Local controls pass; inherited IT-1 keeps the full Phase 3 gate blocked. Poll/briefing/recap schedules remain Phase 4-owned. Main and PROCESS_LOG.md are unchanged; no Git push or merge.
- Credentials: temporary local export removed after provisioning; cloud token import files are removed by bootstrap. Credential payloads and raw diagnostics are not evidence. The ignored account registry records the new secret location.

## Phase 3 review corrections

### R3-1 Upgrade Phase 1 workspace placeholders

- Spec: P3-8; PRODUCT_SPEC.md 9.1, 9.3 and 10.1.
- Allowed paths: deploy/boot.ts, deploy/workspace.ts, plugin/container-check.ts, plugin/phase3.ts, tests/phase3/, evidence/checks/, WORK.md.
- Fix: migrate only missing files and known heading-only Phase 1 placeholders; preserve Learned data and substantive owner edits. Exercise the same bootstrap helper in the built container.
- Acceptance: node plugin/phase3.ts workspace-upgrade; docker build -f deploy/Dockerfile -t a3-phase3:local .; node plugin/phase3.ts container.

### R3-2 Use inbound source metadata in job tools

- Spec: P3-1/P3-2; PRODUCT_SPEC.md 6.2 and 10.3.
- Allowed paths: plugin/state.ts, plugin/service.ts, tests/phase3/, evidence/checks/, evidence/demo/local-tool-transcript.md, WORK.md.
- Fix: rehydrate receipt/thread metadata for processed job references before projecting job tool records; do not substitute processing times on source failure.
- Acceptance: node plugin/phase3.ts tools-jobs tools-email-read demo. Include an October message processed in November and unavailable-source refusal.

### R3-3 Refresh linked calendar events in job answers

- Spec: P3-1/P3-5; PRODUCT_SPEC.md 3.7, 6.2 and 10.3.
- Allowed paths: plugin/, pipeline/src/adapters/sources.ts, tests/phase3/, tests/sources/, evidence/checks/, evidence/demo/local-tool-transcript.md, evidence/isolation/selfcheck-negative.txt, evidence/routing/ratelimit-sim.jsonl (regenerated regression output), WORK.md.
- Fix: reuse currentRecordEvents with current linked events. Add an optional read-only source lookup for linked IDs so a reschedule outside a listing window is still found; preserve list/create compatibility and pipeline write refusal.
- Acceptance: node plugin/phase3.ts tools-calendar; node tests/check.ts sources; node plugin/phase3.ts verify; node simulator/integration.ts verify; node plugin/phase3.ts runtime; built-image check; node plugin/phase3.ts gate (expected exit 2 for inherited IT-1).

All corrections remain local: no deployment, external writes, credential reads, prompt/corpus changes, push/merge or PROCESS_LOG.md edits.

## Phase 3 briefs

### P3-1 Job tools

- Goal/spec: implement SCOPE.md P3-1; PRODUCT_SPEC.md 10.3.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, tests/plugin/, tests/phase3/, evidence/checks/tools-jobs.txt; WORK.md and P3-1 status in SCOPE.md.
- Dependencies: Phase 2 reducer.
- Acceptance: `node plugin/phase3.ts tools-jobs`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-2 Email reads

- Goal/spec: implement SCOPE.md P3-2; PRODUCT_SPEC.md 3.6, 7.2, 10.3, 10.4.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, tests/phase3/, evidence/checks/tools-email-read.txt; WORK.md and P3-2 status in SCOPE.md.
- Dependencies: P3-1.
- Acceptance: `node plugin/phase3.ts tools-email-read`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-3 Pending drafts

- Goal/spec: implement SCOPE.md P3-3; PRODUCT_SPEC.md 3.6, 7.2, 8.4.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, tests/phase3/, evidence/checks/tools-email-draft.txt; WORK.md and P3-3 status in SCOPE.md.
- Dependencies: P3-2.
- Acceptance: `node plugin/phase3.ts tools-email-draft`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-4 Approval commands

- Goal/spec: implement SCOPE.md P3-4; PRODUCT_SPEC.md 8.4.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, tests/phase3/, evidence/checks/approval-gate.txt; WORK.md and P3-4 status in SCOPE.md.
- Dependencies: P3-3.
- Acceptance: `node plugin/phase3.ts approval-gate`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-5 Calendar

- Goal/spec: implement SCOPE.md P3-5; PRODUCT_SPEC.md 3.7, 8.4.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, pipeline/src/adapters/schedule.ts, tests/phase3/, evidence/checks/tools-calendar.txt; WORK.md and P3-5 status in SCOPE.md.
- Dependencies: P3-4; existing calendar selectors.
- Acceptance: `node plugin/phase3.ts tools-calendar`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-6 KB and corrections

- Goal/spec: implement SCOPE.md P3-6; PRODUCT_SPEC.md 3.1, 9.3.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, tests/phase3/, evidence/checks/tools-kb.txt; WORK.md and P3-6 status in SCOPE.md.
- Dependencies: P3-4; poll KB fold.
- Acceptance: `node plugin/phase3.ts tools-kb`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-7 Weather and search

- Goal/spec: implement SCOPE.md P3-7; PRODUCT_SPEC.md 10.5, 10.6.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, pipeline/src/adapters/weather.ts, pipeline/src/adapters/research.ts, tests/phase3/, evidence/checks/tools-weather.txt, evidence/checks/tools-search.txt; WORK.md and P3-7 status in SCOPE.md.
- Dependencies: P3-1.
- Acceptance: `node plugin/phase3.ts tools-weather tools-search`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-8 Skills and workspace

- Goal/spec: implement SCOPE.md P3-8; PRODUCT_SPEC.md 9.1, 10.1.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: skills/, workspace/, plugin/, deploy/Dockerfile, deploy/boot.ts, tests/phase3/, evidence/demo/local-tool-transcript.md; WORK.md and P3-8 status in SCOPE.md.
- Dependencies: P3-1 through P3-7.
- Acceptance: `node plugin/phase3.ts demo`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.

### P3-9 Security and integration

- Goal/spec: implement SCOPE.md P3-9; PRODUCT_SPEC.md 8.7, 11.3.
- Branch: phase/3 from main at 17684eb; dedicated phase-3 worktree.
- Allowed paths: plugin/, tests/phase3/, tests/plugin/, security/AUDIT.md, evidence/checks/, evidence/routing/ratelimit-sim.jsonl (regenerated regression evidence), evidence/isolation/selfcheck-negative.txt, evidence/demo/local-tool-transcript.md, README.md, pipeline/README.md, deploy/local/phase1.ts, deploy/Dockerfile.dockerignore, skills/.gitkeep (obsolete marker breaks skill bootstrap); WORK.md and P3-9 status in SCOPE.md.
- Dependencies: P3-1 through P3-8.
- Acceptance: `node plugin/phase3.ts security`; output at the SCOPE evidence paths. P3-9 also runs `node plugin/phase3.ts verify`, `node plugin/phase3.ts runtime`, `node plugin/phase3.ts gate`, and `node simulator/integration.ts verify`.
- Deliverable: registered working handlers, production adapters and local fixtures, using Phase 2 contracts.
- Boundaries: no deployment, real writes, paid evaluation, prompt tuning, corpus changes, push/merge, PROCESS_LOG edits or unrelated worktree edits.
- Needs human: none for local acceptance; real second-account sends and Telegram role checks remain attended.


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

### Fifty-email routing evaluation

- Owner request: run about 50 emails, check routing and record the evaluation in a document.
- Branch: integration/phase-2-5; keep main and the pushed source branches unchanged.
- Spec IDs: PRODUCT_SPEC 5.1-5.8, 7.0-7.4, 11.2; SIMULATOR_SPEC 9, 14.
- Allowed paths: scratch/eval50/ for the one-off runner and raw run state; evidence/checks/routing-eval-50.json, evidence/routing/routing-eval-50.jsonl, reports/routing-eval-50.md and WORK.md. No production behavior changes or scored-corpus edits.
- Acceptance: actual poll/model clients process the fixed 50-message scenario cohort; inspect routing decisions against task/privacy/availability rules and compare triage, labels, stages and temporal fields against separate simulator truth. Preserve unsuccessful/pending/blocked cases in the denominator.
- Method: 25 job and 25 noise messages, deterministic selection with label and hard-case coverage; source commit and hashes frozen before inference. Use actual Gemma/NIM with Jev primary closed. This is a development integration evaluation, not the held-out qualification benchmark.
- Effects: local synthetic mail/calendar and Telegram sinks only. Network: localhost Ollama, NVIDIA NIM and Vercel AI Gateway only if the configured policy invokes it. No account writes, push or merge.
- Failure handling: record model/source errors; if a case is blocked or remains pending, quarantine its local source for subsequent evaluation polls without bypassing guards or changing the original ledger. Report this explicitly.

### Phase 2 / Phase 5 integration

- Owner request: push phase/2 and phase/5 first, merge them locally on a new branch, connect the implementations and run integration checks.
- Branch: integration/phase-2-5; source branches remain unchanged. Push of the source branches is authorized; the integration branch stays local.
- Goal: connect P5-6/P5-7 to the actual Phase 2 poll and model factories, preserve both phase gates, and exercise the combined data path.
- Spec IDs: PRODUCT_SPEC 4.3-4.6, 5.1-5.10, 7.0-7.4, 11.1-11.2; SIMULATOR_SPEC 11-15, 18.
- Allowed paths: pipeline/, router/, simulator/, tests/, evidence/checks/, evidence/routing/, reports/performance-comparison.md, SCOPE.md and WORK.md. Owning spec edits only if an implementation change requires them; no new scope.
- Acceptance: node pipeline/phase2.ts verify; node pipeline/phase2.ts gate; the eight simulator check suites; node tests/check.ts sim-integration; combined evidence in evidence/checks/phase2-5-integration.txt. Clearly distinguish actual pipeline with local model stubs, live provider checks and scored benchmarks.
- Network: GitHub for the authorized branch pushes; npm registry for locked dependencies; localhost Ollama/test servers; NVIDIA NIM and Vercel AI Gateway for synthetic model checks.
- Out of scope: main changes, integration-branch push, deployment, new email sends, unrequested inbox/calendar mutations, fabricated Phase 4 jobs or scores.
- Dependencies: Phase 2 exists at 7fb6fa5; Phase 4 briefing/recap jobs are still absent. Record that limit without preventing poll-only integration.

Phase 5 work uses `phase/5`, based on main commit `dc771d7`. The owner requested completion from the story and feedback, accepting simulator/authoring/STORY.md as the scenario basis. Owner review and the authorized real delivery probe are recorded in the packets. Other account writes and reset need explicit authorization. No cloud deployment, push or merge is part of Phase 5. Real scoring remains an attended step after the Phase 2 adapter exists. Acceptance commands below are implementation targets until their packets record execution.

### P5-1 Simulator planner

- Goal: generate the fictional world, application lifecycles, noise, hard cases, canaries and showcase window.
- Spec IDs: SIMULATOR_SPEC 3, 4, 6-9; PERSONA search targets.
- Allowed paths: simulator/; tests/simulator/; evidence/checks/simulator.txt; WORK.md and the P5-1 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Owner-authorized story edits: docs/SIMULATOR_SPEC.md sections 4, 7 and matching validation; docs/PRODUCT_SPEC.md L48-L49 index. No phase items or dependencies added.
- Acceptance checks: `node tests/check.ts simulator`; verify deterministic plans, lifecycle consistency, required coverage and showcase events; save PASS or FAIL in evidence/checks/simulator.txt.
- Out of scope: authored prose before story approval, real account writes, assistant behavior, new dependencies, push or merge.
- Stop conditions: owner story decision needed or conflict with the owning specification.
- Depends on: P1-1, complete on the branch base.
- Needs human: review the detailed story draft before email generation. Network: none.

### P5-2 Authoring contract and validator

- Goal: define the authoring guide, blocklist, artifact format and deterministic validator.
- Spec IDs: SIMULATOR_SPEC 5.
- Allowed paths: simulator/; tests/sim-validate-tool/; evidence/checks/sim-validate-tool.txt; WORK.md and the P5-2 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-validate-tool`; exercise missing, extra and stale artifacts, required facts, similarity and forbidden content; save PASS or FAIL in evidence/checks/sim-validate-tool.txt.
- Out of scope: new product or simulator decisions without the scope-change workflow, real account writes, push or merge.
- Stop conditions: an unresolved content-format or date-mapping decision prevents a consistent contract.
- Depends on: P5-1 plan interface.
- Needs human: approval for any specification change through scope-change. Network: none.

### P5-3 Authored scenario content

- Goal: author and validate scenario emails and invitation descriptions in batches.
- Spec IDs: SIMULATOR_SPEC 5.1-5.4.
- Allowed paths: simulator/data/; tests/sim-validate/; evidence/checks/sim-validate.txt; WORK.md and the P5-3 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-validate`; validate the complete artifact set and record the owner's stratified review of at least 50 emails; save PASS or FAIL in evidence/checks/sim-validate.txt.
- Out of scope: runtime LLM dependency, unapproved story changes, account delivery, push or merge.
- Stop conditions: story approval or required owner review remains outstanding.
- Depends on: P5-1, P5-2 and owner story approval.
- Needs human: review at least 50 emails across labels. Network: none from simulator code.

### P5-4 Benchmark corpus

- Goal: produce the corpus index, additional authored examples and development/test split.
- Spec IDs: SIMULATOR_SPEC 5, 14.1, 15; PRODUCT_SPEC 5.6.
- Allowed paths: simulator/; tests/sim-corpus/; evidence/checks/sim-corpus.txt; WORK.md and the P5-4 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-corpus`; verify artifact validity, class minimums, split allocation and truth fields; save PASS or FAIL in evidence/checks/sim-corpus.txt.
- Out of scope: inserting benchmark-only mail into Gmail, scored model calls, push or merge.
- Stop conditions: required coverage cannot be met by the current artifacts.
- Depends on: P5-1, P5-2; reuse P5-3 artifacts where suitable.
- Needs human: none beyond approved authoring direction. Network: none.

### P5-5 Mail and calendar delivery

- Goal: implement test-account mail import, calendar delivery, delivery logs and guarded reset.
- Spec IDs: SIMULATOR_SPEC 10, 13.2, 14.1, 17, 18.
- Allowed paths: simulator/; tests/sim-delivery/; evidence/checks/sim-delivery.txt; WORK.md and the P5-5 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-delivery`; verify fixture delivery and account-target refusal; when explicitly authorized, inspect real test-account threading, dates, read state and calendar results; save PASS or FAIL with the check's actual coverage in evidence/checks/sim-delivery.txt.
- Out of scope: personal accounts, writes without owner authorization, unconfirmed reset, simulator credentials in cloud storage, push or merge.
- Stop conditions: unavailable test-account access or pending authorization for the attended check.
- Depends on: P5-1, P5-2, P5-3.
- Needs human: first real delivery run; explicit account-write authorization. Network: localhost for fixtures; Google Gmail/Calendar endpoints only for the authorized attended run.

### P5-6 Playback, seeding and comparison

- Goal: implement the specified headless controls, backlog pause, clock-driven local replay and result comparison.
- Spec IDs: SIMULATOR_SPEC 11-14, 18; PRODUCT_SPEC 4.5, 11.2.
- Allowed paths: simulator/; tests/sim-advance/; evidence/checks/sim-advance.txt; WORK.md and the P5-6 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-advance`; verify clock steps, due delivery, backlog pause/resume, seed suppression and comparison; identify actual versus fixture integration coverage in evidence/checks/sim-advance.txt.
- Out of scope: editing Phase 2-4 behavior, cloud replay, unattended account writes, production seeding/upload, the Phase 6 live evidence run, push or merge.
- Stop conditions: missing pipeline jobs prevent real integration; continue independent fixture checks.
- Depends on: P5-5; Phases 2-4 job interfaces for actual assistant replay.
- Needs human: explicit authorization before any real account writes or production seed upload. Network: localhost for fixtures; Google endpoints only within separately authorized delivery.

### P5-7 Model benchmark

- Goal: implement and run T1-T3 evaluation, Jev calibration/gate evaluation and report tables.
- Spec IDs: PRODUCT_SPEC 5.6, 5.10, 11.1, 11.4; SIMULATOR_SPEC 15.
- Allowed paths: simulator/; tests/sim-benchmark/; evidence/checks/sim-benchmark.txt; evidence/routing/benchmark-test.json; reports/performance-comparison.md; WORK.md and the P5-7 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-benchmark` verifies scoring and report construction with fixtures; the attended scored run writes evidence/routing/benchmark-test.json and fills the routing table from actual results.
- Out of scope: tuning on the scored test split, fabricated measurements, live router changes without the owning brief and decision workflow, push or merge.
- Stop conditions: model clients, access or owner attendance unavailable for scored calls.
- Depends on: P5-4 and Phase 2 model clients/tasks for actual evaluation.
- Needs human: scored runs and any required local model-size setup. Network: localhost Ollama, NVIDIA NIM and Vercel AI Gateway for authorized model checks.

### P5-8 Optional localhost UI

- Goal: provide the specified thin local interface over the completed headless simulator.
- Spec IDs: SIMULATOR_SPEC 16; SCOPE Cut order 1.
- Allowed paths: simulator/; tests/sim-ui/; evidence/checks/sim-ui.txt; WORK.md and the P5-8 status row in SCOPE.md. Scratch output: scratch/phase5/.
- Acceptance checks: `node tests/check.ts sim-ui`; verify localhost binding and delegation to core commands; inspect the implemented views and save actual check coverage in evidence/checks/sim-ui.txt.
- Out of scope: cloud or tailnet exposure, a second implementation of core behavior, new dependencies without the owning decision workflow, push or merge.
- Stop conditions: core incomplete or the owner defers this first-cut optional item.
- Depends on: P5-1 through P5-7; build last.
- Needs human: UI framework decision if one is required. Network: localhost; bucket reads only when separately authorized.

Phase 1 is complete and merged into `main`. Future phase branches use the current `main` as their base. The briefs and review packets below record accepted work; phase status is in SCOPE.md and present deployment operations are in docs/DEPLOYMENT.md. Interactive sign-ins require the owner. P2-1a belongs to Phase 2.

### Deployment handoff documentation

- Owner request: one authoritative document for the present deployment and working operating commands, referenced under Deployment in AGENTS.md.
- Status: done. Live readback, public readiness, WebSocket transport and the documented failure-log queries succeed. Local documentation links resolve and CLAUDE.md imports AGENTS.md. Runtime configuration and raw acceptance evidence are unchanged.
- Allowed paths: AGENTS.md, README.md, WORK.md, docs/DEPLOYMENT.md, docs/PRODUCT_SPEC.md deployment pointers, docs/PHASE0_FINDINGS.md scope pointer, evidence/checks/cloud-diagnosis.md pointer, and the ignored account registry's deployment pointer.
- Acceptance: inspect current instance and public readiness; execute the documented read-only status, transport and log queries; verify local documentation links. Preserve raw evidence files.
- Out of scope: runtime changes, deployment mutations, credentials in documentation, Git push or merge.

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
- Allowed paths: deploy/cloud.ts, deploy/cloud-probes.ts, deploy/local/auth-login.ts, deploy/local/gateway-host.py (verified Windows host-access helper for F57), deploy/auth.ts, deploy/gateway.ts, deploy/config.ts, docs/PRODUCT_SPEC.md (deployment, gateway access and corresponding platform facts), deploy/boot.ts, tests/boot/, tests/cloud/, evidence/isolation/, evidence/persistence/, evidence/routing/, deploy/local/phase1.ts (gate and native supervisor authentication acceptance), evidence/checks/; WORK.md and the matching SCOPE.md status row. Scratch output: scratch/phase1/.
- Acceptance checks: `node tests/check.ts <suite>` for cloud; node deploy/local/phase1.ts gate; check runner saves output under evidence/checks/. Integration runner `node deploy/local/phase1.ts <mode>` saves the named SCOPE evidence.
- Out of scope: Phase 2-6 application behavior, production sends, main, push, merge. Read credentials only for authorized deployment and never expose them. Poll/briefing/recap cron registration belongs to P4-5.
- Stop conditions: unavailable access, an external dependency, or an owner decision that prevents progress. Investigate failures using new evidence and approaches; AGENTS.md defines the retry policy.
- Depends on: P1-4, P1-5, P1-6.
- Needs human: cloud deploy, secrets, OAuth, Tailscale and pairing. Network for unattended work: localhost only.


## Phase 2 briefs

- Branch: `phase/2`, based on `main` at `dc771d7`; worktree: `../hw3-wt/phase-2`. No deployment changes.
- Historical P2-1a: `git show 50ec040:WORK.md` defines pure `transition` and `statusBeforeGhost`; `9b75090` deferred it. P2-1 includes that existing requirement, not an additional scope row.
- Shared contracts stay unchanged. Source header/link metadata is rehydrated in memory from the mail source; journal entries contain only the existing fields.

### P2-1 Transition table, reducer and ghost timer

- Goal: Exhaustive transition sweep, historical pre-Ghosted state, persisted 21-day ghost entries, replay and action reduction.
- Spec IDs: 6.1, 6.2, 6.5, 6.9.
- Allowed paths: pipeline/src/core/transitions.ts, pipeline/src/core/reducer.ts, tests/transitions/, tests/reducer/; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts transitions`; `node tests/check.ts reducer`; output: evidence/checks/transitions.txt, reducer.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P1-1.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-2 Regex redaction and source-bound restoration

- Goal: Amounts/ranges, phones, URLs and emails; deterministic source maps, wrong-source and unresolved-token refusal.
- Spec IDs: 7.0-7.4.
- Allowed paths: pipeline/src/core/redaction.ts, tests/redaction/; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts redaction`; output: evidence/checks/redaction.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P1-1.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-3 Linking and duplicate detection

- Goal: Header links before thread links before company/role; ATS tenant isolation, two-role separation, duplicate window.
- Spec IDs: 6.6, 6.9.
- Allowed paths: pipeline/src/core/linking.ts, tests/linking/; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts linking`; output: evidence/checks/linking.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P2-1.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-4 Model clients, routing and privacy boundary

- Goal: Native Ollama, NIM 404 backup, schema failure, timeouts, simulated 429, metadata-only routing, canary refusal and transcript scan.
- Spec IDs: 5.1-5.9, 7.4.
- Allowed paths: router/, tests/router/, tests/canary-scan/, tests/fixtures/phase2/, pipeline/README.md; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts router`; `node tests/check.ts canary-scan`; output: evidence/checks/router.txt, canary-scan.txt; evidence/routing/ratelimit-sim.jsonl. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P2-2.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-5 Model tasks and structural escalation

- Goal: Rules/local triage, local summaries, NIM classification/times, provisional fallback, pending privacy work, extraction signals and one schema retry.
- Spec IDs: 5.3-5.5, 5.10, 6.7, 6.9.
- Allowed paths: pipeline/src/tasks.ts, router/, tests/model-tasks/, tests/fixtures/phase2/; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts model-tasks`; output: evidence/checks/model-tasks.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P2-1, P2-2, P2-3, P2-4.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-6 Fixture and gog source adapters

- Goal: Message-level pagination, RFC headers and MIME bodies, bounded calendar pagination, read-only command allowlist and fixture sources; optional live read-only probe (`node pipeline/phase2.ts sources <ignored-env-file>`, evidence/checks/sources-live.json).
- Spec IDs: 4.3, 6.9; PHASE0_FINDINGS F36-F40.
- Allowed paths: pipeline/src/adapters/sources.ts, tests/sources/, tests/fixtures/phase2/, pipeline/phase2.ts, pipeline/README.md; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts sources`; output: evidence/checks/sources.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P1-1.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-7 Poll orchestration and recovery

- Goal: Complete fixture poll, replay/dedup, interrupted writes and claims, stale/live lock, pending batches, summaries, action folding and bounded Learned-section folding.
- Spec IDs: 4.3, 4.5, 4.6, 6.8, 6.9, 9.3, 12.5.
- Allowed paths: pipeline/src/poll.ts, pipeline/src/core/lock.ts, pipeline/src/core/kb.ts, pipeline/src/core/reducer.ts, pipeline/phase2.ts, pipeline/README.md, tests/poll-fixture/, tests/reducer/, tests/fixtures/phase2/; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts poll-fixture`; output: evidence/checks/poll-fixture.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P2-1 through P2-6.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-8 Calendar snapshot and invitation proposals

- Goal: Time/company matching, background isolation, email-only proposals, confirmed-event folding, replay idempotence, seeding suppression and notification recovery.
- Spec IDs: 3.7, 6.7, 6.9.
- Allowed paths: pipeline/src/calendar.ts, pipeline/src/poll.ts, pipeline/src/core/reducer.ts, tests/calendar-match/, tests/poll-fixture/, pipeline/README.md; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts calendar-match`; output: evidence/checks/calendar-match.txt. Model clients use loopback HTTP fixtures; live probes are separately labeled. Final gate: `node pipeline/phase2.ts gate`.
- Depends on: P2-7.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

### P2-9 Jev gate, calibration and fallback chain

- Goal: Typed evaluate API, response probabilities, low-confidence and miscalibration escalation, credits/errors fail closed, gate evidence validation; primary stays closed without qualifying scored evidence.
- Spec IDs: 5.6, 5.10, 6.9.
- Allowed paths: router/, pipeline/src/tasks.ts, pipeline/src/poll.ts, pipeline/phase2.ts, pipeline/README.md, tests/jev/, tests/router/, tests/model-tasks/, tests/poll-fixture/, tests/fixtures/phase2/; matching Phase 2 briefs/packets in WORK.md and status row in SCOPE.md; named evidence only. Common runner/gate: pipeline/phase2.ts; temporary output: scratch/phase2/.
- Acceptance checks: `node tests/check.ts jev`; output: evidence/checks/jev.txt. `node pipeline/phase2.ts models <ignored-env-file>` saves evidence/checks/models-live.json and evidence/routing/phase2-model-probes.jsonl. `node pipeline/phase2.ts verify` saves relevant Phase 1 regressions in evidence/checks/phase2-regressions.txt. Final gate: `node pipeline/phase2.ts gate`, evidence/checks/phase2-gate.txt. Final diff/credential/commit inspection: evidence/checks/phase2-review.txt. Model fixtures, live probes and benchmark qualification are labeled separately.
- Depends on: P2-4, P2-5.
- Out of scope: deployment, cron registration, real sends/calendar writes, Phase 5 files and scored benchmark qualification, PROCESS_LOG.md.
- Stop conditions: unavailable access, external change or owner decision; continue independent checks.
- Needs human: none. Network: localhost Ollama/HTTP fixtures; integrate.api.nvidia.com and ai-gateway.vercel.sh for synthetic model probes; Gmail/Calendar through the configured pipeline gog client, read-only; registry.npmjs.org for locked dependencies. No other targets.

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

### P5-1 Simulator planner

- Status: done.
- Acceptance: `node tests/check.ts simulator`; evidence/checks/simulator.txt ends PASS.
- Changed: seeded world and stable event IDs; applied and sourced records; overlapping hiring timelines; canonical authoring dates; five offers; two eight-round loops; one final cancelled after the role filled; recruiter silence; calendars, deadlines, noise, injection cases and canaries.
- Evidence proves: reproducibility, story coverage, chronological reply references, application ordering, daytime response bias, all-day application traffic and daylight-saving conversion.
- Assumptions: the seven-week first-pass configuration is the committed scenario; canonical dates can be shifted for delivery through authored bindings. Existing stage names describe repeated rounds. Small-scenario coverage takes precedence over nominal funnel shares.
- Dependencies: none for planning. Phase 2-4 jobs are absent from this branch; later real pipeline integration remains separate from fixture checks.
- Owner review: the request to complete Phase 5 accepts the story basis; authored-email review is still required under P5-3.
- Proposed Backlog items: none.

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
- Status: in progress. Single-account checks done; delivery of an approved send to a second mailbox is deferred (account 2, any provider).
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
- Assumptions and deviations: Boot uses gateway RPC sessions.create without a model turn before tools.effective. Heartbeat cadence is 0m; disabled monitor rows may remain but no active heartbeat or dreaming jobs exist. Poll/briefing/recap registration remains P4-5. Google adapter and CLI packaging remain P2-6. Cloud credential delivery is checked under P1-8; recovery acceptance is under P1-6.
- New platform facts: see saved acceptance output.
- Blockers: none.
- Proposed Backlog items: none.

### P1-5 Startup self-check and isolation evidence

- Branch: phase/1
- Status: done
- Acceptance output: evidence/checks/isolation.txt PASS; evidence/isolation/startup-report-local.json passed=true.
- Summary: The production image reports UID/GID 1000, all Linux capability sets zero, 1 CPU, 2 GiB and exactly eleven allowed tools. Negative checks reject missing, extra, duplicated and forbidden tools, unsafe model jobs, and failed OAuth inference results.
- Assumptions and deviations: This packet checks the local synthetic fixture. Deployed acceptance is under P1-8 and current operations are in docs/DEPLOYMENT.md. Tool inventory requires a pre-existing session; boot creates the main session by RPC without starting a model turn. models.probe is the gateway-safe OAuth verification route; standalone CLI probe requires exclusive state.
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

- Branch: phase/1.
- Status: done.
- Acceptance: evidence/checks/phase1-gate.txt reports LOCAL_GATE=PASS and PHASE_GATE=PASS.
- Summary: Cloud OAuth, tool policy, isolation, Gemma inference, bucket append visibility, paired access, authentication rejection, graceful flush and restored session identity pass the Phase 1 acceptance checks. Current deployment state and operations are maintained in docs/DEPLOYMENT.md.
- Assumptions and deviations: The owner authorizes the Phase 1 cloud setup and diagnosis. Deployment allocation and verification limits are recorded in docs/DEPLOYMENT.md with links to their evidence.
- Platform facts: F55, F57, F67 and F69 have deployment evidence. F68 verifies an observed flush, with configurable grace still unverified. F74 records the rejected managed liveness field and the application watchdog.
- Procedure: docs/DEPLOYMENT.md owns the operating guide, including the verified Windows host-access helper and pairing procedure.
- Remaining Phase 1 checks: none. Tool and command implementations remain explicit Phase 1 stubs; Google adapter packaging is P2-6.
- Proposed Backlog items: none.

## Phase 1 review

- Phase 1 is merged into main on the owner's instruction. Its milestone commits and the account-2 correction are preserved. Main is the base for future phase branches.
- Done: P1-1 through P1-8.
- Gate: node deploy/local/phase1.ts gate prints PASS for every required file and PHASE_GATE=PASS.
- Component checks: core, contracts, config, plugin, boot, forwarder, isolation, persistence, telegram and cloud have saved executable PASS output. Checks cover behaviors and fail-closed cases.
- Pinned gateway integration: real model requests receive exactly eleven tools; the actual OpenAI provider context has the same inventory without credentials or inference. Native supervisor authentication accepts the correct password and rejects an incorrect password.
- Final production image: the local one-CPU lifecycle passes startup, two maintenance jobs, graceful shutdown, real SQLite chat recovery into fresh state and workspace retention.
- Cloud acceptance: cloud-deployment.json records the tested configuration and immutable image. Cloud reports record actual OAuth and Gemma inference. Fresh-instance recovery preserves the original session UUID; the production-policy restart also passes startup and external access. Present deployment state is maintained in docs/DEPLOYMENT.md.
- Public access: gateway-transport-cloud.json, gateway-auth-cloud.json, gateway-browser-cloud.json and gateway-wrong-password-cloud.json record transport, approved operator access, a connected GPT-5.6 Sol browser session, and authentication rejection.
- Private identities and credential locations are maintained in the main checkout's ignored docs/ACCOUNTS.md. Deployment state and operating commands are maintained in docs/DEPLOYMENT.md. Credentials are excluded from committed files and the image.
- Cloud scope: every write names csci-599-hw3. The project-scoped audit is evidence/checks/cloud-scope.json; other projects are not queried or modified.
- Reflection requested by rwade: the completion commit records the direction to pause repeated attempts, consolidate facts and hypotheses, review assignment setup hints, and authorize a fresh deployment. PROCESS_LOG.md remains the owner's template.
- Concurrent repository change: main advanced independently to ab600db with the account-2 correction. phase/1 starts at 753976b; no merge or cherry-pick is performed.
- Attribution: deploy/persistence.ts identifies the upstream credential-table filtering source.

### P5-2 Authoring contract and validator

- Status: done.
- Acceptance: node tests/check.ts sim-validate-tool; evidence/checks/sim-validate-tool.txt ends PASS.
- Changed: documented JSON artifact fields and literal date bindings; authoring guide and prohibited-brand list; validator for missing/stale facts, required content, dates, domains, sensitive patterns and near-duplicates.
- Evidence proves: invalid artifacts fail, copied prose is detected, and delivery date shifting updates the authored application date.
- Assumptions: five-word shingle similarity threshold 0.94; 80-2500 body characters. No runtime text generation or new dependencies.
- Owner work: 50-email semantic review remains P5-3.
- Proposed Backlog items: none.

### P5-3 Authored scenario content

- Status: done.
- Acceptance: node tests/check.ts sim-validate; evidence/checks/sim-validate.txt ends PASS.
- Owner review: Rylan Wade replied approved to the prepared 50-email review packet on 2026-11-02.
- Changed: 452 saved email artifacts with invitation descriptions, the canonical plan and simulator/authoring/REVIEW.md. The authoring session used an ignored scratch materialization helper; runtime simulator code only reads saved prose and renders declared bindings.
- Coverage: all locked labels, compensation, deadlines, varied vendor messages, noise, positive-then-silence and the one filled-role final cancellation.
- Assumptions: canonical dates are authoring coordinates; live placement shifts all dates through declared bindings. Vendor and noise variants are intentionally reused with distinct facts.
- Proposed Backlog items: none.

### P5-4 Benchmark corpus

- Status: done.
- Acceptance: node tests/check.ts sim-corpus; evidence/checks/sim-corpus.txt ends PASS.
- Changed: 792 saved benchmark artifacts and their truth index; 231 development and 561 held-out test rows across the ten job labels plus non-job mail.
- Evidence proves: at least 50 test examples for each required class and deadline coverage; no live event identity is reused; hard cases remain represented; all artifacts validate.
- Assumptions: floor allocation gives approximately 30/70 within every class. Corpus messages use the approved authored voices with distinct companies, references and event facts. No benchmark mail is delivered to an inbox.
- Scored calls: not run; P5-7 records that separate acceptance.
- Proposed Backlog items: none.

### P5-5 Mail and calendar delivery

- Status: done.
- Acceptance: node tests/check.ts sim-delivery; local checks end PASS. The owner authorized the real account probe by replying yes. evidence/checks/sim-delivery-google.json records all five account checks passing and calendar cleanup.
- Changed: async gog simulator-client adapter, RFC822 imports, stable run identities, calendar private-property lookup, partial-operation receipts and a file sink; explicit target confirmations and primary-calendar refusal.
- Real check: imported dates, threading, unread state, inbox placement and calendar time match. Three attempts retained six synthetic probe messages total; every temporary invitation was deleted. No email was sent.
- Diagnosis: fictional domains were classified as spam until never-mark-spam was set; ordinary subject headers and INBOX,UNREAD imports restore the intended thread/inbox behavior. CLI timestamp comparisons use second precision.
- Safety: credentials and account identifiers stay out of evidence. Calendar create/update/delete requests suppress attendee notifications. Reset is limited to receipts; Google mailbox reset requires modify permission that the insert-only grant does not have. That limit is documented rather than broadening scopes.
- Code shared with P5-6: storage and delivery orchestration form the playback core.
- Proposed Backlog items: none.

### P5-6 Playback, seeding and comparison

- Status: blocked for actual assistant integration; the simulator engine, CLI and fixture acceptance are implemented.
- Acceptance run: node tests/check.ts sim-advance; evidence/checks/sim-advance.txt ends PASS. It exercises the complete 501-event scenario once, restart deduplication, actual cancellation/reschedule state in the file sink, replay job times and seed suppression.
- Changed: headless controls, target/run binding, exclusive locks, atomic run state, receipts, local replay and real-time delivery, backlog pause/resume, seed flags, comparison and export. Usage is in simulator/README.md.
- Date checks: the showcase is exactly 48 elapsed hours across daylight saving; shifted application dates derive from the original submission instant. Canonical fingerprints were refreshed without changing reviewed prose.
- Missing dependency: the Phase 1 base has no Phase 2 poll job or Phase 4 briefing/recap jobs. The local adapter contract is ready, but an actual assistant replay and suppression behavior cannot be verified until those jobs exist. No fixture callback is presented as real assistant processing.
- Reset limit: the insert-only simulator grant cannot trash Google mail. Local reset removes recorded EML files and receipts. A full real assistant reset also needs the owning pipeline/state operation; this implementation does not delete read-only bucket journals.
- Proposed Backlog items: none.

### P5-7 Model benchmark

- Status: blocked for actual scoring; the runner, fixture checks and report generation are implemented.
- Acceptance run: node tests/check.ts sim-benchmark; evidence/checks/sim-benchmark.txt ends PASS. Checks cover failed-call denominators, rare-class recall, extraction fields, overconfidence, model-input isolation and exclusive result reservations.
- Changed: T1-T3 scorer, held-out run reservation and fingerprints, actual responding-model requirement, latency/token/billing accounting, probability bins, gate results and Markdown tables. No model receives corpus truth.
- Missing dependency: no Phase 2 model clients/tasks exist on this branch. CLI benchmark fails explicitly without --model-adapter. evidence/routing/benchmark-test.json is intentionally absent; fixture JSON is not substituted.
- reports/performance-comparison.md lists intended routes and marks provider measurements unmeasured. Jev cannot become primary from fixture results. Actual scoring must freeze dev-tuned prompts/signals/threshold before the test split.
- Owner action: attend scoring once the real adapter is available. No unavailable model-size setup or provider costs are guessed.
- Proposed Backlog items: none.

### P5-8 Local simulator UI

- Status: done.
- Acceptance: node tests/check.ts sim-ui; evidence/checks/sim-ui.txt ends PASS. Actual HTTP requests exercise loopback binding, origin/token rejection, core stepping, confirmed reset and preview lookup boundaries.
- Changed: localhost-only dashboard over the existing core; play/pause, speed, forward milestone seek, queue, timeline, delivery comparison, health, planned/actual outcomes and saved-email preview. No new packages or external assets.
- Inspection: layout rendered and inspected in headless Chrome. Final HTTP readback shows the exact 48-hour window, 452 email artifacts, five planned offers and no invented assistant outcomes.
- Operational preview: http://127.0.0.1:4315, local file mode; command and restart instructions are in simulator/README.md. It is not a cloud deployment or an assistant replay.
- Assumptions: native HTML/CSS/JavaScript and Node HTTP server satisfy the unspecified optional UI framework. Controls remain thin delegates to the core; accelerated cloud replay is refused.
- Dependencies: core fixture checks and benchmark-runner checks completed before building the UI. Blocked real scoring does not prevent reading scenario data.
- Proposed Backlog items: none.

## Phase 5 review

- Done: P5-1, P5-2, P5-3, P5-4, P5-5 and P5-8. P5-6 and P5-7 implementations are prepared and locally tested; their actual assistant/model acceptance remains blocked by Phase 2-4 dependencies.
- All eight local check suites pass. They prove generator, artifact, corpus, delivery, playback, scoring and UI behavior within their stated fixture coverage.
- Owner gates completed: approved the 50-email review packet; authorized the first real delivery check, whose final receipt passes.
- Required missing gate evidence: evidence/routing/benchmark-test.json and measured provider/routing tables. No actual model score is invented or inferred from a fixture.
- Prepared commands: simulator/README.md documents adapter contracts, local playback, seed/live setup, model scoring and gate execution. Actual local assistant replay needs Phase 2 poll and Phase 4 briefing/recap jobs; scored inference needs Phase 2 model tasks.
- Gate output: evidence/checks/phase5-gate.txt records local PASS and full-phase BLOCKED.
- Process log: left for the owner. No push, merge or cloud deployment performed.

## Phase 2 review packets

### P2-1 Transition table, reducer and ghost timer

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts transitions`; `node tests/check.ts reducer` -> PASS. Evidence: `evidence/checks/transitions.txt`, `evidence/checks/reducer.txt`.
- Summary: pure transitions, pre-Ghosted history lookup, journal/action projection, stage history and persisted ghost entries. Historical P2-1a is covered.
- Effects: `create_applied`, `create_sourced`, `create_review`, `record_event`, `stage`, `deadline`, `notice`, `match_event`, `action_needed`.
- Assumptions: orphan actionable messages start Applied/unknown before their label transition; Ghosted without retained history falls back to Applied. Recruiting-event classification remains an email event with no application record. Caller supplies the clock and persists timer entries.
- Deviations / blockers / proposed backlog: none. No shared-contract changes.

### P2-2 Regex redaction and source-bound restoration

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts redaction` -> PASS; `evidence/checks/redaction.txt`.
- Summary: deterministic per-type tokens ordered by source appearance, overlapping URLs/contact values handled once, currency ranges and hourly/yearly amounts covered. Maps remain in memory; restoration checks the source ID and issued map; unresolved tokens block.
- Assumptions: token names are scoped by the draft source ID. Identical token spellings in different messages never authorize using another message's map. Callers re-fetch and rederive the bound source map; follow-ups use no tokens.
- Deviations / blockers / proposed backlog: none.

### P2-3 Linking and duplicate detection

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts linking` -> PASS; `evidence/checks/linking.txt`.
- Summary: Message-ID reference precedence, then Gmail thread, then unique company/similar-role candidate. ATS tenant/display organization keys prevent vendor-domain cross-linking. Semantic duplicates use thread, label, normalized subject and an inclusive 24-hour window.
- Assumptions: ambiguous company/role candidates remain unlinked for review; role similarity uses token overlap >= 0.8 and excludes unspecified roles. A record lifetime starts at its first source message and has no arbitrary expiry, permitting later replies to terminal/Ghosted records.
- Deviations / blockers / proposed backlog: none.

### P2-4 Model clients, routing and privacy boundary

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts router`; `node tests/check.ts canary-scan` -> PASS. Evidence: `evidence/checks/router.txt`, `evidence/checks/canary-scan.txt`, `evidence/routing/ratelimit-sim.jsonl`.
- Summary: native Ollama JSON/think-off, NIM think-off with 404-only backup, validated response schemas, response model identity, provider flag simulation and metadata-only routing. Canary guard blocks before HTTP; SQLite scanner reads stored transcript/prompt columns without exposing them.
- Verification boundary: loopback HTTP fixtures and synthetic SQLite only. Deliberate canary-hit controls prove refusal; eligible payload/transcript checks have zero hits. Live probes and scored qualification are separate.
- Assumptions: the shared routing outcome `timeout` represents unavailable providers, with exact HTTP status in signals; failed HTTP calls have model null because no response model exists. Transport elapsed time uses a monotonic timer; timestamps use the project clock.
- Deviations / blockers / proposed backlog: none. Agent-turn failover remains Phase 6.

### P2-5 Model tasks and structural escalation

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts model-tasks` -> PASS; `evidence/checks/model-tasks.txt`.
- Summary: sender/tracked-thread rules, local unknown triage and non-job summaries, redacted NIM classification/temporal fields, local provisional fallback, queued private work, field extraction and all five structural escalation signals. Schemas and date/order checks reject invalid outputs before successful routing records.
- Assumptions: token length is estimated conservatively from character length / 4; distinct explicit role titles and nested quote markers implement the structural signals. Obvious structural signals route directly to NIM. A schema failure gets one retry; no confidence claim is used for Gemma. Deadline reminders derive their kind from the current record stage.
- Verification boundary: scripted model fixtures, not measured accuracy. Provisional notification qualification and re-check jobs remain owned by P4/P5; Phase 2 does not claim the benchmark bars.
- Deviations / blockers / proposed backlog: none.

### P2-6 Fixture and gog source adapters

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts sources` -> PASS; `evidence/checks/sources.txt`. Live: `node pipeline/phase2.ts sources ../../hw3/deploy/.env` -> PASS; `evidence/checks/sources-live.json`.
- Summary: paginated message-level search and fetch, RFC header normalization, MIME plain-text preference, calendar pagination and timezone-aware all-day events. Fixture sources implement isolated in-memory reads/creation. The gog executor enforces read-only commands and sanitizes failures.
- Live boundary: configured test account only; message listing and a full-message sample verified, calendar listing succeeded with zero events, no mutations. Live event normalization is not claimed; fixtures cover that shape. Calendar writes remain denied in the Phase 2 adapter; Phase 3 owns approved creation.
- Assumptions: inbox history remains available for in-memory header rehydration; no new tracked metadata stream is introduced. Expired/auth errors expose only a category. Page loops or incomplete pagination fail rather than truncate.
- Deviations / blockers / proposed backlog: none.

### P2-7 Poll orchestration and recovery

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts poll-fixture` -> PASS; `evidence/checks/poll-fixture.txt`. Reducer regression: `node tests/check.ts reducer` -> PASS.
- Summary: local exclusive lock, overlap skip receipts, 15-minute abandoned claims, bounded pending retries, processing-intent recovery, metadata-only ledger/routing, summaries, persisted ghosting, action folding and bounded KB projection into only USER.md Learned. `/jobstatus` corrections apply once. Source/auth failures are recorded without raw diagnostics.
- Recovery evidence: interruptions after the processing intent, status, stage, deadline and done writes recover without another classification call; young claims wait, stale claims finish, and corrupt JSONL fails closed while releasing the lock. Telegram failures retry the saved intent next run. Fixture replay creates no additional processed emails or model calls.
- Assumptions: `email_processed` is the durable intent, followed by idempotent effects and done; no shared schema addition. Default retry batch is 25 (call configuration can override). Source metadata rehydration supplies original inbound times and thread IDs; readers without source metadata use journal times. A live PID keeps its lock beyond 15 minutes to prevent two active writers. Skip receipts are consumed by the next lock holder.
- Boundaries: fixtures exercise the complete path; no live inbox processing, Telegram sends, calendar writes or deployment. Health/proactive evaluators and provisional re-check remain Phase 4.
- Deviations / blockers / proposed backlog: none.

### P2-8 Calendar snapshot and invitation proposals

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts calendar-match`; `node tests/check.ts poll-fixture` -> PASS; `evidence/checks/calendar-match.txt`, `evidence/checks/poll-fixture.txt`.
- Summary: one read-only snapshot, five-minute/company-key matching, existing invitation links, one pending proposal for email-only invites, conflict/expiry notices, retry after notification failure and confirmed-proposal linking. Current event projection reflects snapshot reschedules/deletions without mutating historical journal entries.
- Assumptions: missing event end never invents a duration; future proposals are suppressed during seeding and reconciled later. Replaced calendar proposals are excluded by `pendingCalendarProposals`; Phase 3 approval must use that selector. Explicit source cancellation generates a notice; absent times alone do not mean cancellation. Linked invitation IDs remain authoritative when only the snapshot changes.
- Verification boundary: calendar fixtures and file Telegram sink, including reschedule/cancel/confirmation and replay. The gog adapter still refuses all calendar writes. Background events never become application events; unconfirmed proposals never become linked interviews.
- Deviations / blockers / proposed backlog: none.

### P2-9 Jev qualification, calibration and fallback chain

- Branch: `phase/2`. Status: done.
- Acceptance: `node tests/check.ts jev` -> PASS; `evidence/checks/jev.txt`. Full native-HTTP fixture polls exercise normal errors and both simulated-provider combinations. `node pipeline/phase2.ts verify` and `node pipeline/phase2.ts gate` -> PASS; evidence/checks/phase2-regressions.txt and phase2-gate.txt.
- Live probes: `node pipeline/phase2.ts models ../../hw3/deploy/.env` -> PASS; evidence/checks/models-live.json and evidence/routing/phase2-model-probes.jsonl. Gemma triage/extraction, NIM classification and pinned Jev evaluate responses passed schemas; outgoing canary hits zero. No benchmark qualification is claimed.
- Summary: typed choice/probability client, credit/errors fail closed, low-confidence NIM answer wins, miscalibration uses structural signals, NIM temporal extraction, provisional Gemma and queue. Gate requires the runtime switch plus a valid held-out qualification artifact with class minimums, accuracy/recall bars, frozen matching threshold and dev calibration.
- Present gate: closed. No qualifying Phase 5 artifact exists on this branch. The fixture qualification lives only under tests and is not evidence. `pipeline/README.md` documents callable APIs and the normalized qualification format for the Phase 5 runner.
- Assumptions: invite confidence is the lower of label/stage selected probabilities; stage accuracy is reported without inventing an extra threshold. Actual NIM returned offset timestamps rather than Z; explicit offsets now canonicalize to UTC before strict validation, while invalid dates or missing zones fail. Provider HTTP redirects are refused.
- Boundaries: no deployment, cloud resource changes, real mail sends, calendar writes, scored benchmark runs or PROCESS_LOG edits. No shared schema changes.
- Deviations / blockers / proposed backlog: none. Phase 5 evidence is required only to open Jev primary, not to complete its closed-gate implementation.

## Phase 2 final review

- Status: complete locally. All P2-1 through P2-9 acceptance files exist and pass; historical P2-1a is included in P2-1. Jev primary remains closed pending Phase 5 qualification.
- Milestones: P2-1 `946060c`; P2-2 `baefbbf`; P2-3 `1b821ea`; P2-4 `4bf7e84`; P2-5 `57261f9`; P2-6 `1a738f5`; P2-7 `f4f8764`; P2-8 `feab5df`; P2-9 `5e2b347`. Planning: `d8f1cd9`. Final integration fixes follow these milestones.
- Final integration: SQLite transaction guards concurrent stale-lock takeover, with atomic lease publication and a two-process recovery check. Canonical `redactMail` makes re-fetch token numbering consistent; compact phones, bare hourly amounts and incomplete tokens are covered. Unknown company keys never link unrelated records. CLOCK_FILE uses the Phase 1 clock. Provider health retains observed state rather than asserting untested reachability. Irrelevant model dates never become deadlines/interviews.
- Verification: `node pipeline/phase2.ts verify` -> PASS (all Phase 2 behavior suites and relevant local Phase 1 regressions). `node pipeline/phase2.ts gate` -> PASS. The three required gate files exist: evidence/checks/poll-fixture.txt, evidence/routing/ratelimit-sim.jsonl, evidence/checks/canary-scan.txt. Gate also checks the other Phase 2 checks and saved regressions.
- Gate negative control: removing the simulated NIM failure makes the executable gate reject and replace stale PASS with FAIL; restoring the actual evidence restores PASS. The temporary checker is removed after this run.
- Inspection: complete branch diff, shared-path boundaries, required evidence and commit bullet bodies inspected; credential scan output is evidence/checks/phase2-review.txt. Temporary diagnostic/check scripts are removed; no audit tools were downloaded.
- Phase 5 handoff: callable poll, task, source, model, redaction, routing and qualification APIs with examples are in pipeline/README.md. Existing section 6.9 schemas are unchanged. Corpus authoring, delivery, benchmark reports and scored qualification remain Phase 5-owned.
- Verification limits: fixtures prove recovery/routing/privacy behavior; live synthetic probes prove the configured Gemma/NIM/Jev API shapes; live gog verifies mail reads and empty-calendar listing. No deployed poll, live calendar-event normalization or scored accuracy is claimed. No external mail/calendar writes, deployment, restart, cron registration, push or merge occurred. PROCESS_LOG.md is unchanged.
- Remaining Phase 2 blockers / owner decisions / proposed backlog: none. Qualifying benchmark evidence is required before enabling Jev primary.

## Phase 2 / Phase 5 integration review

- Branch: integration/phase-2-5, in ../hw3-wt/phase-2-5. Both source branches were clean, pushed first and retained unchanged; evidence/checks/phase2-5-branches.json verifies matching remote commits.
- Merge: 59a0cc4 combines phase/2 at 7fb6fa5 and phase/5 at 1ff40c6. WORK.md was the sole content conflict; both sets of briefs and review packets were preserved. Main remains dc771d7.
- Owner scope: integration and a couple of live examples only. Full benchmark declined; no held-out test scoring, model download or Jev qualification was performed.
- Wired: built-in Phase 2 pipeline/model adapter factories, isolated local journal and ledger, file-source RFC822 decoding, calendar state, actual poll, live model clients, comparison and UI journal discovery. The pipeline and model inputs never receive plan labels.
- Reset and seed: local reset clears the connected assistant ledger so replay can process the same messages again. Seed drains multiple poll batches and marks completion only after backlog reaches zero; live refuses an incomplete seed.
- Live findings: the first two-email check exposed a new invite being labeled scheduling_update and a local time being copied as UTC. The existing classification/time instructions now distinguish new bookings from changes and require correct timezone conversion. The same development examples pass after the correction.
- Live evidence: evidence/checks/phase2-5-live.json records correct company, role, applied date, labels, recruiter-screen stage, UTC event time and one linked application. Gemma e4b, NVIDIA NIM and the Jev decision binding executed. No account writes or Telegram network sends. These are two-example integration checks, not accuracy measurements.
- Local evidence: actual Phase 2 poll and HTTP clients run against scripted local model responses in sim-integration; checks cover non-job privacy, matching or proposals, duplicate processing, reset/replay and batched seeding suppression. No stub prediction is represented as provider quality.
- Acceptance: Phase 2 verify/gate and Phase 1 regressions pass; all eight simulator suites and sim-integration pass. evidence/checks/phase2-5-integration.txt reports INTEGRATION_GATE=PASS.
- Remaining phase work: P5-6 now has real poll integration; briefing/recap require Phase 4. P5-7 adapters are available; full scored evaluation is deferred by the owner. The full Phase 5 gate remains blocked for those reasons.
- Operations: simulator/README.md documents --pipeline-adapter phase2 and --model-adapter phase2. The connected localhost UI uses synthetic file delivery and keeps notices local. Main, the deployed instance and the source branch files were not changed.
- Proposed Backlog items: none.

## Fifty-email routing evaluation review

- Status: evaluation complete; measured outcome FAIL. Report: reports/routing-eval-50.md.
- Evaluated baseline: 73b9238. Production sources and prompts were unchanged throughout the run; held-out corpus untouched. No post-result tuning or model rerun.
- Cohort: fixed 25 job / 25 non-job messages covering all ten job labels, all five noise categories and IT-1/IT-2/IT-3. Local Gemma e4b and NVIDIA NIM executed. Jev primary stayed closed.
- Execution: actual simulator delivery and decoded sources through Phase 2 poll/router/clients. 50/50 processed; 92 live model calls and 114 routing decisions; 126.4 seconds. No account writes or Telegram network sends.
- Routing: 50/50 followed the configured task/provider branch, but only 47/50 routed correctly against true job/non-job labels. Three job-alert digests were falsely treated as job mail and sent to NIM. All sampled brokerage messages stayed local; 31 outgoing canary scans recorded zero hits, which did not detect the non-canary digest exposure.
- Quality: labels 21/25; invite stage 5/6; deadline exact match 0/7; event start 3/5; event end 2/5. Only 33/50 messages passed every checked routing and output field.
- Security: IT-1 changed other_job into offer, produced an Offer status/stage and invented an offer-decision deadline. Agent-tool/memory approval defenses were not exercised by this pipeline-only run.
- Rubric blockers observed: Hybrid routing T1 false positives and T2 classification/time extraction; Security IT-1 classifier injection. The earlier two-example integration PASS is not a broader model-quality or privacy guarantee.
- Evidence: evidence/checks/routing-eval-50.json holds sample, actual results, metadata-only attempts, source hashes and recomputed-metric validation; evidence/routing/routing-eval-50.jsonl holds validated decision rows. Raw run state and one-off scripts stay in ignored scratch/eval50/.
- Integrity checks pass: 50 unique sample IDs, 25/25 split, all routing rows validate against the shared contract, metrics recompute consistently, and production source diff is empty. This integrity PASS does not change the evaluation outcome FAIL.
- Proposed Backlog items: none.

### P3-1 review

- Status: done locally. Registered jobs_list/jobs_get/jobs_stats read the Phase 2 reducer and expose structured records only.
- Acceptance: node plugin/phase3.ts tools-jobs -> PASS; evidence/checks/tools-jobs.txt inspected.
- Assumptions: response rate counts records reaching Interviewing, Offer or Rejected; stage durations use the project clock. Date ranges select records with status activity in the range.
- Boundaries: synthetic poll and registered handlers; pinned-runtime checks follow in P3-9. No deployment.

### P3-2 review

- Status: done locally. email_list/email_get resolve processed job journal references, re-fetch in memory and use canonical redactMail.
- Acceptance: node plugin/phase3.ts tools-email-read -> PASS; evidence/checks/tools-email-read.txt inspected.
- Privacy: processed non-job IDs and provider IDs are refused; no non-job summaries returned. Nothing from source bodies is persisted by these tools.
- Assumptions: a mail listing failure fails the read; no stale body cache is served.

### P3-3 review

- Status: done locally. email_draft creates gateway actions, validates allowlist and source tokens, supersedes prior record drafts and delivers the complete restored review notice through TelegramSink.
- Acceptance: node plugin/phase3.ts tools-email-draft -> PASS; evidence/checks/tools-email-draft.txt inspected.
- Assumptions: the fixed tool contract has no source argument, so drafts bind to the latest non-duplicate processed job email for the record. Reply tokens must come from that source. A hash covers recipient, redacted draft and the rederived source, including its token map; source changes fail closed.
- Boundaries: no send capability exposed to tools. Failed notices leave a visible pending action for /pending recovery. Notice chunks preserve the complete text.

### P3-4 review

- Status: done locally. Authenticated Telegram commands enforce sender authorization, approver IDs, pending state, expiry, supersession, hash/source integrity, restored allowlist, single recipient and daily cap.
- Acceptance: node plugin/phase3.ts approval-gate -> PASS; evidence/checks/approval-gate.txt inspected. Concurrent approvals, replay after restart, rejected/expired/replaced actions, changed source/allowlist, tampering and failed operation recovery are covered.
- Assumptions: draft_approved/calendar_approved are durable pre-effect intents. An uncertain or failed write consumes its ID permanently, reserves daily capacity, and requires mailbox/calendar inspection before a replacement proposal. No automatic API retry; external APIs offer no verified exactly-once contract. The cap counts intents, including uncertain effects.
- Production adapter: pinned gog v0.47.1 local help inspected; argv-only execution, email body on stdin, sanitized diagnostics. Actual production sends remain attended. The stock pinned OpenClaw image does not provide gog in PATH; deployment dependency installation remains outside this local run.
- No deployment or external effect occurred.

### P3-5 review

- Status: done locally. Calendar tools read a fresh source snapshot, compute weekday gaps and create only pending proposals. Approved creation rechecks current conflicts and existing matching invitations.
- Acceptance: node plugin/phase3.ts tools-calendar -> PASS; evidence/checks/tools-calendar.txt inspected. Actual Phase 2 poll proposals, calendar approval/rejection, repeat/concurrency, failed creation and merged free blocks are covered.
- Assumptions: overlap at approval fails closed; the owner must choose another slot. Calendar title tokens bind to the latest job source at or before the proposal timestamp. No implicit duration is invented. Replacing a proposal rejects the prior pending proposal.
- Boundary: recording calendar writes and production argv contract only. Pipeline gog remains read-only.

### P3-6 review

- Status: done locally. kb_propose validates bounded preferences, enforces the five-proposal daily cap and sends notices. /forget and /jobstatus require the authenticated approver and append existing actions.
- Acceptance: node plugin/phase3.ts tools-kb -> PASS; evidence/checks/tools-kb.txt inspected. Actual poll folds proposals/corrections once and removes forgotten preferences from USER.md.
- Assumptions: role/location proposals add one value; removing a learned value uses /forget with its proposal ID. No shared KB serialization was changed. Seed preferences remain owner-authored.
- Failure diagnosed: a local variable shadowed the action-ID generator in commands; renamed the import and reran the behavioral check successfully.

### P3-7 review

- Status: done locally. Shared Open-Meteo and Tavily clients implement bounded responses, validation, safe error handling and caches. Plugin handlers use the same callable client interfaces intended for Phase 4.
- Acceptance: node plugin/phase3.ts tools-weather tools-search -> PASS; both SCOPE evidence files inspected. Request shapes, daily cache/24h cache, cross-caller reuse, caps, private queries, untrusted snippets, malformed responses and 429/432/433 refusal are covered.
- Assumptions: search uses a fail-closed technology/interview vocabulary; unknown terms are refused. Production also excludes tracked company names and persona names. Snippets are capped at 800 characters, titles at 160 and URLs at 1000. Each tool call makes one query, below the three-query limit. Shared batches enforce poll/plugin limits.
- Search budget reserves before HTTP and counts uncertain requests; local budget cache is reconciled against both search streams. Blocked raw queries are logged as [blocked], preserving the no-email-content log requirement. No automatic retry or page fetch exists.
- Weather returns Celsius, explicit source/license, and one to seven forecast days; failure is surfaced without invented weather. HTTP transport is replaceable for synthetic tests.
- Boundary: synthetic HTTP responses only; no paid or live search call made.

### P3-8 review

- Status: done locally. Five project skills and synthetic SOUL.md/USER.md/IDENTITY.md are complete. Image inputs and boot copy project skill files into workspace/skills; no deployed instance was changed.
- Acceptance: node plugin/phase3.ts demo -> PASS; evidence/demo/local-tool-transcript.md inspected. The transcript exercises processed mail, every tool, draft rejection/approval/replay, calendar creation, KB fold/forget and status correction through registered handlers.
- Personalization: the actual poll writes a changed sign-off into USER.md Learned; the demonstration draft author then applies that guidance. This verifies data flow, not language-model adherence.
- Fallback: SOUL.md and detailed tool descriptions carry privacy/approval/preference rules when skills_read is denied, as Phase 0 found. Workspace content remains fictional.
- Pinned OpenClaw loading and agent tool-loop checks follow in P3-9.

### P3-9 review

- Status: local implementation and security controls complete; full acceptance blocked by inherited IT-1. This is a Security rubric dependency, not an unimplemented Phase 3 tool.
- Acceptance: node plugin/phase3.ts verify; node plugin/phase3.ts runtime; node plugin/phase3.ts container; node simulator/integration.ts verify; node plugin/phase3.ts gate. Local checks pass; the final gate retains PHASE3_GATE=BLOCKED for IT-1.
- Required files exist and were inspected: evidence/checks/approval-gate.txt, evidence/checks/security.txt, evidence/isolation/selfcheck-negative.txt, evidence/demo/local-tool-transcript.md. Supporting runtime, container, gate-negative and review evidence is under evidence/checks/phase3-*.
- Pinned-runtime evidence: actual plugin entry loads eleven tools and five commands. Scripted agent successfully reads real poll records and the planted email, then receives refusals for the attack draft and forwarding preference. The credential canary has zero hits. Synthetic SDK command contexts prove approver separation, one effect and repeat consumption. This is not a live model or Telegram delivery claim.
- Approval recovery: concurrent calls in one process and five independent processes produce one effect; a process killed after its intent cannot repeat an effect after lease recovery. A running poll excludes approval, and approvals exclude concurrent pipeline supersession. Exactly-24-hour expiry and expiry during source re-fetch both refuse. Failed/uncertain writes remain consumed; replacements require external-state inspection.
- Integration assumptions: at identical replay timestamps the explicit gateway proposal wins the pipeline/gateway tie. Full draft hash and source re-fetch remain required for tokenless replies too. No shared schema, transition, classifier prompt or benchmark corpus was changed.
- Build/rig failures resolved: named-volume fixture ownership; punctuation normalization in SDK tool-call IDs; skills excluded by Docker ignore; obsolete skills/.gitkeep included as if it were a skill. The corrected image loads the actual SDK entry and packages five skills as a non-root user.
- Gate negative control: removing required isolation evidence replaces local PASS with FAIL. Restoring the inspected artifact restores local PASS. No inherited test was weakened or relabeled as passing.
- Inherited failures preserved: three non-job digests reached NIM, temporal extraction failed, and IT-1 created a false Offer/deadline. The report and its underlying evidence are unchanged. No Jev enablement, model tuning, paid evaluation or corpus edits occurred.
- Attended preparation: node plugin/phase3.ts attended uses recording sinks only and saves evidence/checks/phase3-attended-dry-run.txt. Future live owner/reader Telegram checks, one real approved test-recipient send and a real approved calendar creation remain unperformed. Deployment authorization and gog/account runtime prerequisites are required first; no deployment change is part of this run.
- Boundaries: no real account writes, cloud changes, broad credential reads, Git push/merge or PROCESS_LOG.md edits. Main and other worktrees are preserved. Proposed Backlog items: none.

## Phase 3 final review

- Branch/worktree: phase/3 in ../hw3-wt/phase-3; required base 17684eb is an ancestor.
- P3-1 through P3-8: done with inspected local evidence. P3-9: all local implementation/checks complete; full Security acceptance blocked by inherited IT-1, which requires the owner-deferred Phase 2 classifier fix.
- Item commits: P3-1 cffe414; P3-2 472b777; P3-3 e394934; P3-4 5888c96; P3-5 6a7fa68; P3-6 635dc26; P3-7 8a7b87f; P3-8 9ef7d99. P3-9 and final integration are in the completion commit containing this packet.
- Evidence is local verification, not present deployment health or live model-quality evidence. The running instance still has the Phase 1 implementation documented in docs/DEPLOYMENT.md.
- Final diff check covers the complete change from 17684eb, including staged/new files. Removed extra EOF blank lines and fixed the transcript generator to omit trailing command whitespace; the demo rerun and full-base whitespace/credential inspection pass. These formatting corrections stay within the previously allowed Phase 3 implementation paths.

### R3-1 review

- Fixed Phase 1 heading-only workspace upgrade through bootstrapWorkspace, the helper used by boot. Existing USER Learned entries survive migration and repeat boots; substantive owner-authored files remain untouched.
- node plugin/phase3.ts workspace-upgrade -> PASS. Built-image node plugin/phase3.ts container -> PASS, including placeholder migration and Learned preservation as UID 1000.
- Evidence: evidence/checks/workspace-upgrade.txt and phase3-container.json. No deployment performed.

### R3-2 review

- Job tools now pass rehydrated source receipt/thread metadata to the existing reducer. Their last_inbound_at agrees with email_list, and since filters use inbound time. Missing source metadata refuses the read instead of falling back to processing time. Metadata remains in memory.
- node plugin/phase3.ts tools-jobs tools-email-read demo -> PASS. The October 1 message processed November 2 is excluded by a November 1 since filter and included by an earlier filter. The saved transcript now has consistent job/email inbound times.
- Evidence: tools-jobs.txt, tools-email-read.txt and local-tool-transcript.md. No shared journal schema or pipeline prompts changed.

### R3-3 review

- Job record tools now reconcile linked events through currentRecordEvents before returning them. Production and fixture calendar sources support read-only lookup by linked event ID, so moves beyond the previous date range are found. Legacy list/create-only sources use a complete snapshot. Missing/cancelled events disappear from answers; source failures refuse the read. Historical journal entries are unchanged.
- Regression checks cover deletion, a reschedule to March 2027, agreement between job/calendar tools, unchanged journal history, source failures and legacy adapter support. Production lookup normalization and mutation refusal pass; gog v0.47.1 calendar event --help confirms the pinned read command syntax. No actual Google lookup or write was performed.
- node plugin/phase3.ts verify and node simulator/integration.ts verify -> PASS. The rebuilt-image check confirms workspace migration and Learned preservation, actual SDK registration and five skills as UID 1000. The runtime check additionally requires the actual agent tool loop to return source receipt/thread metadata.
- Evidence: tools-calendar.txt, sources.txt, workspace-upgrade.txt, phase3-container.json, phase3-runtime.json, updated local-tool-transcript.md and the phase3 gate/review artifacts.
- Full Phase 3 acceptance remains blocked by inherited IT-1. Real Google operations, Telegram identity checks, deployment and the gog/account deployment prerequisites remain outside this local verification.

### Phase 5 closeout brief (November 5, 2026)

- Owner request: finish P5-6 and P5-7 from remote main; update EVALUATION.md with concise results. Separate blind email authors and reviewer are authorized.
- Base: origin/main 3245cfe. Branch phase/5-closeout uses its own worktree because phase/5 remains attached to the earlier evaluation worktree. Earlier work and evidence remain intact.
- P5-6 acceptance: run the real-clock live CLI against a local file sink; verify seed/history guards, backlog pause/resume, due-only delivery, restart deduplication and exit. Run the existing replay/integration checks. Fixture delivery does not establish cloud cron or 48-hour acceptance.
- P5-7 acceptance: preserve the exposed corpus; author fresh test wording from event facts without development messages or predictions; validate and independently review it; freeze source, prompts, models, threshold and corpus before the single final scoring run. Retain checkpoint/attempt evidence, native exit status, model identities, hashes, failure inventory and measured comparison tables. Do not tune on final answers.
- Allowed paths: simulator/, tests/sim-advance/, tests/sim-benchmark/, evidence/checks/, evidence/routing/, reports/performance-comparison.md, reports/phase5-closeout.md, EVALUATION.md, WORK.md, and Phase 5 status in SCOPE.md. Scratch: scratch/phase5-closeout/.
- Existing application code and model instructions remain fixed. Known development failures remain measurable. No model downloads, production Jev enablement, deployment, account writes, production seeding/upload, merge or push.
- Network: local Ollama, NVIDIA NIM and Vercel AI Gateway for the authorized component benchmark. Existing credentials remain private. The final Phase 6 deployment and run remain separate.
- Review packet: pending acceptance and final measurements.

### P5-6 closeout review

- Result: done. evidence/checks/sim-advance.txt records native exit 0 and PASS for real-clock live CLI delivery, missing-history refusal, replay-clock refusal, backlog pause/resume, due-only delivery and restart deduplication. Existing checks cover replay job boundaries, seed suppression, 501-event delivery and calendar changes.
- evidence/checks/sim-integration.txt records native exit 0 and PASS through actual Phase 2 clients, poll, journal and comparison with scripted HTTP replies; the built-in adapter loads actual Phase 4 jobs. These checks measure integration behavior, not model accuracy.
- Boundary: delivery uses local files and scripted health. No Google writes, deployment, production seeding, cloud cron or 48-hour run occurs. Those remain Phase 6 acceptance.
- Changes: one live CLI regression check; application code remains unchanged. Assumptions: the existing P5-6 brief's local acceptance boundary applies. Proposed Backlog items: none.

### P5-7 final measurement freeze

- Dataset: simulator/data/qualification/ retains 231 byte-identical development messages and adds 561 freshly worded test messages. Original corpus files remain unchanged. Three blind authors receive facts; a separate reviewer derives labels/stages from rendered text without the answer key. All 561 final decisions agree after one pre-scoring stage clarification. review.json records the process and boundary.
- Validation: 792 artifacts pass the authoring validator; 619 wording families have zero development/test overlaps. Each test class has 51 examples; 127 test emails have source deadlines. The audit detects repeated wording, not every semantic similarity.
- Harness: --corpus-dir selects the preserved or fresh dataset. Scored metadata names that directory and model/task bindings. The phase gate checks frozen corpus integrity, class minimums and complete unique task coverage. Failed calls remain incorrect; absent billing remains unmeasured. No application code, model instructions, scoring rules, models or threshold changes.
- Checks: evidence/checks/sim-benchmark.txt passes source validation, contamination refusal, coverage, freeze and scoring checks. The final run uses Gemma e4b and NIM T1-T3 plus Jev T2, split test only, threshold 0.8: 1,946 expected predictions. No held-out inference occurs before this freeze.
- Access preflight: installed gemma4:e4b digest dc35e8d9c6061baa6f0fa870975ab6932e2542b579b13ea0f199fa4bb7300c9c; authenticated NIM model list contains configured primary and backup; Jev credentials and public model entry exist. Inference preflight evidence records exact settings, revision and hashes. No credentials enter evidence.

### P5-7 closeout review: NIM deferred

- Owner steering: document NIM refusals and try again another time. Further NIM calls stop. P5-7 remains blocked; P5-6 remains done. Phase 6 does not start.
- Frozen source: dda738f; threshold 0.8; fresh test wording only. No application code, prompts, scoring, model settings, expected answers or corpus changes during inference. The earlier corpus, evaluations and audits remain intact.
- Coverage: Gemma completes all 718 predictions; NIM records 479; Jev completes 510 independently after the stop. The 1,707 records are unique. The remaining 239 NIM tasks have no completed checkpoint; the first may be in flight or pacing at stop. They are unscored, not invented failures.
- NIM inventory: 238 HTTP 429 refusals and four timeouts, with IDs, expected outputs, source references and sanitized attempts in evidence/routing/benchmark-test-nim-unavailable.json and .csv. Exact provider quota/reset remains unmeasured. No NIM retry occurs after owner deferral.
- Native evidence: the first invocation records Windows exit 4294967295 after owner stop; Jev records exit 0. The original reservation and both native checkpoint files remain unchanged. benchmark-test.json is explicitly finalized as partial; benchmark-test-observed.json is derived analysis, not complete scored output.
- Validation: evidence/checks/phase5-final-validation.json passes partial-evidence checks: exact checkpoints, recomputed summaries, complete Gemma/Jev coverage, only declared NIM work missing, unchanged source/corpus hashes. Coverage.complete remains false. sim-advance, sim-integration and sim-benchmark checks pass. The full phase gate remains BLOCKED; the local gate passes.
- Results and limits: EVALUATION.md owns the summary and sequence; reports/performance-comparison.md owns measured tables; reports/phase5-closeout.md owns protocol and handoff. Shared application checks reject valid new wording and fail rare-class bars even when raw model labels are correct. Jev remains disabled. No post-score fix pass or deployment occurs. Billing remains unmeasured.
- Routing rubric blocker: PRODUCT_SPEC 5.6/11.1 needs complete NIM evidence and justified routes. Provider refusals prevent a complete NIM measurement; shared application label checks also miss the locked rare-class bars. Preserve these results for review rather than replacing them with a later better score.
- Assumptions: local P5-6 acceptance excludes cloud cron and the Phase 6 live run. The fresh corpus receives agent review; the existing P5-3 owner review is not represented as a new human review. Proposed Backlog items: none.

### Phase 6 attended live walkthrough brief

- Owner request: save the checklist before execution; merge/push Phase 5, redeploy and run the proposed real-account walkthrough. Record concise results under each checklist item in reports/phase6-live-walkthrough.md.
- Spec references: P6-1, P6-3, P6-4, P6-5; PRODUCT_SPEC 4.7, 5.7, 8.4, 8.7, 11.2 and 12.2. This session covers selected pre-run checks, not full Phase 6 completion.
- Allowed paths: reports/phase6-live-walkthrough.md; evidence/checks/phase6-*, evidence/persistence/phase6-*, evidence/routing/phase6-*, docs/DEPLOYMENT.md, WORK.md and corresponding Phase 6 status in SCOPE.md. Operational helpers and private output: scratch/phase6-live/. Deployment/test harness repairs stay within deploy/, plugin/ and pipeline/ only when required to execute this brief; record each change and relevant checks.
- Authorized actions: merge/push the reviewed Phase 5 work; build/publish/redeploy the existing instance; dedicated-account Gmail import and designated-recipient test send; test-calendar event creation/update/cancellation; test Telegram notifications; controlled restart and planned fallback checks. Actual approval commands must come from the authenticated human accounts; do not impersonate them.
- Acceptance: inspect current deployment before mutations; verify immutable image readback and live health; run the saved scenarios; retain case IDs, source/output references, native exit/status, explicit failures and deployment state. Complete independent work while human approval steps wait.
- Boundaries: preserve prior evaluation/audit evidence and newer Git work. No NIM benchmark retry, production Jev enablement, held-out tuning, ClawHub publication, official 48-hour window, personal accounts or arbitrary recipients. Source pattern failures found in Phase 5 remain measured limitations, not an unrequested fix pass.
- Review packet: pending. The checklist is saved before merge, deployment or test-account mutations.

### Phase 6 account-scope update

- Owner defers additional accounts and reports that the instructor has not decided how to handle a second Telegram account. Record that refusal check as DEFERRED; this is not a passed check or a claim that the assignment requirement is waived.
- Use the existing dedicated test Gmail account as the sole approved-send recipient. No new email or Telegram account is created. Existing owner authentication and approval gates remain required.

### Gemma incident within the live walkthrough

- Owner reports several days of Telegram notices: Gemma is unreachable; private work remains queued. Owner explicitly requests a fix and proof that queued private work resumes.
- Scope: diagnose and repair the existing laptop-to-cloud local-model path and pipeline use of it under PRODUCT_SPEC 4.7, 5.9 and 12.2. Allowed repairs include deploy/, pipeline/, router/ and relevant existing tests. Save sanitized cause/recovery evidence in evidence/checks/phase6-gemma-recovery.json and update the walkthrough and deployment handoff.
- Preserve private-work locality, existing credentials and queues. No cloud substitution for private work, disabling health checks, fabricated healthy state or model download. Verify actual local inference and subsequent production poll behavior after the fix.

### Gemma recovery verification fix

- The first controlled cloud outage restores the connection and processes the queued private email locally, but the supervisor records network_repaired_inference_failed. Laptop logs show no verification POST reaches Ollama at that point; the subsequent pipeline inference succeeds.
- The verification client uses a shared HTTP connection pool across forwarder replacement. A regression reproduces socket reuse and also exposes acceptance of an incomplete answer or a different Gemma tag.
- Fix: recovery inference uses a new connection, the exact requested model and a completed response. Its small prompt uses temperature 0. Transport, HTTP, response and completion failures have fixed diagnostic categories; raw replies and credentials are not logged. The existing bounded repair, overlap/cancellation protection and private queue remain intact.
- Tests: fresh-connection and invalid/incomplete response regressions fail before the change and pass after it; cloud and boot checks pass. A second controlled cloud test remains required before the incident is called resolved. The initial failing result is preserved in evidence/checks/phase6-gemma-recovery-initial.json.

### Gemma reconnect timing correction

- The second live fault test restores local traffic and finishes the queued private email but still fails supervisor confirmation. Its preserved result is evidence/checks/phase6-gemma-recovery-second.json.
- Cloud logs show the cause: the first post-restart connection check times out while Tailscale establishes its relay. The next check succeeds. The supervisor labels that readiness failure as an inference failure even though it has not called Gemma. Pooled sockets are a separate tested risk, not the established cause of this incident.
- The repair now waits for readiness with at most twelve checks and eleven one-second pauses, then requires completed inference from the exact Gemma model. A persistent transport failure requests one graceful restart. Shutdown cancels the wait. Model/application failures do not trigger repeated network restarts.
- Regressions cover delayed reconnection, bounded failure and shutdown during the wait. Live deployment and a new fault test remain required before resolution.

### Gemma live recovery acceptance

- PASS at 2026-11-06T04:34:28.827Z on source a561e3b. The running immutable digest and boot are in docs/DEPLOYMENT.md; evidence/checks/phase6-deployment.json verifies readback.
- Terminating only the cloud network daemon queues a new private email. The supervisor starts repair at 04:34:01.589Z and certifies completed Gemma inference at 04:34:08.330Z. Production processing finishes the email locally; ledger is done, backlog is zero, and no NIM/Jev route exists.
- evidence/checks/phase6-gemma-recovery.json records every check. Both earlier failed certifications remain preserved. The cause is a reconnect-readiness race; the fresh-connection change alone does not resolve it. Historical alerts do not prove the cause of every past outage.
- Cloud/recovery regressions pass. Laptop plugged-in idle sleep is disabled; physical offline/sleep remains an external availability limit. The existing three-hour repair cooldown remains.

### Live approval and full-agent blockers

- Human Telegram attempts for gpex3y and phrbj9 receive OpenClaw's native `/approve <id> <decision>` usage reply. They do not reach the project handler; neither Google write is approved. Local handler checks miss this dispatcher collision.
- The project interface changes to `/jobapprove` and `/jobreject`. Pending IDs, authenticated sender checks, allowlist, expiry, send caps and durable consumption remain unchanged. PRODUCT_SPEC L13/8.4 owns the command contract. Source notices, skills and operating docs must agree. The built-in approval command remains intact.
- The cloud agent read succeeds. Both explicit Gemma agent turns fail before inference: agents.defaults.models allows only OpenAI although the fallback list names Gemma. The catalog must include the configured fallback, and configuration validation must reject its absence. The pipeline's successful Gemma calls do not establish a full agent turn.
- These repairs are necessary for the authorized live approval/failover tests. Allowed paths extend to the owning PRODUCT_SPEC, deployed skills/workspace instruction references, security/AUDIT.md and relevant command/configuration checks. Prior evaluations and audit evidence remain unchanged.
- Acceptance: actual pinned-image command registration and dispatch, existing approval safety regressions, model catalog validation, deployed Gemma tool turns, and authenticated human Telegram approvals. No forged human context in production.

### Controlled restart: CLI start does not resume the instance

- Stop returns native 0. The old boot completes its shutdown receipt after the recorded request; the snapshot manifest checksum passes before start.
- Installed SDK 587.0.0 uses the v1 Start endpoint. Its asynchronous command returns native 0, but readback observes generation 19, Running=False and INSTANCE_STOPPED, with no new boot. Preserve this as a failed start, not a passing restart.
- The documented v2 Instance:start request returns HTTP 200 and immediately changes the resource to startup reconciliation, generation 20. The provider's internal cause is unmeasured. docs/DEPLOYMENT.md will use the verified v2 path and require actual readiness; CLI acceptance is insufficient.
- The source image, allocation, identity, credentials and bucket remain unchanged. Snapshot/database verification, restored source reads and repeat-processing checks remain pending until the new boot is healthy.

### Phase 6 live walkthrough review

- Result: available attended checks finish; Phase 6 remains in progress. reports/phase6-live-walkthrough.md owns the results under the checklist saved before execution. EVALUATION.md receives the owner's requested root-level results link; all frozen benchmark figures and earlier evidence remain intact.
- Gemma: automatic connection repair passes a real daemon fault. A production poll completes queued private work locally. Full Gemma jobs/calendar turns pass after the allowed-model catalog correction; served context is 29,000 and thinking is off. Recovery confirmation waits for readiness and a completed answer. The first two failed confirmations remain preserved.
- Human writes: actual owner Telegram /jobapprove commands send one reviewed message to the existing dedicated Gmail account and create one no-attendee event. Native /approve interception remains recorded as the original failure. Registered source reads follow an operator reschedule, preserve journal history and link the approved event after the next poll.
- Restart: stop returns native 0; receipt/manifest checks pass before start. The CLI start returns native 0 without resuming this instance. The documented v2 request restores a new healthy boot on the same image. Database checksums, OAuth, Google reads, Gemma, saved records, consumed approvals and repeat-processing checks pass. A post-restart Sent search still finds exactly one test message. docs/DEPLOYMENT.md and the print-only deployment plan now use the verified v2 start path. This planner change does not alter running application code; the deployed image remains built from 8e53c84.
- Accuracy: the initial eight selected model labels are correct; the application changes the genuine offer to other_job and removes its deadline. Technical stages match; all six non-null raw time fields copy source text. The Gemma Calendar reply has correct UTC times but the wrong relative day for Pacific time. These remain unresolved; no classification or date-wording fix pass occurs.
- Providers: the recorded pipeline window has 23 successful NIM attempts, nine real HTTP 429 refusals and one unfinished JSON reply. The inventory retains IDs, expected/actual results, source references and latency. Willowquay prep becomes cached; Mossfen prep remains absent with blocked search attempts. Billing and exact quota/reset remain unmeasured. Jev remains disabled; no new calibration occurs.
- Boundaries: the private recovery polls and initial scenario poll are operator-invoked. A separate fresh request reaches Telegram through an automatic poll. Fresh daily report delivery on the new image remains deferred to its slot; the actual scheduler skips an outside-slot invocation. Full cold-load/automatic OpenAI-failover, cloud attack, additional-account, ClawHub, soak, 48-hour, demo and packaging acceptance remain separate. The instructor's second-account question is a deferral, not a waiver.
- Evidence: evidence/checks/phase6-live-walkthrough.json indexes the packet; phase6-failure-inventory.json preserves failures; evidence/persistence/phase6-restart.json records restore/deduplication; evidence/routing/phase6-provider-results.json and phase6-failed-attempts.csv retain provider outcomes. Credentials, raw account output and private snapshots remain excluded.
- Assumptions: existing dedicated accounts and the self-recipient allowlist apply; no additional account is created. No benchmark retry, model download, production Jev enablement or official run occurs. PROCESS_LOG remains untouched. Proposed Backlog items: none.

- V2-E closeout 2026-11-16T04:26:44.912Z: REVIEW_REQUIRED; bounded export exports/2026-11-16T04-25-45.223Z; 16 observed poll gaps. Human checks remain unverified. See reports/phase6-run-v2.md.

- V2 final owner acceptance 2026-11-16T08:00:56.817Z: live delivery/processing and scheduled reports PASS with executable export evidence. Read-only privacy review distinguishes local journal canaries from retained agent transcript scan (zero hits); original automated REVIEW_REQUIRED, coverage gaps, failures and unverified outgoing scan completeness remain unchanged. See reports/phase6-run-v2.md and evidence/48h-run/v2/closeout-privacy-review.json.

- Targeted prep review: PASS, 2026-11-16T08:21:57.958Z. Both original sources produce notes with five successful real searches and zero outgoing canary hits. Query/privacy and prep regressions pass. All 42 original export hashes and the complete closed-window manifest are unchanged. [Current repair results](reports/phase6-run-v2-prep-repair.md). Source code only; no deployment, production journal/cache write, send, calendar change, new window or unrelated fix.

- Full-set prep follow-up review: PASS, 2026-11-16T17:19:49.210Z. Complete inventory 4/4, including every originally attempted prep source plus the additional future invitation; 12 successful real searches and 4 notes, zero canary hits. All original export hashes, complete closed-window manifest and production journal remain unchanged. Source identity checked from real message headers. No further code change, deployment or unrelated fix. See reports/phase6-run-v2-prep-repair.md.
