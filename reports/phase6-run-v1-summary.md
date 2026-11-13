# Version-one run summary and project handoff

**DRAFT WHILE THE RUN IS STILL ACTIVE.** Prepared at the owner's request overnight November 12-13. The 03:00 Pacific closeout must replace this draft with the complete exported-window review and independent audit. Do not describe this draft as a completed audit or a clean 48-hour PASS.

## Owner instructions and order of work

- Finish version one as a fallback evidence bundle. Keep its real timestamps, outages, failed checks and later recoveries.
- At **Friday November 13, 03:00 Pacific / 11:00 UTC**, export and reconcile the complete attempt and have a fresh independent agent audit it before repairs.
- The independent reviewer is read-only. Do not change code, models, context, keep-alive, approvals, account data or the deployed configuration during that review.
- New target run: **Friday November 13 20:00 Pacific to Sunday November 15 20:00 Pacific** (November 14 04:00Z to November 16 04:00Z). Laptop stays home on Wi-Fi and external power. This is an owner plan, not a claim that a new window is already scheduled or admitted.
- Film the Zoom demo **Monday November 16**; assignment deadline is **Tuesday November 17**, time of day unspecified in the supplied assignment.
- No Git push, merge or main changes. Discuss merging after final evidence/review; the owner has not authorized it.
- `PROCESS_LOG.md` remains for Rylan Wade to write in his own voice.

## Sources and run identity

- Read `AGENTS.md`, `docs/assignment/Assignment_3_Description.md`, `docs/PRODUCT_SPEC.md`, `SCOPE.md`, `WORK.md`, `docs/DEPLOYMENT.md` and the professor's Local Gemma/video PDFs before continuing.
- [Window record](../evidence/48h-run/v1-window.json): placement November 11 10:00Z; actual start **November 11 10:09:45.329Z**; 48-hour target **November 13 10:09:45.329Z**, or Friday 02:09:45 Pacific. Read the actual end after execution; never substitute the target for a missing observation.
- Deployed application source **91ebfc5**; immutable image `us-west1-docker.pkg.dev/csci-599-hw3/agent/job-assistant@sha256:3eb22ba4915e10b0cde072a50b1b6a64f9a6c4bd654faddf5c7469cbb791760c`.
- Branch `phase/6-run-v1`, separate worktree `C:/Users/Rylan Wade/Desktop/CS599-AAI/hw3-wt/phase-6-run-v1`. Main/origin-main was 975de01 when this work began. Capture final ancestry and ahead count rather than estimating it from chat.
- Cloud: existing `job-assistant` Cloud Run Instance in project `csci-599-hw3`, `us-west1`, 2 vCPU/2 GiB. Laptop: Ollama Gemma 4 `gemma4:e4b` through Tailscale. The simulator stays on the laptop.
- L67 authorizes this first attempt with named deferrals. It does not waive grading requirements or make its deferred checks pass.

## What the run actually does

- The simulator imports **423 historical emails** and baseline calendar data, then delivers **23 scripted live emails** at 1x over the placed scenario. The seed validation identifies **903 unique processed/cached/ledger sources**; these are not 903 new live emails.
- Cloud polling runs about every ten minutes: source discovery/cache, new-message processing, record updates, calendar linkage, timers and deduplicated alerts. Completed emails are not repeatedly classified. Between jobs the assistant is mostly idle and available for Telegram/browser requests.
- Briefing: 07:30 Pacific with 07:45/08:15 catch-ups. Recap: 18:30 with 18:45/19:15 catch-ups. Successful daily markers prevent duplicates; candidate ticks outside those slots skip.
- Hourly cloud snapshots/log exports preserve state and logs. Laptop observation is every five minutes. Planned cloud recoveries are every three hours at :45, within the original window only.
- User-approved assistant sends/calendar creates remain separate from simulator fixture imports and Telegram report delivery. Never fabricate an approval or claim an imported invitation was an approved assistant write.
- Cloud assistant remains deployed after the observation window. The observation ending is not an instruction to shut down the assistant.

## Verified results available before the final export

