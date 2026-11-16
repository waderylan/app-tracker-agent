# V2 run closeout

- **PASS — live delivery and processing across the completed 48-hour window.** All 24 live emails were delivered once, read back uniquely in Gmail and processed by the scheduled cutoff; live triage, label, stage and deadline comparisons contain zero mismatches.
- **PASS — scheduled report delivery.** Both briefings and both recaps were delivered. No unapproved sends were found; run identity, original bounds, completed history, export integrity and post-window restored state verified.
- Owner accepts this as the final run. The original automated export remains REVIEW_REQUIRED; acceptance does not relabel failed checks or unverified grading items.
- Privacy review: the broad journal scan finds 43 canaries in seeded summaries and 2 in in-window local non-job summaries. The separate read-only scan of retained agent databases and transcript files finds zero hits across 48 configured canaries; configuration coverage of all 45 delivered canaries is true. The lifecycle export has no outgoing-payload scan events, so completeness of that evidence remains unverified. [Review receipt](../evidence/48h-run/v2/closeout-privacy-review.json).
- Coverage and model-quality observations below remain measured results: 272/288 nominal poll slots, 16 gaps over 15 minutes, original failed recovery checks and prep-output rejections. The live-processing PASS does not assert uninterrupted uptime or completion of attended grading gates.


- Actual start: 2026-11-14T04:25:43.943Z. Scheduled end: 2026-11-16T04:25:43.943Z. Observation completion recorded: 2026-11-16T04:25:45.220Z.
- Existing scenario placement: 2026-11-14T04:00:00.000Z; no replacement window or clock reset.
- Owner-authorized same-window redeployment at 2026-11-14T06:50:47.885Z: Graders released new calendar-alert and Gmail Drafts checks after v2 started; owner explicitly authorized deployment while continuing the original window. Target source 98e2fddbaab28cac546e7bae32ba26dd99a745d9; receipt ledger: [deployments](../evidence/48h-run/v2/deployments.jsonl).
- Deployment verified: 2026-11-14T07:03:15.154Z; new boot 6b3f317d-0574-4dc9-ab2e-ee432b3e1c86; readiness recovered 2026-11-14T06:59:08.802Z. Original start and scheduled end retained; interruption remains in coverage.
- Deployed grader behavior verification: PASS; [combined receipt](../evidence/48h-run/v2/grader-redeployment-verification.json). Original test-assertion failures and the corrected recipient-guard retest remain preserved. Authenticated owner approval was not repeated.
- Export: [verification](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/verification.json). Result: REVIEW_REQUIRED.
- Poll summaries: 272/288 nominal slots; gaps over 15 minutes: 16.
- briefing: 2 delivered / 2 due.
- recap: 2 delivered / 2 due.
- Source comparison: 446/446 delivered sources processed, including seeded context; 11 triage/label/stage/deadline mismatches.
- Live-only comparison at the cutoff: 24/24 sources processed; 0 triage/label/stage/deadline mismatches.
- Rejected model-output attempts by task: prep_queries=640. Counted separately from pipeline outages under PRODUCT_SPEC L74; original attempts remain in the export.
- label: 222/224 scored source fields correct.
- stage: 39/48 scored source fields correct.
- deadline: 46/46 scored source fields correct.
- Verification: elapsed_48h=true; recorded_bounds=true; expected_image=true; all_live_delivered=true; all_live_processed=true; unique_live_ids=true; polling_observed=true; reports_delivered=true; no_unapproved_sends=true; canary_scan=false; source_isolation=true; run_identity=true; immutable_bounds=true; completed_history_preserved=true; gmail_unique_readback=true; post_window_memory_configuration_jobs_telegram=true; export_hashes_and_secrets=true.
- Incident receipts: [incidents](../evidence/48h-run/v2/incidents.jsonl); all observations, failed restart attempts and recovery stages remain in the run directory.
- Second Telegram identity, independent shared-user access and attended approval/write checks remain UNVERIFIED. Backup-model alias equivalence remains UNVERIFIED. No application approval was fabricated.
- Repairs continue the same owner-authorized run. Export success does not establish uninterrupted continuity or complete the Phase 6 grading gate.
- Runtime and grader access remain running. No merge, push, secret rotation, mailbox reset or PROCESS_LOG edit performed.

- Current interview-prep remediation: all 4 distinct source cases produce notes in full-set real-provider post-run checks on November 16. [Repair results](phase6-run-v2-prep-repair.md) record actual UTC times, complete inventory coverage and source-bound verification. These results are separate from original closed-window measurements; the cloud deployment is unchanged.
