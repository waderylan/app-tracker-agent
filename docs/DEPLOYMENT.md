# Deployed instance

## Current deployment

- **Verified 2026-11-17T03:58Z:** memory raised from 2 GiB to 4 GiB (commit `caf8b17`; configuration only, same image and source `317f663`), generation 171, boot `02c3fad4-18c8-4da5-a812-9968f86e3f2d`. Reason: at 2 GiB the gateway held 1.44 GB and the container about 1.8 GB after 9.7 h; 9 minutes after the 4 GiB boot the gateway held 1.62 GB; the instructor stated on Piazza that restarts during grading are penalized, so the instance needs headroom to run without restarts. The same restart loaded the pipeline Google sign-in renewed at 2026-11-17T03:40:26Z. Rollout took 461 s. Snapshot/restore, source hashes (line endings normalized), the renewed grant, a fresh production poll, preflight and restored state pass; the container reports a 4294967296-byte limit. [Rollout](../evidence/checks/memory-4gi-deploy-rollout.json), [checks](../evidence/checks/memory-4gi-deploy-verification-followup.json), [preflight](../evidence/checks/memory-4gi-deploy-preflight.txt).
- **Verified 2026-11-16T18:04:07Z:** main commit `317f663` runs at image digest `sha256:94739e68e3575c9cc2d5e1ed705b892b14d4090177e8bf99bd2150cb37a4663f`, generation 170, boot `ff86715c-a034-4c58-b15f-6e53c8404f6c`. Rollout took 597 s. Snapshot/restore, all deployed source hashes, the mounted Google grant, a fresh production poll and restored state (tools, jobs, memory, Telegram, configuration) pass. Preflight passes 10 of 11 checks; the remaining boot-event check timed out in local `gcloud` and passes on rerun. [Stages](../evidence/checks/post-v2-deploy-verification.json), [preflight](../evidence/checks/post-v2-deploy-preflight.txt), [follow-up](../evidence/checks/post-v2-deploy-followup.json).
- Deployed changes since v2: interview-prep query relaxation (L76), payload-scan `scan` stream, local-summary canary separation, named rejection reasons, 15-minute recovery limit (L77).
- Restart timing: request-to-ready measured 7.9 to 12.3 minutes across v2 restarts. Cold scheduling takes about 3 minutes, OpenClaw `gateway_startup` 1.9 to 3.8 minutes on this allocation, and the startup OAuth inference probe 1 to 1.8 minutes.
- Two earlier baseline attempts stopped before any change because Telegram's `getMe` returned HTTP 502 after 16 s; the instance was unchanged.
- Grading hold: all `A3-v1-*` and `A3-v2-*` Windows tasks are disabled. Do not redeploy or restart until regrades close. Both Google sign-ins were renewed 2026-11-17 (03:40Z and 03:41Z) and lapse 7 days later; a pipeline renewal takes effect only after a restart.

## V2 unattended single-window operation (closed)

- V2 closed at its original November 16 04:25:43.943 UTC cutoff. Live delivery/processing and all four scheduled report deliveries pass; owner acceptance, coverage gaps, original failed checks and the journal-versus-agent canary review are recorded in the [closeout report](../reports/phase6-run-v2.md). Original export status remains REVIEW_REQUIRED; deferred grading checks remain unverified. The closed-window controls skip further run restarts and do not stop grader access.
- Interview-prep fix b4c09a9 is deployed as part of `317f663` (see Current deployment). Post-run results are in the [repair report](../reports/phase6-run-v2-prep-repair.md).
- **Verification freshness:** the final in-window observation is 2026-11-16T04:24:09.891Z; post-window memory/configuration/tools/jobs/Telegram verification is 04:26:45.737Z. These are named checkpoints, not a fresh health claim for the documentation edit. [Last observation](../evidence/48h-run/v2/latest.json), [post-window verification](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/post-window-health.json).

**Grader-announcement image verified, 2026-11-14T07:03:15.154Z:** source `98e2fddbaab28cac546e7bae32ba26dd99a745d9` is running at the image digest in the resource table, generation 124, restored boot `6b3f317d-0574-4dc9-ab2e-ee432b3e1c86`. Readiness recovered at 06:59:08.802Z after the 06:50:47.885Z image update. All 91 application source hashes, loaded renewed Google grant, imported keyring grant, production polling, preflight and restored-state checks pass. The instance bindings, owner memory, tools/jobs and send controls remain verified. [Deployment stages](../evidence/48h-run/v2/redeploy-2026-11-14T06-49-27.903Z/verification.json). Actual deployed meeting/draft behavioral verification is recorded separately under the v2 evidence directory.

- Deployed behavior verified at 2026-11-14T07:20:35.590Z: natural polls deliver both primary-calendar meeting alerts and repeat neither, Gmail drafts save inside the source thread, and the deployed unlisted-recipient guard refuses. Test drafts/meeting are removed and Sent is unchanged. [Combined receipt](../evidence/48h-run/v2/grader-redeployment-verification.json) retains the original incorrect-recipient test FAIL and the corrected PASS. No owner approval command or send was attempted; attended identity checks remain separate.

- This is the owner's explicitly authorized response to new grader checks released during v2. The [run report](../reports/phase6-run-v2.md) records why the exception was needed, and the [deployment ledger](../evidence/48h-run/v2/deployments.jsonl) preserves the old/new image, source, boot and UTC interval. The original v2 clock and simulator state continue unchanged.
- The cloud now loads the owner's 2026-11-14T06:16:30Z Google consent with `gmail.compose`, stored as secret version 4 without a second interactive sign-in. Future pipeline renewal uses the updated compose scope in `renew-google.ts`. Approval remains required for sending; draft copies use `--gmail-no-send`.

- Latest owner authorization supersedes the older human-admission and replacement-window restrictions for v2 only. [Authorization](../evidence/48h-run/v2/authorization.json) preserves the limitations; `admission_verified` remains false. Application approval gates are unchanged.
- Use the existing [window manifest](../evidence/48h-run/v2/window.json) for historical UTC bounds, placement, image and CLOSED status. Never reopen, initialize, reseed, reset, backdate or extend this run. Post-run remediation records its own actual timestamps and retains completed deliveries and original evidence.
- Fresh technical preflight and the independent Lightning pipeline-model request pass before start. The prior primary-endpoint timeouts remain preserved. Current boot/image checks remain in the run's timestamped receipts.
- During the run, `A3-v2-live` repeats every five minutes with `IgnoreNew`, `A3-v2-restart` uses the report-safe three-hour schedule, and `A3-v2-supervise` observes/repairs every two minutes and at logon. After CLOSED, run controls return without extending the window; later scheduled restart invocations record skipped receipts. They no longer provide in-window monitoring or delivery. The Windows account must remain signed in, powered and connected for laptop Gemma and grader access.
- The supervisor preserves dead simulator lock files before reclaiming them, checks process identity before stopping a stale worker, and retains bounded restart failures and verified recovery stages. Native failed-state restart is attempted only after shutdown/snapshot validation. Consent and application approvals are never automated.
- Local monitor, post-restore journal and export reads reacquire the gcloud access token once after HTTP 401 and retry once. A 403 or repeated 401 still fails. Sanitized token-refresh events retain the original status; no token is logged. This does not renew Google consent or alter run/recovery deadlines.
- In-window health reporting follows PRODUCT_SPEC L74. Routing-confirmed prep-output rejections appear as feature degradation with separate `pipeline_status`; individual failed calls remain failed. Missing attribution, provider failures and operational failures retain attention status. Later prep query/prompt changes follow L76 and remain undeployed as recorded above.
- The old observe/prepare/readiness-restore tasks are disabled. The keep-awake settings remain in effect through operation and grader hold; original settings remain privately saved. Windows Update pause and physical continuity remain unverified where human participation is unavailable.
- Inspect task definitions with `powershell -NoProfile -File deploy/local/attempt-unattended.ps1` (readback only). Original task definitions, raw task stdout/stderr and bounded-command failure diagnostics are private under `scratch/run-v2/`. Mirror failures and simulator exits also retain transport receipts in the existing simulator state directory. Sanitized observations, incidents, per-attempt recovery, schedules and exports remain under `evidence/48h-run/v2/`.
- Fixed-end export, verification and closeout commits are complete; the [closeout receipt](../evidence/48h-run/v2/closeout.json) links the original bounded export. The final report includes the later privacy review and separate prep remediation. Runtime shutdown is not part of closeout. No new observation window is scheduled.