- All **23 live emails** were delivered and processed with matching triage/labels at the November 13 07:10Z reconciliation. The final non-job email arrived **November 12 20:19:01.703 Pacific** and was processed at **20:20:30.436**. See [final-live reconciliation](../evidence/checks/phase6-run-v1-night-return-progress.json).
- This proves the selected classification comparison. It does not establish correct linking, distinct-application counts, every final status or every scheduled alert; audit those separately against plan/source truth.
- November 11 morning briefing: Telegram message 174. First evening recap: messages 183/184 at November 12 02:30:05Z. November 12 morning briefing: message 188. Second evening recap: message 192 at November 13 02:30:03Z. Recheck final native sent markers and job runs.
- Multiple recoveries pass actual restoration, fresh poll, primary/local inference, Telegram, eleven tools/five jobs, learned-memory/configuration hashes and duplicate protection. Preserve the individual evidence dates; do not turn a later successful check into a passing earlier failed procedure.
- Prior P6-4 routing/failover and cold/warm checks, three P6-5 deployed injection tests, and genuine owner-approved Google writes already passed in their named earlier runs. Reuse those receipts; do not rerun attended writes unnecessarily.

## Incident timeline to independently reconcile

| Pacific time | Observed event and consequence | Evidence |
| --- | --- | --- |
| Nov 11 03:19/03:21 | Windows restarts. User32 event 1074 identifies planned Windows servicing by MoUsoCoreWorker/TrustedInstaller; OOM is not established. Laptop Gemma/simulator unavailable; cloud polling and morning briefing continue. | `phase6-run-v1-laptop-interruption.json` |
| Nov 11 05:45/08:45 | Planned laptop-driven restarts are missed during the interruption. | Run events/coverage |
| Nov 11 about 09:25 | Operator resumes the existing simulator without resetting its clock or IDs. Seven overdue emails arrive late and subsequently process. Logon task's terminated status did not prove its workers were absent. | Resume status/acceptance receipts |
| Nov 11 11:45-13:37 | Scheduled cloud recovery fails its startup deadline after restoring state. Native manual restart finally yields a healthy boot at 13:37; first following poll at 13:44 gives a 124-minute poll gap. Retain failed v2 start/stop and original recovery failure. | Failed-restart/platform/startup-recovery receipts |
| Nov 11 11:53-13:20 | Owner pauses only observation while using the laptop; cloud/simulator were not deliberately stopped by that request. Observation resumes on request. | Watch-pause/resumption receipts |
| Nov 11 14:45 | Cloud returns in 8m02s; later journal-read follow-up fails. HTTP status was not retained, so cause is unknown. | Restart/event receipts |
| Nov 11 17:45/20:45 | Subsequent full recovery checks pass. | Evening checkpoint and run events |
| Nov 11 23:45; Nov 12 02:45/05:45/08:45 | Four overnight recoveries and their full follow-ups pass; latest 08:45 RTO about 8m01s. | Night checkpoint and native rows |
| Nov 12 11:45 | Cloud ready in 7m46s, same image. Laptop follow-up fails with transport fetch error. Exact transport cause not established. | Hotspot and restart receipts |
| Nov 12 12:10-13:50 polls | Gemma-unavailable observations during announced Wi-Fi/hotspot changes. Local reachability alone was not cloud inference proof. At 13:57 real cloud-to-laptop inference succeeds; 14:00 natural poll confirms Gemma/NIM/zero backlog. | Reconnection checkpoint/source polls |
| Nov 12 15:05-16:33 | Windows reports sleep/hibernate; original simulator workers survive and resume. Exact physical network bounds are not established from sleep timestamps. | Return power records |
| Nov 12 16:34-16:43 | Background recovery enters after wake and passes its 9m25s cloud bound. Follow-up preflight fails only AC power. | Return and power-restored receipts |
| Nov 12 17:07-17:10 | Battery reaches 7%; actual charger/charging then confirmed. Fresh preflight passes eleven checks and nine state checks pass. Earlier battery-only failure is retained. | Power-restored checkpoint |
| Nov 12 17:45/17:46-18:09 | Slow scheduled recovery: first start response still says stopped; later start arrives after a long local-marker/server-audit gap. Application health returns after about 23m45s. Original twelve-minute check fails. | Evening recovery audit/timeline |
| Nov 12 18:17 | First subsequent natural production poll succeeds, Gemma/NIM healthy and zero backlog. Exact previously failed stale-poll check is retested; original failed preflight remains. | Evening recovery checkpoint |
| Nov 12 20:45 task | Scheduled task later fails in pre-restart `currentLearnedHash/onInstance`; it never reaches cloud stop/start. Full elapsed host-read delay is not explained by the later sleep interval alone. | Night-return checkpoint and private-error categories |
| Nov 12 21:45-23:07 | Another Windows sleep/hibernate interval while battery powered. | Night-return power records |
| Nov 12 23:10 | Natural poll recovers local/cloud health; all 23 live messages processed, zero backlog. | Night-return checkpoint |
| Nov 12 23:45 | Last planned recovery reaches ready in 8m45s, restored boot fcbd0ecf. Preflight passes at 00:04 Friday. Recheck final state/follow-up evidence during closeout. | Latest restart/event/preflight records |

