# Phase 6 fixes and test plan

- Prepared for Rylan Wade on 2026-11-10, from inspection of commit `30ba014`.
- Status: repairs are committed and deployed. Bounded live verification passes with the limits below; [the repair index](../evidence/checks/phase6-fixes.json) records results and limits. The official 48-hour run is excluded from this task.
- These repairs belong to Phase 6. Phase 5 stays complete; no Phase 5.5 is added.
- Phase 6 finishes after the repairs and required checks, the 48-hour run, the video and the submission package. The phase items and schedule remain in [SCOPE.md](../SCOPE.md#phase-6-run-and-package).
- Product requirements remain in [PRODUCT_SPEC.md](../docs/PRODUCT_SPEC.md); operating commands remain in [DEPLOYMENT.md](../docs/DEPLOYMENT.md). This document owns the repair checklist and its tests.

## What worked and what needs repair

| Area | What the inspection established | What is still wrong or unproven |
| --- | --- | --- |
| Email processing | All 12 live rehearsal emails were processed once; none were missing | Newly visible older messages can be missed by the new search cutoff |
| Chat | The handoff associated two recorded 403s with chat | Attribution required verification; the resolved diagnosis is in [DEPLOYMENT.md](../docs/DEPLOYMENT.md#primary-model-verification-and-earlier-403-attribution) |
| Starting another run | The previous placement can be reopened | The helper reuses the previous directory and rejects a new placement after stopping the instance |
| Restarts | New boots restored state and became healthy | The helper can report PASS without validating the saved files or meeting the reported recovery limit |
| Memory | The preference reached the saved USER.md file | The test did not establish recall in a separate conversation |
| Reports | The rehearsal contains a morning-briefing send marker | The evening recap was not reached |

- These results are historical. Run admission requires fresh checks after the repairs. A passing local test is not a deployed result.

## 1. Make a new run start correctly

- Existing items: P6-1, P6-3, P6-7; PRODUCT_SPEC 12.2, L63; SIMULATOR_SPEC 11-12.
- Problem: `seed-window.ts` and `run-window.ts` always use `scratch/sim/window-run`. The simulator binds a directory to one placement. A different placement is rejected; the seed helper has already stopped the cloud assistant by then.
- Repair: choose a separate directory for each placement, use it consistently for seeding, live delivery, upload and comparison, and check the plan/configuration/directory before stopping the instance. Preserve the earlier run and inbox.
- Planned code paths: `deploy/local/seed-window.ts`, `deploy/local/run-window.ts`; relevant checks under `tests/sim-advance/` or `tests/cloud/`. Change simulator code only if those existing interfaces require it.
- Local tests: two placements get separate state; resuming one placement keeps its delivery receipts; a mismatched directory or missing input fails before any stop request; a failed seed or upload cannot be reported as successful. Use fake cloud and delivery adapters for these failure cases.
- Live test: seed one new authorized placement, upload its journal/ledger/routing files together, start the instance, and inspect the first successful polls for repeated seeded work. Then deliver one new live item and confirm it is processed once.
- Pass: a new placement completes, same-placement resumption does not duplicate imports, and no new drafts/proposals/alerts are created for historical seed mail.

## 2. Make the intended cloud model answer chat

- Existing item: P6-15; PRODUCT_SPEC 5.8-5.9, L58.
- Initial problem: the two recorded 403s name `gpt-5.6-luna`, while the declared chat model is `gpt-5.6-sol`. Their origin was unverified. Independent inspection corrected the handoff's attribution; [DEPLOYMENT.md](../docs/DEPLOYMENT.md#primary-model-verification-and-earlier-403-attribution) owns the diagnosis and deployed fix.
- Repair: inspect the effective model selection and reasoning setting, reproduce the rejection, and correct its cause. Do not choose a replacement model or reasoning setting merely because it was suggested in the handoff. Include the already committed `jobs_stats` change in the resulting deployment.
- Planned code paths: `deploy/openclaw.template.json`, `deploy/config.ts`, `plugin/routing.ts`, `router/agent-route.ts`, and their existing configuration/routing tests, only as the diagnosis requires.
- Local tests: the effective model configuration and overrides agree; simple and private requests still choose local Gemma; a private request with Gemma unavailable is held without a cloud request.
- Live tests: send a reasoning request that should use the cloud; inspect the actual model response and corresponding request logs. Exercise jobs, statistics and briefing requests through the real chat interface; check that statistics are compact and lists remain bounded.
- Pass: the reasoning request completes on the intended cloud model with no fallback. The routing record agrees with the actual successful provider call. A startup probe or a `cloud` decision label alone is insufficient.
- Required evidence: `evidence/checks/primary-model-turn.txt`, plus the affected P6 routing evidence.

## 3. Make restart results trustworthy

- Existing items: P6-2, P6-3; PRODUCT_SPEC 12.3-12.4.
- Problem: the helper treats fetching `complete.json` as proof that a snapshot is valid. A local mocked execution accepted a stale receipt and an empty completion file. This does not mean the real snapshots were corrupt.
- Repair: validate shutdown boot/time, completion contents, manifest and database checksums, and exported logs before starting. Reuse the existing shutdown inspector where practical. Distinguish resuming an already stopped instance from completing a new shutdown. Save each failed or timed-out attempt, not just successful restarts.
- Planned code paths: `deploy/local/planned-restart.ts`, `deploy/cloud-probes.ts`, relevant checks under `tests/cloud/`; recovery evidence under the existing `evidence/persistence/` and `evidence/48h-run/` folders.
- Local tests: stale or wrong-boot receipt; empty completion file; bad manifest checksum; changed or missing database; missing log export; rejected start; accepted start with no boot; delayed healthy boot; already-stopped resumption. Invalid saved state must not produce PASS or trigger an unchecked start.
- Timing: record stop-request-to-ready time, final-start-request-to-ready time and the actual poll gap separately. The three rehearsal restarts took 13.1-14.5 minutes from stop request to healthy. Do not claim they meet the rehearsal's stated 12-minute limit. State the timer endpoints explicitly; if the target is missed, preserve FAIL rather than loosening the target to obtain PASS.
- Live test: perform one controlled clean restart after the local negative tests pass. Verify a new boot, actual running image, restored state and memory, working Google reads and Gemma inference, all five scheduled jobs, grader access and no repeated work.
- Pass: the saved files are verified, recovery is measured against the declared timing criterion, and the assistant resumes normal work. HTTP 200 from the start API is insufficient.

## 4. Make the pre-run checklist test the right things

- Existing items: P6-1, P6-4, P6-10, P6-11; PRODUCT_SPEC 12.2.
- Problem: the current script can find an old routing label without proving the cloud model works now. The Node process could not find `tailscale` on PATH although the program exists. Its Gemma check only searches output for `LOCAL_OK`.
- Repair: resolve the installed Tailscale executable reliably; validate completed inference from the exact model; report the time and request ID of the last successful provider checks. Separate required health checks from historical examples of local/cloud/held routing. Do not require deliberately creating an outage every day just to keep a historical sample inside a 24-hour filter.
- Planned code paths: `deploy/local/preflight.ts`, `deploy/local/live-agent.ts`, `deploy/local/live-routing-check.ts`, relevant checks under `tests/cloud/` and `tests/agent-route/`.
- Local tests: no primary success; only a failed cloud attempt; wrong or incomplete Gemma response; stale/future poll summaries; source/auth failure flags; Tailscale installed outside PATH; and historical routing examples that have aged out. A changed age filter must not hide a real current failure.
- Live test: run preflight on the final image, after its first successful poll, with the laptop plugged in. Confirm actual local and cloud inference separately and rerun the four-request routing check outside the operating window.
- Grader check: retain the owner-tailnet access result and distinguish it from access by an independently shared user. Test the shared path when the required user is available; otherwise retain that limit explicitly.
- Pass: the required checks pass for current conditions, every provider success has supporting evidence, and missing access or skipped checks are named rather than marked PASS.

## 5. Resolve older-message discovery without restoring the quota problem

- Existing items: P6-1, P6-3; PRODUCT_SPEC 4.3, L64.
- Problem: after caching a November 2 message, a newly visible October 29 message is not discovered and no failure flag is raised. The cutoff is written into the current L64 behavior; this is not merely an undocumented implementation difference.
- Proposed correction: discover newly visible messages even when their receipt dates are old, while retaining cached metadata and avoiding repeated full-inbox reads. The discovery method must support bounded work and resumption on quota failure.
- Specification dependency resolved by owner authorization on 2026-11-10: PRODUCT_SPEC L65 replaces L64's date cutoff before implementation.
- Planned code paths after that decision: `pipeline/src/mailmeta.ts`, `pipeline/src/adapters/sources.ts`, `pipeline/src/poll.ts`, and relevant checks under `tests/sources/` and `tests/poll-fixture/`.
- Local tests: add an old message after a newer one is cached; move an old message into the inbox; process a cold-cache inbox of rehearsal size through simulated quota failures; interrupt discovery and resume; verify an unchanged warm inbox does not fetch every known message again.
- Pass: every newly visible eligible message is eventually processed once, interrupted work resumes without being lost, and the existing quota fix remains effective. A small warm-cache test alone is insufficient.

## 6. Prove memory recall in a separate conversation

- Existing item: P6-3; PRODUCT_SPEC 9.5, 12.4.
- Problem: both test messages use the same default agent session. The answer might come from restored chat history instead of the saved preference.
- Repair: teach a harmless unique synthetic preference; verify its saved Learned entry; restart; ask for it using a demonstrably different conversation with no copy of the teaching exchange.
- Planned code paths: `deploy/local/persistence-check.ts`, the session handling in `deploy/local/live-agent.ts`, and relevant checks under `tests/persistence/` or `tests/cloud/`.
- Tests: record distinct session identifiers; inspect the saved entry; verify recall after restart. A local negative control with no saved entry must not pass because of leftover conversation text or a hardcoded phrase.
- Pass: the new conversation recalls the saved value and the evidence establishes both persistence and conversation separation.
- Required evidence: `evidence/persistence/restart-test.txt`.

## Test and deployment order

1. Write the implementation briefs from the repairs above, using the listed paths and existing P6/spec references. Keep owner decisions, attended checks and unattended local work distinct.
2. Run local reproductions and negative tests for the helpers before any cloud stop, inbox insert or upload. Capture a failing result before the repair and a passing result afterward where reproducible. Preserve historical evidence.
3. Resolve the L64 decision before implementing repair 5. Run the relevant routing, source/poll, tool, boot and recovery regressions after code changes.
4. Complete the image/configuration changes together, deploy using DEPLOYMENT.md, and verify the actual immutable image and affected behavior. Update the deployment handoff with the observed check time and limitations.
5. Execute the controlled restart, memory, provider, routing and chat checks. Use the allowed test accounts only. Human approvals must come from the real owner; do not impersonate an approver.
6. Keep this closeout to bounded repair verification. Placement prechecks and the real four-email simulation are separate from a full historical reseed/upload. The full reseed has not been run in this pass; its inclusion was presented to the owner because it replaces active history and imports about 450 more messages. Do not start an operating window.
7. Leave the frozen operating window for a later owner-authorized task. Any later image/model/configuration change requires a new run under L63. No official start/end is recorded by this repair pass.

## Closeout: bounded verification

| Repair | Result | Evidence |
| --- | --- | --- |
| New placement | Local checks and actual authored-plan/configuration precheck pass; full historical reseed/upload unrun | [Placement check](../evidence/checks/phase6-fixes-placement-precheck.json) |
| Primary chat and statistics | Actual Sol turn calls jobs_stats with no fallback; local/cloud/private-held/recovered routing passes | [Primary turn](../evidence/checks/primary-model-turn.txt), [routing](../evidence/routing/agent-routing-live.json) |
| Restart | Full snapshot/log inspector and real stop/start pass within the unchanged twelve-minute bound | [Restart records](../evidence/48h-run/planned-restarts.jsonl) |
| Preflight | Final-image fresh provider, poll, power, network and owner-tailnet checks pass | [Preflight](../evidence/48h-run/preflight.txt) |
| Mail discovery | Real four-email simulation includes newly imported older mail, calendar linking, private local processing and repeat/resume without duplicates | [Simulation](../evidence/checks/phase6-fixes-simulation.json) |
| Saved preferences | Final replacement boot preserves the legitimate saved value; distinct cloud conversation recalls it without writing. Actual Gemma/Docker separately verifies positive writes on the final policy | [Cloud persistence](../evidence/persistence/restart-test.txt), [native Docker](../evidence/checks/phase6-fixes-memory-native-local.json) |

- Additional blockers repaired: unbounded calendar reads in filtered jobs, restored-session startup conflict, and read questions changing learned preferences. Causes and operating fixes are in DEPLOYMENT.md.
- The cloud memory check reuses the preserved teaching receipt after the owner's real `/forget`; no new proposal bypasses the daily cap.
- The four-email simulation ran on the earlier repaired image. Mail discovery/classification/calendar code is unchanged; later changes affect startup, learned-preference projection and agent preference handling. A normal poll passes on the final image.
- This closes bounded repair verification. Full reseeding, remaining attended checks, the official 48-hour run, video and submission remain outside this closeout. No Git push or merge is performed.

## Evidence for the repairs

### Startup incident: November 11 UTC

- Owner instruction: investigate documented failures before further deployments; avoid repeating unchanged recovery attempts.
- Read first: DEPLOYMENT.md, Gateway and startup / Read failures / deployment procedures; reports/phase6-deployment-2026-11-07.md; WORK.md P1-6 and the startup repair brief. Earlier successful boots already required bounded SQLite admission retries.
- Observed failure: interrupted main-session recovery races with `sessions.create`, returning `UNAVAILABLE` and `SessionEntryChangedDuringReadError`. Boot `91c4affe-a36f-4bdf-a465-9bf2084a1d91` fails this way. Boot `2d8eac04-ae04-429a-b8f0-0f2476b49fbe` starts at 00:35:15Z and fails at 00:38:31Z; the replacement image is imported at 00:38:52Z. This second alert predates the replacement and is not proof that the repair failed.
- Historical startup repair candidate: `a4fc997`, immutable digest `30e6a5293ebf762a9848530c6731f6fd5e124db02fe70b53ffc49ba987ca932a`. Its regression reproduces the exact error and retries the same main-session identity within the original startup budget. Permission errors and cancellation still fail.
- Recovery sequence: verify actual image and boot lifecycle; allow the current candidate its existing ten-minute startup budget without another update; require restored state, healthy and public readiness. Then run the affected local job-list chat, a cloud tool turn, and a production poll before a controlled restart/memory test.
- Stop condition: if this candidate fails, preserve its exact error and image, stop repeated automatic boot attempts, and inspect the pinned runtime/session state before another deployment. Do not clear databases, delete sessions, extend startup indefinitely or disable readiness checks to obtain a PASS. Use the last verified healthy image as the recovery candidate if no targeted repair is supported by the new evidence; verify rollback health rather than assuming it.
- Complete the remaining routing/preflight checks only after startup and normal work pass. The official 48-hour window stays closed during repairs.

- Use a repair index at `evidence/checks/phase6-fixes.json` when execution begins. It must name each repair, source commit, check command, UTC time, native exit, actual result, evidence path and any remaining limitation.
- Use `evidence/checks/phase6-fixes-local.txt` for local checks and `evidence/checks/phase6-fixes-live.txt` for deployed checks. These are planned outputs; they do not exist or indicate PASS merely because this plan names them.
- Keep detailed restart, primary-model, memory and routing results at their existing P6 evidence paths. The index links to them instead of copying their contents.
- Failed checks stay visible. A manual recovery, skipped attended check or test-account limitation is not a passing result.
- Shared evidence excludes credentials, raw private messages, account files, share links and operational state backups.

## What happens after the repairs

| Work | Completion condition | Existing item |
| --- | --- | --- |
| Finish admission | Remaining required failover/security/approval/access checks have evidence or an explicit unresolved status | P6-1 to P6-5, P6-10 to P6-11 |
| Run for 48 hours | At least 48 elapsed UTC hours with the fixed image/configuration, planned restart records, report/alert results, gap accounting and a bounded export | P6-2, P6-7 |
| Finish ClawHub | Published pinned skill and fresh-install/run proof | P6-6 |
| Update the written submission | README, audit and performance report reflect what was actually measured, including the approved self-send limitation in PRODUCT_SPEC 12.6 | P6-8 |
| Write the process log | Rylan Wade completes the required sections in his own words | P6-13 |
| Record the video | Rehearse and record the required 16-step demonstration; the video is separate from the 48-hour log evidence | P6-9 |
| Package and submit | ZIP checks, grader readiness, video and Brightspace comments/upload are complete | P6-12 |

- The dates and video duration are owned by SCOPE.md and PRODUCT_SPEC 11.5/12.6. This plan does not change them.
- Owner participation remains necessary for Google consent, authenticated approvals, applicable account/access checks, publication login, the process log, recording and submission. No additional account or write is authorized by this planning document.