## Prior preparation and deployment records

This is the authoritative document for the current deployment and how to operate it. [PRODUCT_SPEC.md](PRODUCT_SPEC.md) owns the product design; [SCOPE.md](../SCOPE.md) owns phase status. Evidence files record individual checks.

**V2 seed completed, 2026-11-14T02:45:20.637Z:** 422 history emails are processed into 105 records, matching all 105 history applications. Source reconciliation has no mixed, split, merged or unmatched records; no unresolved provisional classifications remain. All nine uploaded JSONL files match the validated local seed bytes. The pinned application image is unchanged, generation 120, restored boot `ea2a7237-2de8-416c-90cf-e2365a3e1e9f`; public probes and restored memory/configuration checks pass. Further window-preflight follow-up is recorded separately. [Seed completion](../evidence/checks/run-v2-seed-validation.json), [upload bytes](../evidence/checks/run-v2-seed-upload.json), [recovery receipt](../evidence/48h-run/v2/seed.json), [Window state](../evidence/48h-run/v2/window.json).

- The local seed uses the already configured NIM backup after the primary Lightning endpoint times out; actual requested/reported identities remain in routing. No live cloud model binding is changed. Original Gmail rate-limit, interrupted-worker and stale-lock failures remain in the run's restart log.
- At this historical seed checkpoint no operating start is recorded. The later actual run is now CLOSED under separate owner authorization; its [window manifest](../evidence/48h-run/v2/window.json) retains the original bounds and unverified admission. See the [historical preparation review](../reports/phase6-run-v2-preparation.md) and [final closeout](../reports/phase6-run-v2.md).

**Merged-main deployment verified, 2026-11-13T20:42:02.069Z:** image built from main commit `82164d7e41cd6f631c74d439ab7ec909fc907b62` is running at the immutable digest below, generation 117, boot `f274f216-374a-4f93-a2cc-a2c5954c864b`. Rollout readiness completed in 493072 ms. Both public probes return 200; the deployed source hashes match all 91 checked build inputs. Instance bindings, learned memory, shutdown snapshot and restored state are verified. The mounted Google pipeline grant matches the renewed grant and the live keyring matches that mount. Fresh production polling, primary/local inference, tools/jobs, Telegram and duplicate checks pass. [Stage verification](../evidence/checks/main-deploy-verification.json), [rollout](../evidence/checks/main-deploy-rollout.json), [source and Google grant](../evidence/checks/main-deploy-source.json), [preflight](../evidence/checks/main-deploy-preflight.txt).

- Both Google clients renewed on November 13; the pipeline renewal is applied by this boot. No new 48-hour run, seed, inbox cleanup or simulator schedule was started. The earlier repair attempts and interrupted v1 evidence remain separate.

**Post-v1 repair verification, 2026-11-13T19:30:15.549Z:** actual image matches the current resource table, generation 116, boot `9870ea46-7250-41b3-bd3f-4d3333d78e49`. Public startup/readiness return 200; exact deployed source hashes and complete unfiltered status categories pass. The controlled restart completes cloud recovery in 459196 ms and its real post-restore poll, preflight, learned-memory/configuration, Telegram, eleven tools/five jobs and duplicate checks pass. [Deployment/source verification](../evidence/checks/run-repairs-deployment.json), [full recovery](../evidence/checks/run-repairs-recovery-live.json), [preflight](../evidence/checks/run-repairs-preflight-live.txt), [agent statistics trace](../evidence/checks/run-repairs-statistics-live.json).

- The initial repair rehearsal times out at its original twelve-minute limit and remains FAIL; its boot becomes healthy afterward. The successful retest does not replace that failure. [Initial receipt](../evidence/checks/run-repairs-recovery-live-initial.json), [startup stages](../evidence/checks/run-repairs-startup-stages.json).
- New-attempt preparation is SETUP only under `evidence/48h-run/v2/`; no actual start, new simulator drip, new scheduler or inbox/calendar write occurred. Technical readiness does not waive attended admission checks. Mixed older-run scenario history is detected and blocks admission; see [repair review](../reports/phase6-run-repairs.md).
- This earlier repair verification preceded Google renewal. The merged-main checkpoint above verifies the later boot and renewed grant; completed v1 evidence remains separate.

**V1 closeout verified, November 13, 2026, 17:38Z:** the one-shot `A3-v1-closeout` ran at 03:00 Pacific and completed at 03:07 with native exit zero; Task Scheduler has no next trigger. The [execution receipt](../evidence/checks/phase6-run-v1-closeout-result.json) confirms a completed fresh independent read-only audit and no collection errors, automatic repairs or runtime changes. The [consolidated run summary](../reports/phase6-run-v1-summary.md) contains the incident findings, observed successes, remaining dependencies, owner discussion and finishing prompt. The [window record](../evidence/48h-run/v1-window.json) owns the actual completion; its result remains REVIEW_REQUIRED. The audit does not qualify this interrupted evidence as a clean continuous 48-hour run or admit the next run.

- [Final manifest](../evidence/48h-run/v1-final-manifest.json), [source reconciliation](../evidence/48h-run/v1-final-reconciliation.json) and `evidence/48h-run/v1-export/` preserve all touched Pacific dates, baseline state journals and paginated native logs. [Morning verification](../evidence/checks/phase6-run-v1-closeout-verification.json) matches all 30 exported hashes and the independent report receipt, confirms all 23 live sources processed, and finds no configured secret values. Export-local Git attributes preserve manifest byte hashes across Windows checkouts. The report hash records the original generated bytes; Markdown line-ending conversion on another checkout can change that hash.
- At collection time 11:00Z, actual deployment readback reports the frozen image/source from the window record, CONDITION_SUCCEEDED, generation 109. This is the collection checkpoint, not a fresh 09:38 Pacific health check. Cloud assistant shutdown was not requested or performed. Original monitor/restart helpers skip after the recorded ending; the reporting task schedules no further review or weekend run.
- Keep the completed evidence and original failures. Private CLI streams, the sanitized reviewer snapshot and one-off drivers remain under ignored `scratch/run-v1/`. [Scheduling evidence](../evidence/checks/phase6-run-v1-closeout-schedule.json) preserves the hidden launcher and unchanged original task definitions; initial quoting, wait and time-comparison diagnostic failures remain recorded. The [review brief](../reports/phase6-run-v1-closeout-brief.md) owns report scope. Read the independent findings before supported repairs; no application fix, reseed, account write, deployment, push or merge has occurred during closeout.