- The final scheduled row identifies a previous boot `2b1622a7` differing from earlier `a3e1a175`. Reconcile every intermediate platform boot from raw lifecycle/audit records; do not infer cause or classify all extra boots as operator actions.
- Early NIM 400/timeouts/503 and prep-query validation refusals are retained. Actual fallback and later native successes occur; no unsupported provider root-cause claim or relaxed validator is a repair.
- Laptop terminal-popups were corrected in two stages. The final outer-launcher change is a laptop-only change, not a cloud image redeploy. The first timing capture missed its tick and stays recorded as failed diagnostic evidence.

## Tonight's browser and metrics findings

- Required web chat already exists: OpenClaw's native dashboard via Tailscale HTTPS. Professor's Local Gemma **Part 1 `web_ui.py` is Hermes-only**; OpenClaw uses Part 2. The forum student's statement is not an assignment source.
- Earlier owner-Chrome validation does not mean the owner was personally walked through it. Current page was checked as HTTP 200, title OpenClaw Control. Automatic browser-launch review rejected attempts; direct opening by the owner worked. Independent shared-user grader access is still unverified.
- Browser approvals remain gated: actual project approval commands require authenticated owner Telegram identity. Web chat has no authority to manufacture owner approval.
- The 43-second identity reply is a real successful local turn, measured 40.011s/one model call. Ollama model loading occupies about 12.357s and its first chat handler 19.26s. Remaining full-agent overhead is unprofiled. Following local turns are 1.659s and 4.651s. The professor budgets about 45s for a first local reply. No model/context/keep-alive changes or artificial benchmark were made.
- The 111-applications reply is saved November 10 chat history before this seed. It is not a live-updating counter.
- Bare `/stats` is interpreted by the model; it is not a registered project command. The observed call supplied `since: "2026-11-12"` without an owner date request. The returned eight records/four active/four ghosted/12.5% matches that input. Date-only parses as UTC midnight; the Pacific-day boundary is 08:00Z and gives four records under the same metric.
- An explicit all-time prompt produces a real `jobs_stats {}` call and matches the visible 189 tracked records, 82 active, 67 ghosted and 30.16% response rate. Status categories total 178, leaving eleven records outside the listed statuses. Determine their nature rather than inventing a category or assuming 189 unique applications.
- Date-filtered stats select records with status changes in the interval, not necessarily new submissions. Funnel rows count historical stage presence and overlap. `time_in_stage.records` counts history entries/visits, not unique applications. Labels and date scope need independent review.
- The observer reads only yesterday/today journal files. After midnight this window touches three Pacific dates, so its processed-live display can omit day-one records. The final exporter must reconcile all dates; a rolling-window display drop is not by itself lost processing.

## Completed work versus remaining work

