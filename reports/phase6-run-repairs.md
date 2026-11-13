# Post-v1 repair review

- Owner request: merge and push the prior run work, implement the consolidated repairs on a fresh branch, commit each group, open Google consent pages last.
- Prior work is on main at ab438e6 and was pushed. Repairs are on phase/6-run-repairs in this worktree. The repair branch has not been merged or pushed.
- Running image and operating state: [DEPLOYMENT.md](../docs/DEPLOYMENT.md). Product decisions L68-L73: [PRODUCT_SPEC.md](../docs/PRODUCT_SPEC.md). Briefs and per-item reviews: [WORK.md](../WORK.md).

| Group | Implemented behavior | Evidence |
| --- | --- | --- |
| Outreach | Fresh sourced records initialize as Applied; legacy missing statuses are projected without rewriting journals or overriding corrections. | run-repairs-outreach.txt; run-repairs-live-source.json |
| Daily reporting | Receipt times attribute recruiting activity; seeded email and timer/status activity stays out of daily reports. Historical inventory remains available. | run-repairs-recap.txt; run-repairs-briefing.txt; run-repairs-provenance-followup.txt |
| Statistics | Broad requests default to all time; date-only bounds use Pacific days; outputs state cohort, overlapping stages, visit counts and unknown statuses. | run-repairs-statistics.txt; run-repairs-live-source.json |
| Dedupe and scenario | Content digests prevent suppression of different messages in one thread. Showcase chronology is corrected and validated. Source joins distinguish unmatched fixtures and mixed/split/merged target identities; new seed preparation refuses the latter. | run-repairs-dedupe.txt; run-repairs-scenario-validation.txt; run-repairs-provenance.json |
| Recovery and coverage | Helpers terminate hung process trees, sanitize diagnostics and enforce budgets. New stage receipts replace stale acceptance; coverage includes all window dates, empty hours and source-supported boot causes. | run-repairs-recovery.txt; run-repairs-final-local.txt; run-repairs-coverage.md |
| Laptop | Reversible settings/hidden keep-awake tools and reboot/power diagnostics; a transactional lease prevents duplicate supervisors. | run-repairs-windows.json; run-repairs-operations.txt |
| Prep and providers | Generated queries are validated before search and can regenerate once. Requested and reported NIM identities are retained. | run-repairs-prep.txt; run-repairs-router.txt |
| Viewer | Loopback-only export viewer joins exact source/run/calendar/alert receipts, shows observation age/missing evidence and refuses every POST. | run-repairs-viewer.txt; run-repairs-trace.txt |
| Future runs | --run v2 isolates manifests, receipts, task names and learned-memory baselines. Seed receipts and later admission remain separate. | run-repairs-run-layout.txt |

- Evidence names above are under evidence/checks/. [Integration](../evidence/checks/run-repairs-integration.txt) exercises the changed pipeline, tools, reporting, simulator and recovery behavior. [V1 integrity](../evidence/checks/run-repairs-v1-integrity.json) checks every exported file against the original manifest.
- The source reconciliation accounts for 100 applied applications plus eight sourced applications. Unmatched legacy fixtures are retained explicitly; this change does not delete inbox data or claim a clean historical catalogue.
- Existing duplicate flags and the interrupted v1 timeline remain historical evidence. The new content policy prevents future suppression; no historical message was silently replayed.
- A screenshot launch was rejected by automatic approval review as blocked by policy. Browser visual QA is unverified; HTTP, source-identity, write-refusal and script-syntax checks are separate evidence.

## Live verification

- Source hashes, complete status categories, unfiltered statistics and preserved learned memory pass in [the live source check](../evidence/checks/run-repairs-live-source.json).
- Image replacement completed during the owner-requested pause. Readiness was freshly checked after resuming; do not infer public availability during the observation gap.
- Controlled-restart follow-up passes in [the stage receipt](../evidence/checks/run-repairs-recovery-live.json): resumed production polling, fresh preflight and restored-state checks complete. The [initial timeout](../evidence/checks/run-repairs-recovery-live-initial.json) remains FAIL; later success does not replace it.
- A fresh broad-statistics agent request uses empty tool arguments and unfiltered output: [live tool trace](../evidence/checks/run-repairs-statistics-live.json).
- The next requested placement is prepared as SETUP only in [v2/window.json](../evidence/48h-run/v2/window.json). It has no actual start and explicitly unverified admission. No new emails/calendar entries were inserted and no new scheduler was installed.

## Remaining dependencies

- Historical source isolation is not solved by the chronology edit: matched target records also contain older-run sources. New seed preparation now blocks that condition. A clean scenario/inbox or explicitly authorized cleanup is required; no inbox data was removed.
- A new qualifying 48-hour window has not started. V1 remains interrupted backup evidence; the Phase 6 gate cannot print PASS.
- Google consent renewal is the final owner action for this task. The pipeline command stores a new Secret Manager version; a later controlled restart or seed/restart applies it. The simulator grant stays local.
- Real second-Telegram-reader refusal and independent shared-user access remain untested. Existing owner access does not replace either identity test.
- NIM returned-model alias equivalence and historical startup/transport/provider root causes remain unresolved. No equivalence, OOM diagnosis or provider repair is invented.
- Cold browser latency remains the observed baseline. No unsupported model, context or keep-alive change was made.
- Windows update scheduling and physical laptop/network availability still require run-time readiness. The dry-run restored its saved settings; it did not pause Windows Update or start a new delivery/restart schedule.
- ClawHub login/publication and fresh-install proof, attended demo rehearsal/recording, Rylan Wade's process log and submission remain separate owner-attended work. No approvals, identities, account writes or demo artifacts were fabricated. PROCESS_LOG.md is unchanged.
- Proposed Backlog items: none.