**Night reconnection checkpoint, 2026-11-13T07:12:11.115Z:** all 23 live emails are delivered and processed with matching classifications. Natural 07:10:17Z polling has Gemma/NIM healthy and zero backlog; actual cloud-to-laptop transport responds. Frozen image/source remain unchanged, generation 106. Windows sleep/wake records span 05:45:13Z-07:07:42Z. The 20:45 Pacific scheduled check fails in its pre-restart memory read and never reaches cloud stop/start. External power is disconnected, battery 93%; AC failure remains. Next existing restart is 23:45 Pacific; the original observation target stays 10:09:45Z. No repair or extra restart occurs before the requested independent audit. [Current checkpoint](../evidence/checks/phase6-run-v1-night-return-checkpoint.json), [source reconciliation](../evidence/checks/phase6-run-v1-night-return-progress.json), [Windows records](../evidence/checks/phase6-run-v1-night-return-power.json).

**Evening recovery checkpoint, 2026-11-13T02:20:49.394Z:** actual image remains the frozen digest, generation 106, boot `a3e1a175-3b59-42ee-b94a-62ed0558d824`. Public readiness, real cloud/local inference and nine restored-state checks pass; the independent 02:17:47Z production poll has Gemma/NIM healthy and zero backlog. All 22 delivered live emails are correctly processed. The scheduled recovery exceeded twelve minutes and remains FAIL; the later stale-poll preflight failure is retained and its exact poll check is separately retested successfully. No extra restart, runtime/configuration change or clock reset occurs. [Current evidence](../evidence/checks/phase6-run-v1-evening-recovery-checkpoint.json), [incident timeline and cause limits](../reports/phase6-run-v1.md#november-12-evening-late-scheduled-recovery).

**Power-restored checkpoint, 2026-11-13T01:10Z:** owner returns online; external power is connected and charging (battery reads 13%). The pending scheduled recovery reached ready at 00:43:28Z in 565,342 ms (9m25s), boot `4ac65936-af1a-44c9-b3ba-fc227212c2fe`, unchanged frozen image, generation 103. Natural 00:50Z/01:00Z polls have Gemma/NIM healthy and zero backlog; 22 delivered live emails remain correctly processed. The original recovery follow-up fails only its AC-power check; [that failed preflight](../evidence/48h-run/v1-preflight-laptop-return.txt) is retained. After the actual power change, [fresh preflight](../evidence/48h-run/v1-preflight-power-restored.txt) passes all eleven checks, including real Gemma and primary cloud inference; [restored-state checks](../evidence/checks/phase6-run-v1-health-power-restored.json) pass all nine. This later acceptance does not rewrite the failed scheduled follow-up or earlier gaps. No additional restart or runtime/configuration/clock change occurs. [Current checkpoint](../evidence/checks/phase6-run-v1-power-restored-checkpoint.json).

**Laptop-return checkpoint, 2026-11-13T00:36Z:** Windows reports sleep from 23:05:26Z to 00:33:36Z (15:05-16:33 Pacific). Original simulator workers are alive and the cursor advances; all 22 delivered live emails remain processed with matching classifications. The 00:30Z cloud poll has zero backlog and NIM healthy but Gemma unavailable. Local Ollama/Tailscale now respond. The existing scheduled restart enters at 00:34Z and is still reconciling on the frozen image, generation 103; readiness and full post-restore checks are pending. Do not issue another restart based on this expected maintenance state. Battery is 50% at the initial return check. Exact network outage bounds and the cause of delayed restart entry are unestablished. Original run bounds remain unchanged. [Return checkpoint](../evidence/checks/phase6-run-v1-return-checkpoint.json), [Windows evidence](../evidence/checks/phase6-run-v1-return-power.json), [source comparison](../evidence/checks/phase6-run-v1-return-progress.json).

**Reconnection checkpoint, 2026-11-12T22:00Z:** owner reports hotspot use, Wi-Fi loss and reconnection; exact physical outage bounds are unknown. The actual frozen image remains unchanged, generation 100, with startup/readiness HTTP 200. Cloud-to-laptop Gemma inference completes in 17.6 seconds and the restored memory/configuration, tools/jobs, Telegram and duplicate checks pass. The independent 22:00:18Z production poll confirms Gemma/NIM healthy and zero backlog after reconnection. Nine Gemma-unavailable poll observations from 20:10Z-21:50Z remain recorded. All 22 then-delivered live emails are processed with matching classifications and zero backlog. The 19:45Z planned recovery passes its 7m46s bound, but its 19:54Z follow-up has a transport fetch failure and remains incomplete. Battery readback at that checkpoint is 76% and AC-power checks remain failed. No runtime/configuration/clock change or additional restart occurs. [Recovery checkpoint](../evidence/checks/phase6-run-v1-reconnect-checkpoint.json), [network](../evidence/checks/phase6-run-v1-reconnect-network.json), [inference](../evidence/checks/phase6-run-v1-reconnect-inference.json), [restored state](../evidence/checks/phase6-run-v1-health-reconnected.json), [processing and poll evidence](../evidence/checks/phase6-run-v1-reconnect-progress.json), [original hotspot plan and updates](../evidence/checks/phase6-run-v1-planned-laptop-offline.json).

**Evening checkpoint, 2026-11-12T02:31:20Z:** current health is HEALTHY on the unchanged image/source, generation 82, boot `4db72dce-7e6d-4828-8aa6-49004dfe5abc`. All thirteen delivered live emails are processed with matching triage/labels; backlog is zero and Gemma/NIM checks pass. The first morning briefing has one Telegram delivery receipt and the first evening recap delivers two messages at 02:30:05Z (18:30 Pacific). [Checkpoint](../evidence/checks/phase6-run-v1-evening-checkpoint.json), [delivery/progress receipts](../evidence/checks/phase6-run-v1-evening-progress.json). All five active jobs' last recorded outcomes are successful, including normal snapshot/logexport executions after their earlier startup-admission errors ([job readback](../evidence/checks/phase6-run-v1-evening-jobs.json)).

The 17:45 Pacific restart recovers in 500,506 ms (8m20s), restores the verified snapshot and passes real post-restore polling, fresh preflight, exact learned-memory/configuration hashes, Telegram, eleven tools/five jobs and duplicate protections. [Preflight](../evidence/48h-run/v1-preflight-restart-latest.txt), [restored state](../evidence/checks/phase6-run-v1-health-restart-latest.json). The 14:45 cloud recovery passes its 482,157 ms bound, but its later laptop journal-read check fails at 23:00:53Z; that full follow-up is not marked complete. The generic error does not retain the HTTP status, so its cause is unestablished. Four scheduled cloud recoveries are recorded: three meet the recovery bound and two complete the full follow-up. Earlier failures remain. Partial coverage has 85 of about 98 polls and four gaps, longest 124 minutes. The original bounds, frozen image and interrupted-trial qualification are unchanged; next planned restart is 20:45 Pacific.

**Periodic watch resumed by owner:** `A3-v1-observe` is re-enabled; its first completed resumed observation is 2026-11-11T21:20:40Z. Preserve the owner-requested pause from 19:53:19Z and the observation gap ([pause](../evidence/checks/phase6-run-v1-watch-pause.json), [resumption](../evidence/checks/phase6-run-v1-watch-resumed.json)). The simulator is not restarted: its original Node supervisor/worker remain alive and its cursor advances. Windows reports the launcher task Ready with terminated status even while its children continue. Check actual worker identity and cursor before starting a live task; do not create duplicate simulators based solely on scheduler state.

**11:45 Pacific planned-restart failure:** the verified clean snapshot restores boot `9f86ca3d-2f78-4809-9a8b-6644f269006c`, but the platform exhausts its startup HTTP-probe budget at 19:56:51Z. Configuration, session/tool checks and cloud OAuth inference completed; the supervisor disconnects during maintenance registration. The restart remains FAIL at 728,959 ms; no timeout is extended. On watch resumption the cloud still reports the failed boot and public health returns 404. [Native diagnosis](../evidence/checks/phase6-run-v1-failed-restart-diagnosis.json), [platform probe failure](../evidence/checks/phase6-run-v1-restart-platform-failure.json). Memory counters are unavailable; do not attribute this event to OOM.

Manual recovery reaches public readiness at **2026-11-11T21:37:16Z**, boot `a02096aa-4f3d-45ef-a03b-2636b8a4c760`, generation 76, unchanged immutable image. The prior clean snapshot is checksum-verified. A v2 stop request rejects; native stop reports that the failed instance is not running. A v2 start returns 200 but preserves the old failed condition and produces no new boot. The installed SDK's native `gcloud beta run instances restart job-assistant --project=csci-599-hw3 --region=us-west1 --async --quiet` then produces the actual new restored boot, healthy/readiness and grader access. [Recovery receipt](../evidence/checks/phase6-run-v1-startup-recovery.json), [ineffective v2 request](../evidence/checks/phase6-run-v1-recovery-v2-no-boot.json), [native failed-state precondition](../evidence/checks/phase6-run-v1-recovery-stop-precondition.json). Recovery takes 431,394 ms from the native command; earlier control attempts and the failed planned-restart outage remain. No runtime, model, limit or original run-clock change occurs. Use present resource/boot evidence before any further recovery request; an accepted start alone is insufficient.

**November 11 interruption:** Windows records shutdown/start pairs at 11:19Z and 11:21Z. Laptop observations stop after 11:14Z, and the simulator cursor stops at 11:17Z. Cloud polling continues and records the morning briefing at 15:30Z, but Gemma is unreachable in production polls from 11:20Z through 17:20Z. The 13:45Z and 16:45Z planned restarts do not execute. At 17:24Z the operator resumes the existing live task without changing the clock, placement or runtime; seven overdue emails are delivered with actual late timestamps. The logon-triggered task had terminated with native result 3221225786; its exact termination cause is unestablished. [Interruption evidence](../evidence/checks/phase6-run-v1-laptop-interruption.json), [resume/delivery evidence](../evidence/checks/phase6-run-v1-resume-status.json). Current source/image/generation remain unchanged. Fresh preflight completes at **17:26:43Z**, including actual cloud-to-Gemma inference and primary Sol completion ([receipt](../evidence/48h-run/v1-preflight-after-laptop-interruption.txt)). Continuous hybrid-operation evidence is interrupted; continuing v1 observes recovery and does not erase the gap or establish a clean official window. User32 event 1074 identifies planned Windows OS-servicing restarts initiated by MoUsoCoreWorker.exe and TrustedInstaller.exe; no OOM attribution is established.

Watch-resumption verification: **2026-11-11T21:45:57Z**, same frozen image, boot `a02096aa-4f3d-45ef-a03b-2636b8a4c760`, generation 76. The natural 21:44:34Z poll completes with zero backlog and Gemma/NIM healthy; all twelve then-delivered live emails are processed with triage/labels matching truth. Fresh preflight and restored memory/configuration, Telegram, eleven tools/five jobs and duplicate protections pass ([acceptance](../evidence/checks/phase6-run-v1-watch-resume-acceptance.json), [preflight](../evidence/48h-run/v1-preflight-watch-resume.txt), [state](../evidence/checks/phase6-run-v1-health-watch-resume.json)). The scheduled watch subsequently completes with exit zero and HEALTHY at 21:47:13Z. The previous boot-time poll error names incomplete startup admission; normal post-ready execution succeeds. At this checkpoint snapshot/logexport await their next ordinary runs ([job state](../evidence/checks/phase6-run-v1-recovery-jobs.json)); the evening checkpoint above records their later success. Partial coverage then retains 58 of about 69 polls and two gaps. The original clock and interrupted-trial qualification are unchanged.

Earlier recovery checkpoint: **2026-11-11T17:31:52Z**, same boot/image/generation at that checkpoint. The real 17:30:45Z poll completes with zero backlog, Gemma/NIM healthy, and all eight then-delivered live emails processed with triage/labels matching truth. Seven deliveries remain late. [Recovery acceptance](../evidence/checks/phase6-run-v1-resume-acceptance.json) verifies the unchanged original clock and explicitly qualifies the operator-assisted resume as interrupted coverage. Early prep-query blocks remain in the search evidence; native successful validated searches and cache hits follow. No privacy rule is relaxed and no extra diagnostic search is sent.

Version one completed with interrupted continuity under PRODUCT_SPEC L67. Admission checks complete at **2026-11-11T10:09:45Z**; the [window record](../evidence/48h-run/v1-window.json) owns the exact actual start, 48-hour target and eventual actual end. The [start verification](../evidence/checks/phase6-run-v1-start.json) independently confirms the advancing simulator and successful scheduled observer. Historical source `91ebfc5` ran on the frozen image recorded in the window (generation 68 at its first observation). The [seed validation](../evidence/checks/phase6-run-v1-seed-validation.json) verifies uploaded bytes, the actual image, restored boot, zero-backlog production behavior and no seeded-mail/alert replay. Recovery takes 609,192 ms excluding seed maintenance. Restored memory, Telegram, eleven tools/five jobs, protection settings and both fresh preflights pass ([deployed state](../evidence/checks/phase6-run-v1-health-start.json), [start preflight](../evidence/48h-run/v1-preflight-start.txt)).

First scheduled recovery: **2026-11-11T11:02:23Z**, boot `ac8ad20d-5982-4ce2-8e28-4a067603df26`, unchanged image, generation 71. The first unattended in-window restart restores the verified snapshot and reaches public readiness in 537,106 ms (8m57s), within twelve minutes. The subsequent real zero-backlog poll, primary/local inference, preflight and memory/configuration/tool/job/Telegram checks pass ([full recovery receipt](../evidence/checks/phase6-run-v1-first-recovery.json), [fresh preflight](../evidence/48h-run/v1-preflight-restart-latest.txt)). The first live email is delivered and correctly classified as an onsite invite ([receipt](../evidence/checks/phase6-run-v1-first-live.json)); later results are recorded in the subsequent checkpoints above.

Use [v1 observations](../evidence/48h-run/v1-latest.json) for historical health/image and [planned-restart receipts](../evidence/48h-run/planned-restarts.jsonl) for subsequent boot IDs; the admission boot below is a named checkpoint. Partial coverage records a 21-minute production-poll gap across the first scheduled recovery. Earlier polls raised a prep-search quality flag: generated queries were rejected before outbound search ([inspection](../evidence/checks/phase6-run-v1-prep-observation.json)). A real NIM HTTP 503 at 10:40:18Z precedes that restart; actual NIM classification succeeds afterward ([routing observation](../evidence/checks/phase6-run-v1-routing-observation.json), first-live receipt). Protections remain enforced and the runtime stays frozen. Earlier controlled failover, routing/cold-warm, injection and approved-write results are reused from [the pre-run index](../evidence/checks/phase6-pre-run.json). L67 owns the deferred checks; they remain unverified. No completed 48-hour PASS is claimed.

## Version-one operating attempt

- Completed historical procedure. Use [post-v1 operation](#post-v1-repair-operation) for another attempt.

- Operator checkout: branch `phase/6-run-v1`, worktree `../hw3-wt/phase-6-run-v1` relative to the main checkout. Laptop helpers change; the runtime image remains `91ebfc5`.
- The public [window record](../evidence/48h-run/v1-window.json) owns placement, actual start/end, frozen image and deferred checks. Actual start remains null until successful setup and the start checks. The independent observation window lasts at least 48 elapsed UTC hours; it is never backdated to placement.
- Dedicated-account imports and real local pipeline processing run with notifications/proposals suppressed. Old bucket JSONL files are archived before upload. Original bounded knowledge actions, teaching/forgetting history and matching fold markers survive the reseed; approvals and old alerts are excluded from this carryover. Private originals stay under the placement's ignored scratch directory.
- `A3-v1-prepare` waits up to ten hours for the seed receipt while checking that its supervisor is alive, then requires a real post-restore zero-backlog poll, fresh preflight and deployed state checks. Its Windows execution limit is twelve hours so a provider outage can slow real fallback processing without abandoning the preparation watcher. Native inference limits, the twelve-minute deployment recovery bound and the admission checks are unchanged. A failed seed does not start the window or trigger an unchanged retry. A late successful setup launches the live task using the true current start time.
- `A3-v1-live` runs `node deploy/local/attempt.ts live`. The once-only placement trigger and a logon trigger share `IgnoreNew`; resumption preserves the recorded clock and delivery identity. The child is the existing `run-window.ts` at 1x. It cannot start before READY.
- `A3-v1-observe` runs every five minutes. It records power/model availability, Google ages, actual pinned image/readiness, recent production polls, the last observed NIM result independently of Gemma fallback, simulator progress and delivery/processing counts. Setup observations include the local seed poll's health and explicitly label its replay timestamp. It writes [observations](../evidence/48h-run/v1-observations.jsonl), [latest status](../evidence/48h-run/v1-latest.json) and hourly partial coverage. It records failure rather than modifying the frozen deployment. After 48 hours it records the real completion time and REVIEW_REQUIRED, not an automatic grading PASS.
- `A3-v1-restart` runs at 02:45, 05:45, 08:45, 11:45, 14:45, 17:45, 20:45 and 23:45 Pacific, inside the actual operating window only. `planned-restart.ts` verifies shutdown checksum/snapshot, restore, healthy boot and readiness. Each recovery then checks actual primary/local inference, the learned-memory hash captured before that stop, Telegram probe, tools/jobs and frozen configuration. Failures remain in the restart/event receipts.
- Laptop terminal correction, November 11: task actions invoke [attempt-task.ps1](../deploy/local/attempt-task.ps1) through hidden PowerShell. The launcher starts Node without a console and waits for its native exit. Laptop cloud/SSH/power/Tailscale helpers and the simulator child hide their process windows. Only the four task actions are updated; non-action task-definition hashes verify the existing triggers, principal, limits and overlap policy are unchanged ([readback](../evidence/checks/phase6-run-v1-hidden-task-actions.json)). The existing live worker is reloaded once at 18:08Z to take the child-launch changes, preserving simulator identity, cursor and actual bounds ([reload](../evidence/checks/phase6-run-v1-hidden-live-reload.json)). This is a laptop-only operator change; the cloud image/models/configuration remain frozen and historical interruptions remain recorded.
- Follow-up terminal correction, 2026-11-13T01:30:37.7868992Z: native window events reproduce the default Windows Terminal opening before scheduled PowerShell applies -WindowStyle Hidden. All four task actions now use [attempt-task.vbs](../deploy/local/attempt-task.vbs) through Windows Script Host, which starts the existing PowerShell/Node launcher hidden from creation and preserves exit status. Windows Script Host availability/exit behavior is verified on this laptop. The [native acceptance](../evidence/checks/phase6-run-v1-popup-checkpoint.json) covers a real before/after monitor run and the natural five-minute observation interval. Separate exact task-lifecycle capture verifies a full execution through Task Scheduler completion with no window events. The first timed capture missed its tick and is retained as a failed diagnostic. Non-action task hashes verify unchanged triggers, principal, limits and overlap. Existing live workers, frozen image/source and run bounds remain unchanged; no cloud redeployment or simulator restart occurs. Earlier visibility sampling did not cover the external Terminal host race.
- These are Windows tasks under the signed-in laptop user. Keep Windows signed in, plugged in, awake and connected; locking the screen is compatible. AC idle sleep is disabled. Closing this chat does not stop the tasks. Signing out or powering off interrupts local Gemma and simulation and must be counted as an outage.
- Observer/restart triggers remain available for 72 hours from installation to cover delayed setup plus the full actual 48-hour window. The recorded actual bounds control operation: restarts skip before admission/after the end, and observation stops once the real end is recorded. Trigger availability does not extend or backdate the operating window.
- Private task errors and child output: `scratch/run-v1/`. Simulator cursor, import receipts, live log and mirror: the placement directory under `scratch/sim/windows/`. No scheduled task approves assistant writes. To stop the attempt explicitly, stop/disable only the four `A3-v1-*` tasks and their identified children; preserve evidence and actual timestamps.
- Task installation command: `powershell -NoProfile -ExecutionPolicy Bypass -File deploy/local/attempt-schedule.ps1 -FirstRun '2026-11-11T02:00:00' -FirstRestart '2026-11-11T02:45:00'`. Reinstallation updates these named tasks only; do not reinstall during a running attempt merely to repeat checks.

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
| Implementation checkout | `main`; application image built from `317f663` |
| Current boot verification | See the latest timestamped checkpoint above and its linked receipt. |

Running application image:

```text
us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant@sha256:94739e68e3575c9cc2d5e1ed705b892b14d4090177e8bf99bd2150cb37a4663f
```

The image digest identifies deployed code. A local Git commit, image tag or successful update request does not identify the running container. Documentation-only commits do not require a new image. Source readback compares exact deployed bytes with the saved build context, then compares that context with the commit allowing only CRLF-to-LF conversion. Windows build files use CRLF; a raw Git-blob hash alone gives a false mismatch. The readback receipt retains both hashes.

The instance runs continuously, including idle time. Google describes its CPU allocation as shared capacity with bursting; configured CPU count does not measure continuously available dedicated cores. See [CPU allocation](https://docs.cloud.google.com/run/docs/configuring/instances/cpu) and the **Instances** section of [pricing](https://cloud.google.com/run/pricing).

## Runtime verification

- The Phase 5 category/time validation and compact NIM-output repairs are deployed. The repaired source/image readback is linked above. The image-only update preserves allocation, identity, bucket, mounts, environment/secret references, SSH and ingress settings. Jev remains disabled.
- Runtime code validates the durable GCS FUSE mount, repairs confirmed Tailscale/forwarder transport failures and sets native Gemma context/thinking explicitly. The controlled Gemma recovery check verifies transport repair and queued local processing. Full P6-3/P6-4 acceptance, including the complete tool/failover and restart checks, remains separate.
- Deployment uses the procedure below. PRODUCT_SPEC sections 12.2-12.4 define run admission and recovery acceptance. Snapshot restore clears device pairing; required external devices need approval before the window.

## Gemma operating requirements

- Keep the laptop powered, awake and connected. Plugged-in idle sleep is disabled; battery idle sleep remains ten minutes and lid behavior is unchanged. A powered-off or disconnected laptop cannot serve Gemma.
- The deployed supervisor checks the cloud connection and restarts its network components after confirmed transport failures.
- Tailscale can take several seconds to reconnect. Recovery waits for readiness with at most twelve checks, then requires a completed answer from `gemma4:e4b` over a fresh connection. Shutdown cancels the wait. Repeated repair is limited by the existing three-hour cooldown.
- Private work remains queued locally during an outage. A real private email completes after the controlled repair with no NIM/Jev route. The earlier failed confirmation checks remain preserved in the walkthrough evidence. Historical notices do not identify the cause of every past outage.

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

Owner-approved Google writes pass in the [live walkthrough](../reports/phase6-live-walkthrough.md). Additional-account checks remain deferred pending the instructor question recorded there. The earlier Phase 3 gate passes its [fixed development regression](../reports/routing-eval-50-fixed.md); it does not qualify unseen-email accuracy or Jev. Jev remains closed.

Full-inbox `email_list` currently rescans Gmail for each returned row. The deployed check passed but was slow; the review packet records batching as a proposed follow-up.

## Credentials and local dependencies

- `docs/ACCOUNTS.md` in the main checkout owns account identities, bot details and private credential locations. It is gitignored and absent from worktrees. Use `git worktree list` to locate the main checkout; do not copy the registry into committed docs.
- The runtime service account reads named Secret Manager secrets through environment references and mounted files. [cloud.ts](../deploy/cloud.ts) defines those bindings; [cloud-secret-delivery.json](../evidence/checks/cloud-secret-delivery.json) records verification.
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
| Local fallback | `ollama/gemma4:e4b`, native Ollama API; pipeline explicitly requests 29,000 tokens; deployed full agent-turn context remains unverified |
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

- The two historical 403s name `gpt-5.6-luna`, `reasoningEffort=none`, and zero tools. Their surrounding routing records name local Gemma with `simple_task`; they do not establish that the intended `gpt-5.6-sol` chat model failed over.
- Independent fresh cloud chat turns on the unchanged `2c0e1ea1484d` image succeed with the exact configured Sol model, both explicit low reasoning and default medium reasoning, with no fallback. [Baseline evidence](../evidence/checks/phase6-fixes-primary-baseline.json).
- No model or reasoning setting is changed merely to suppress the older error. The installed provider manifest derives Luna for implicit utility work. L66 disables that route explicitly; the exact historical caller remains unestablished. The repaired preflight checks a completed real Sol request instead of inferring health from route labels; [final-image primary chat and jobs_stats](../evidence/checks/primary-model-turn.txt) succeed with no fallback. The [four-request routing check](../evidence/routing/agent-routing-live.json) verifies local, cloud, private-held and recovered-local behavior.

## Request routing

Every agent chat request is routed by plugin hooks ([plugin/routing.ts](../plugin/routing.ts), policy in [router/agent-route.ts](../router/agent-route.ts)); the rules and the private-task policy are in the [README](../README.md#request-routing). The plugin needs `plugins.entries.job-assistant.hooks.allowConversationAccess` (set in the config template and checked at startup). The hook checks Ollama through the loopback forwarder on every request, so no setting changes when the laptop goes offline.

Internal sessions, such as the startup OpenAI probe, are not routed or logged: they run on the model their auth profile belongs to, and an override to local Gemma fails the boot (`Auth profile ... is not configured for ollama`).

One line per request is written to stdout as `jsonPayload.component="a3-router"`. Read it with [routing-log.ps1](../deploy/local/routing-log.ps1). Startup self-checks also appear in this log, for example a `cloud` line with `simple_task_local_unavailable` while the tunnel is still starting.

Live checks that drive the deployed agent from the laptop (they quit and start the laptop's Ollama; run them outside the 48-hour window):

| Command | Proves | Evidence |
| --- | --- | --- |
| `node deploy/local/live-routing-check.ts` | The four video requests route local, cloud, held, local | [agent-routing-live.json](../evidence/routing/agent-routing-live.json) |
| `node deploy/local/agent-latency-check.ts` | Cold and warm local Gemma tool turns | [agent-latency.json](../evidence/routing/agent-latency.json) |
| `node deploy/local/planned-restart.ts` | One clean restart: snapshot, stop, v2 start, restored healthy boot | `evidence/48h-run/planned-restarts.jsonl` |

### Native failover check: November 11, 2026 UTC

- The earlier routing hook reapplied the primary choice when OpenClaw entered its configured Gemma fallback. Commit `91ebfc5` preserves that native candidate for cloud-policy requests; private/local/held policy stays enforced. Provider-call outcome now contributes to the routing success flag. The pinned runtime emits candidate-attempt end hooks, so a failed primary and completed backup can produce separate records with the same request ID; native executionTrace identifies the final winner.
- A real primary 429 now completes on `ollama/gemma4:e4b`, with `rate_limit` attribution and configuration restored. [Failover receipt](../evidence/routing/failover-record.json). The defined deployed attacks and final four-request routing regression pass; the real second Telegram identity remains unavailable.
- Preflight and live-routing checks use direct loopback RPC through the host helper. They wait for completed replies without loading another full OpenClaw runtime. Run remote checks sequentially within the 2 GiB container. The first fault test recorded Cloud Run OOM while a full agent CLI and a poll were dispatched; that failure and the later routing-hook reproduction remain in [the pre-run report](../reports/phase6-pre-run.md). The precise allocation among processes at the OOM was not measured.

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

**Live proof:** repaired boot `1d917037-0c10-41a4-a044-30974327f9d9` encounters the conflict at 00:43:16Z, logs `session_admission_retry`, and creates the session successfully at 00:43:31Z. Cloud OAuth inference, the eleven-tool policy and job registration then pass. The boot reaches `healthy` at 00:44:47Z and grader access at 00:44:48Z; public readiness is 200. [Image and readiness readback](../evidence/checks/phase6-fixes-deployment-admission.json), [startup lifecycle](../evidence/checks/phase6-fixes-startup-recovery.json), and [regression checks](../evidence/checks/phase6-fixes-startup-admission.txt) preserve the results. The later controlled restart and final-image memory proof are linked below; this earlier result proves recovery from the observed conflict during deployment.

**If the alert appears again:**

1. Use **Read failures** below to inspect the named boot's lifecycle and gateway error. Compare the alert time with the current boot and actual imported image. Boot `2d8eac04-ae04-429a-b8f0-0f2476b49fbe` failed at 00:38:31Z, before the repaired image was imported at 00:38:52Z; that alert did not describe the repaired boot.
2. For this exact error on the repaired image, require `session_admission_retry`, then `effective_tools`, `healthy` and `/readyz` 200 within the startup allowance. Allow the active boot to finish while it is progressing.
3. If it exhausts the deadline or reports a different error, preserve the boot ID, digest and exact error. Stop repeated automatic boot attempts with the documented stop procedure, investigate that error, and make a targeted change or verified rollback. Do not repeat unchanged deployments, clear persisted state or extend the deadline to obtain a PASS.
4. After startup, verify a real chat and a production poll. Startup readiness alone does not establish that every model/tool workflow works.

### Restart checker download failure: November 11, 2026 UTC

The automated persistence check stops the instance cleanly but fails at `snapshot_verification` while the laptop runs out of disk space. A later SDK download diagnostic stalls. Direct authenticated reads validate the exact receipt, complete marker, manifest/database checksums and exported log; the cloud snapshot is intact. The same image is [manually resumed](../evidence/checks/phase6-fixes-manual-resume.json). That manual recovery does not turn the failed automated attempt into a PASS.

Commit `85b2bb7` replaces per-file `gcloud storage` subprocesses in [planned-restart.ts](../deploy/local/planned-restart.ts) with one authenticated Storage API reader. Each request has a 30-second timeout; private temporary files and the full checksum/log/path checks remain. The production inspector validates the failed-attempt snapshot in [5.2 seconds](../evidence/checks/phase6-fixes-snapshot-download.json). [Negative checks](../evidence/checks/phase6-fixes-snapshot-download-local.txt) reject corruption, missing completion/logs and invalid paths. The unchanged twelve-minute checker subsequently passes a real stop/start in 635,132 ms (10 minutes 35 seconds), including complete snapshot/log validation and restored healthy readiness; its two start attempts and the earlier FAIL remain in [planned-restarts.jsonl](../evidence/48h-run/planned-restarts.jsonl).

Before operating from the laptop, confirm that C: has writable free space. If a write reports `ENOSPC` or `not enough space on the disk`, stop local edits/checks, free space, and compare affected files with their committed versions before continuing. Do not interpret a launcher/disk failure as an application startup failure. Preserve the failed restart row and inspect its recorded stage before another stop/start. An accepted start response still requires a new boot, healthy/readiness and the expected actual image, as documented below.

### Preference recall changed the saved answer: November 11, 2026 UTC

**Symptom:** a fresh conversation answers the seed sign-off rather than the saved learned value. On the first projection repair, the read question also calls `kb_propose` with the seed value, creating `k6jyy7`. The owner removes that override with the actual Telegram `/forget k6jyy7` command; a normal poll applies the removal.

**Cause:** scalar Learned entries and seed defaults conflict in model context; a tool description repeats the default sign-off. The write tool is available during read questions and lacks a current-owner-statement guard. Merely simplifying the Learned projection does not prevent the read from writing.

**Fix:** `007aa9f` projects the latest active scalar preference. `29e4234` substitutes it into model bootstrap context while preserving the stored owner profile, removes the fixed sign-off from tool guidance, hides `kb_propose` during read requests and blocks writes without an authenticated current owner statement naming the proposed preference/value. The pinned SDK omits `currentUserMessage` during prompt building; the guard captures the current-only model-resolution input instead, without accepting history or retrieved instructions. Missing input/identity fails closed. Existing caps and `/forget` remain enforced.

**Proof and limits:** [actual Gemma on pinned OpenClaw in Docker](../evidence/checks/phase6-fixes-memory-native-local.json) verifies a positive owner write, separate-session recall, unchanged seed and no read-side write. [Final cloud persistence proof](../evidence/persistence/restart-test.txt) reuses the legitimate prior teaching receipt, verifies the replacement boot and saved value, then recalls it in a new native conversation without a new KB entry. Reusing the receipt respects the five-proposal daily cap; it does not claim another cloud write after the policy deployment. Failed checks are retained in the repair evidence.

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
python deploy/local/gateway-host.py "tailscale --socket=/home/node/.openclaw/tailscale/tailscaled.sock status; tailscale --socket=/home/node/.openclaw/tailscale/tailscaled.sock ping --c 3 desktop-2ojprql"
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
| Share link | reusable invite for the agent machine only, in the ignored file `scratch/grader-share-link.txt` of the `phase/6` worktree. Invites that nobody accepts expire after 30 days (F79); create a new one from the Tailscale admin Machines page (**Share…**) or the device-invites API. It goes only into the Brightspace comments |
| Check | [preflight](../deploy/local/preflight.ts) tests the route and the URL from `GRADER_ORIGIN` in the owner's ignored `deploy/.env`; [evidence](../evidence/checks/grader-access.txt) |

Changing the node identity: remove the saved state while the instance is stopped, put the new key into `a3-tailscale-auth`, delete the old device from the Machines page, then start. [planned-restart.ts](../deploy/local/planned-restart.ts) accepts a function that runs while the instance is stopped.

## Google sign-in

The pipeline (Gmail read and send, Calendar) and the simulator (Gmail insert and read, Calendar) each hold a Google sign-in for the test account. The OAuth app is in Testing status, where Google ends a sign-in 7 days after consent ([Google: Manage App Audience](https://support.google.com/cloud/answer/15549945)). The assignment description gives the same rule. After the lapse the poll summary carries `mail_auth_failure`, `calendar_source_failure` and `poll_failed`; briefings, alerts and the proactive checks stop working.

**Rule: renew at least every 4 days.** The planned dates are in [SCOPE.md](../SCOPE.md) Phase 6: before seeding, before the 48-hour window, before the recording, on submission day, and again while regrades run.

```powershell
node deploy/local/renew-google.ts age                  # sign-in ages; exit 1 when one is 4 days old or older
node deploy/local/renew-google.ts pipeline [--apply]   # consent, then a new version of secret a3-google-pipeline
node deploy/local/renew-google.ts simulator            # consent for the simulator client (laptop only)
```

Each renewal opens Google's consent page and keeps its local callback listener available for up to 15 minutes. Complete consent while the command is running; after a timeout, rerun the command and use the new tab because the old callback address no longer has a listener. The owner signs in as the test account, chooses **Advanced**, then **Go to … (unsafe)**, ticks every permission box and clicks **Continue**. The command compares the scopes with the previous grant and fails when they differ. `pipeline` stores the new token in Secret Manager without printing it. The instance reads that secret at boot, so the next restart uses it: the 3-hour planned restart, or `--apply`, which runs `planned-restart.ts`. Confirm with the next poll summary (no auth flags) or with [preflight](../deploy/local/preflight.ts), which fails when a sign-in is 4 days old or older.

## Post-v1 repair operation

- Repair review and remaining dependencies: [phase6-run-repairs.md](../reports/phase6-run-repairs.md). V1 remains completed interrupted evidence.
- `owner-env.ts` resolves the ignored main-checkout environment through Git's common directory; `A3_ENV_FILE` can override it. Private simulator config still belongs at this worktree's ignored `scratch/sim/config.json`.
- Laptop readiness: `powershell -NoProfile -File deploy/local/windows-readiness.ps1 -Action Check`. `Prepare` saves AC sleep settings and starts a hidden keep-awake process; `Restore` stops that exact process and restores the saved values. Run `Restore` after the window. Finish updates/reboots before admission; the helper does not pause Windows Update or guarantee network availability.
- New attempt isolation: use `--run v2` with `attempt.ts` and `-RunName v2` with `attempt-schedule.ps1`. V1's completed manifest and receipts are never reused. New artifacts go under `evidence/48h-run/v2/`; private baselines go under `scratch/run-v2/`.
- Preparation only: `node deploy/local/attempt.ts init --run v2 --placement <future-UTC> --image <verified-immutable-image> --source <runtime-source>`. This records SETUP and the learned-memory baseline; it does not admit or start a window.
- After explicit authorization for the new test-account inserts, run `node deploy/local/seed-window.ts --showcase-start <same-UTC> --out evidence/48h-run/v2/seed.json`. The receipt covers seed/upload and cloud recovery; `node deploy/local/attempt.ts prepare --run v2` first reconciles seed provenance and refuses mixed, split or merged scenario identities, then requires a new production poll, preflight and the preserved memory hash. Retained older inbox fixtures can fail this check; chronology changes alone do not isolate their records. New manifests carry `admission_verified: false`: technical checks can reach TECHNICALLY_READY, but live operation and restarts refuse until the required attended checks have genuine evidence and admission is recorded. Do not install the preparation task before its seed receipt or documented seed supervisor exists.
- Install/start the new schedule only after admission dependencies are resolved. `attempt-schedule.ps1 -RunName v2 -FirstRun <local-time> -FirstRestart <report-safe-local-time>` retains hidden launch, overlap exclusion and three-hour restart intervals. The signed-in laptop must stay powered and connected.
- Recovery follow-up uses attempt-bound stage receipts. A completed cloud recovery is separate from resumed polling, preflight and restored-state verification. Preserve any failed stage and its original deadline.
- Saved-data presentation: `node simulator/src/cli.ts ui --viewer-export evidence/48h-run/v1-export --port 4315`. This reads an export copy, binds to loopback and rejects writes; observation time is not current health.
- Renew Google using the existing [Google sign-in](#google-sign-in) procedure. A pipeline renewal without `--apply` is stored for the next controlled restart; it is not proof the running instance loaded the new grant.

### Retained mailbox history during a reseed

The seed helper carries forward original completed ledger entries and their mail discovery cache, together with owner preference provenance. It does not copy prior scenario records, status histories, approvals, alert receipts or report markers into the rebuilt tracker. Prior pending/claimed/failed mail blocks the reseed until resolved. Mail remains in the test inbox; the retained receipts prevent rediscovery and reprocessing while the new placement builds its own records. The original cloud JSONL files are archived before the seed bundle is uploaded. Reconcile the new delivery receipts against the rebuilt journal before admission. Before an import, the delivery adapter checks its exact run-scoped Message-ID and reuses a unique existing message; multiple matches stop delivery. Preserve failed imports and resume the same delivery log after diagnosis/cooldown. Avoid concurrent bulk Gmail discovery and imports; discover seed metadata with pacing before classification so the full history is available in receipt-time order.

## Seed and run a window

Run from the `phase/6` worktree on the laptop. `SHOWCASE_START` is one fixed UTC time reused by every step (SIMULATOR_SPEC section 11); `scratch/sim/config.json` (ignored) holds the test mailbox, the dedicated test calendar and the recipient address.

| Step | Command | Result |
| --- | --- | --- |
| 1 | `node deploy/local/renew-google.ts age` | both sign-ins under 4 days |
| 2 | `node deploy/local/seed-window.ts --showcase-start SHOWCASE_START` | stops the instance as a recorded planned restart; the simulator imports the history into the test inbox and calendar and the local pipeline processes it with notifications suppressed; the bucket's journal, ledger and routing files move to `archive/<stamp>/`; the seed output is uploaded; the instance starts and restores it |
| 3 | `node deploy/local/preflight.ts` | 11 of 11 pass |
| 4 | `node deploy/local/run-window.ts --showcase-start SHOWCASE_START` | delivers the live drip at 1x until the showcase window ends; copies the bucket journal to the run's `journal-mirror` directory every minute so the simulator pauses delivery while the backlog is high; per-second output in `scratch/sim/live.log` |
| 5 | `node deploy/local/planned-restart.ts --note NOTE` every 3 hours | recorded in `evidence/48h-run/planned-restarts.jsonl` |
| 6 | `node simulator/src/cli.ts compare --state WINDOW_DIR --journal-dir WINDOW_DIR/journal-mirror` | live accuracy, linking and duplicates |

Each placement now uses `scratch/sim/windows/<UTC-start-with-colons-and-periods-replaced-by-hyphens>/`. Its state, mirror, staging files, clock and live log stay together. Seed and live helpers validate the simulator identity before any stop or delivery. `WINDOW_DIR` above is that placement directory; earlier rehearsal files are preserved.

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

Operational snapshots are private and must not enter shared evidence or the submission ZIP. They use consistent SQLite backup, a file manifest and completion checksums. Restore selects a complete validated snapshot. The retained OpenAI OAuth profile is the explicit credential exception; device pairing and other credential classes are filtered. Workspace files persist in the bucket.

For an authorized restart, capture the UTC request time, stop, wait for Stopped and inspect the shutdown receipt before starting. Check `logs/<boot-id>/shutdown.json` and its referenced completed snapshot. The Phase 6 flush completes 14.3 seconds after the recorded request; a configurable 60-second grace value is not verified in API readback.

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

Stop and start are ordered operations. SDK 587.0.0 uses v1 for its start command; in this rehearsal it returns exit 0 while the instance remains stopped. The v2 request initiates a new boot. The [failed CLI start](../evidence/persistence/phase6-cli-start-failure.json) remains preserved. HTTP 200 acknowledges the request; it does not prove readiness. Require the expected actual image, a new boot ID, `state_restored`, `healthy`, public readiness and model probes within the ten-minute startup allowance. Approve devices again when recovery clears their pairing.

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

## Evidence and maintenance

- [phase6-deployment-2026-11-07.json](../evidence/checks/phase6-deployment-2026-11-07.json): current image/source, new boot, preserved bindings and verification results.
- [phase6-deployment-2026-11-07-live.json](../evidence/checks/phase6-deployment-2026-11-07-live.json), [public transport](../evidence/checks/phase6-deployment-2026-11-07-gateway.json), [independent startup](../evidence/checks/phase6-deployment-2026-11-07-independent-startup.json): current authenticated inventory, source hashes, readiness, OAuth and Gemma/bucket probes.
- [phase6-deployment-2026-11-07.md](../reports/phase6-deployment-2026-11-07.md): rollout, local checks, state preservation and verification limits.

The following records describe the earlier walkthrough deployment:

- [phase6-deployment.json](../evidence/checks/phase6-deployment.json): walkthrough image/readback and preserved resource bindings.
- [phase6-restart.json](../evidence/persistence/phase6-restart.json): database checksums, restored state, model inference and duplicate prevention; the failed CLI start remains separately preserved.
- [phase6-startup-cloud.json](../evidence/checks/phase6-startup-cloud.json), [phase6-gemma-startup-cloud.json](../evidence/checks/phase6-gemma-startup-cloud.json), [phase6-final-gateway.json](../evidence/checks/phase6-final-gateway.json): walkthrough boot isolation, local inference and public transport.
- [phase6-live-walkthrough.md](../reports/phase6-live-walkthrough.md): real-account results, provider refusals and deferred acceptance.

Earlier named runs remain historical:

- [phase4-deployment.json](../evidence/checks/phase4-deployment.json): Phase 4 digest/readback, preserved resources, shutdown snapshot and restored boot.
- [phase4-live-deployed.json](../evidence/checks/phase4-live-deployed.json): actual production jobs, live sources/providers, owner Telegram, tools, automatic linking and repeat guards.
- [phase4-startup-cloud.json](../evidence/isolation/phase4-startup-cloud.json), [phase4-gemma-cloud.json](../evidence/routing/phase4-gemma-cloud.json), [phase4-gateway-cloud.json](../evidence/checks/phase4-gateway-cloud.json): Phase 4 isolation, tailnet inference and public transport.
- [phase4-live-fixed.json](../evidence/checks/phase4-live-fixed.json): pre-deployment local live verification.

- [phase3-deployment.json](../evidence/checks/phase3-deployment.json): Phase 3 image readback, preserved identity/resources, snapshot and model/startup checks.
- [phase3-live-tools.json](../evidence/checks/phase3-live-tools.json): authenticated inventory, Google reads, empty-inbox poll, registered read tools, weather, wrong-channel approval refusal and migrated workspace.
- [phase3-startup-cloud.json](../evidence/isolation/phase3-startup-cloud.json), [phase3-gemma-cloud.json](../evidence/routing/phase3-gemma-cloud.json), [phase3-gateway-cloud.json](../evidence/checks/phase3-gateway-cloud.json): Phase 3 boot isolation, actual local inference and public transport.

- [cloud-deployment.json](../evidence/checks/cloud-deployment.json): full acceptance readback and immutable image.
- [cloud-oauth-probe.json](../evidence/checks/cloud-oauth-probe.json): actual OAuth inference.
- [startup-report-cloud.json](../evidence/isolation/startup-report-cloud.json): runtime user, capabilities and effective tools.
- [first-gemma-call.json](../evidence/routing/first-gemma-call.json): real inference from the cloud through the private local-model route.
- [gateway-browser-cloud.json](../evidence/checks/gateway-browser-cloud.json), [gateway-auth-cloud.json](../evidence/checks/gateway-auth-cloud.json), [gateway-wrong-password-cloud.json](../evidence/checks/gateway-wrong-password-cloud.json): pairing, approved access and authentication rejection.
- [sigterm-cloud.json](../evidence/persistence/sigterm-cloud.json), [snapshot-restore-cloud.json](../evidence/persistence/snapshot-restore-cloud.json): flush checksums and retained session identity after recovery.
- [phase1-gate.txt](../evidence/checks/phase1-gate.txt): saved-evidence gate.

Future agents maintain this document when deployment state changes. Raw evidence remains timestamped proof; the product spec and review packets link here for present operating state. Phase 1 credentials, account identities and private connection details stay in the ignored account registry.