- Already implemented/verified before tonight: pre-run routing/fallback repairs, restored memory/configuration fixes, safe bounded tool reads, current learned-preference projection, real seeded history and ordinary live processing, attack checks and existing genuine owner-approved write receipts.
- V1 branch additions include learned-memory seed carryover, monitoring/restart helpers, incident evidence, windowless task launchers and the demo plan. Deployed application image remains frozen at 91ebfc5; distinguish local operator-code changes from cloud runtime changes.
- Preserve the legitimate learned sign-off `Regards, RWLRTJ`. Do not reset it to the persona seed for a prettier demo; knowledge proposal caps and authenticated teaching/forgetting remain enforced.
- Initial repair estimate was three areas: restart/recovery reliability; report accuracy including seeded-history day counts; stable unattended Windows setup. Browser stats/coverage ambiguities belong in the audit. This is not an exhaustive final defect list or permission to refactor unrelated code.
- Original deferred checks: real second Telegram reader approval refusal; independent shared-user grader access; NIM backup returned-model identity discrepancy. Exact missing identities/provider evidence remain unresolved. L67's deferrals apply to v1 and do not automatically admit a clean official rerun.
- New run preparation includes owner-attended renewal of both Google Testing-mode sign-ins. Project policy is under four days old; the current November 9 grants cannot cover the planned weekend window. Never forge consent.
- After actual runtime fixes: build/deploy, verify the running immutable digest and restored state, retest affected real behavior, prepare a fresh dated scenario/seed and preflight, then freeze before the next actual start. Reserve setup/recovery rehearsal time on Friday; v1 ending about 02:09 leaves roughly eighteen hours before the 20:00 target.
- Windows plan, not yet implemented by discussion: save current settings; plugged-in sleep/hibernate Never; hidden native keep-awake hold; complete pending updates/restarts before start and temporarily pause updates during the window; keep lid open/user signed in; verify an idle/locked-screen rehearsal and restore temporary settings afterward. OS sleep, Windows servicing restarts and cloud recovery failures are separate evidence categories.
- Remaining submission work includes attended ClawHub verification, demo/rehearsal/recording, final README/security/performance write-up and packaging. Owner writes the process log. Do not rerun accepted Phase 5 measurements merely to raise counts.

## Demo plan and boundaries

- [Detailed storyboard](phase6-demo-plan.md): one Zoom MP4, at most twelve minutes, target eleven. Filename `Assignment3-CSCI599-<USC username>.mp4`.
- Follow professor's sixteen ordered steps: Product ID; actual runtime version; Ollama/Tailscale; four deployed-dashboard local/cloud/private-held/recovered-local prompts; matching routing outcomes; `ollama ps`; desktop Telegram exchange; delivered briefing; unsolicited linked-interview alert; delivered recap.
- Optional presentation story: one fictional invitation through actual email receipt, triage/classification, job record, linked calendar and Telegram reminder, backed by timestamps/IDs. Then open Gmail and Calendar for the same source/event.
- Existing simulator UI already has timeline and expected/actual comparison. Stage-by-stage receipt visualization is planned, not built. It stays localhost-only and outside the cloud image; use fresh read-only exports and no second simulator writer.
- A reminder requires a future calendar event linked to an Interviewing record. An arbitrary calendar event, or the ambiguous Morrowfen Offer/invite record, is insufficient. Time the real poll to land in the recording; do not fake an old arrival as live.
- Reports use daily sent markers. Off-schedule execution can use the actual report entrypoint without `--scheduled`, but does not bypass `already_sent`. Use a fresh report day; rehearsal can consume that day's markers. Never clear markers, change clocks or add a fake force flag.
- Keep secrets, tokens, `.env` files and share links out of recording. Grader credentials/share link go only into private Brightspace Comments. Use dedicated test accounts only. No cloud restart/redeploy or laptop-Ollama outage rehearsal during the next frozen window.

## Copyable next-project prompt (review after independent audit)

> Continue CSCI 599 HW3 from the current phase/6-run-v1 worktree. Read AGENTS.md and its required assignment/spec files, docs/DEPLOYMENT.md, this complete v1 summary, the independent audit findings and linked primary evidence before diagnosing or changing anything. Confirm the independent whole-run audit is complete; if it is incomplete, state its exact missing dependency and finish available read-only review before repairs. Preserve v1 as the fallback evidence bundle with all failures and actual bounds. Never change main, push, merge, fabricate approval/identity, bypass caps, repeat approved writes unnecessarily, or write PROCESS_LOG.md for the owner. Fix only supported rubric/spec issues in priority order, with failing evidence, smallest correction, relevant retest and a bullet-body commit per validated fix. Every retry needs changed evidence/hypothesis. Runtime fixes require rebuilt/redeployed image readback, restored-state proof and affected real behavior retests. Resolve or explicitly retain unavailable identity/access/provider dependencies. Prepare the owner's targeted Friday Nov13 20:00 to Sunday Nov15 20:00 Pacific fresh run with renewed Google consent, a fresh dated scenario and verified recovery/Windows stability; never backdate its actual start or combine its logs with v1. Keep the next image/configuration frozen once admitted. Prepare the Monday Nov16 professor-aligned demo and remaining submission deliverables without disrupting that run. Use the reports as evidence, not as unquestioned PASS labels.
