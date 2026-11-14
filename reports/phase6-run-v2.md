# V2 operating run

- Status: RUNNING. [Window manifest](../evidence/48h-run/v2/window.json) records the actual start and fixed 48-hour end. [Baseline](../evidence/48h-run/v2/run-baseline.json) preserves the original clock, placement, simulator identity and 422 completed history receipts.
- Owner authorization permits unattended operation and same-window repairs, with unavailable human checks explicitly unverified. [Authorization](../evidence/48h-run/v2/authorization.json). Application approvals remain enforced.
- Fresh setup/start technical preflights and restored-state checks pass. The primary pipeline endpoint's fresh inference succeeds; prior timeout and poll-health failures remain in evidence.
- Hidden Windows tasks provide repeating live-worker resumption, two-minute monitoring/recovery, existing three-hour restarts and a fixed-end closeout. [Operating procedure](../docs/DEPLOYMENT.md#v2-unattended-single-window-operation).
- [Observations](../evidence/48h-run/v2/observations.jsonl), [incidents](../evidence/48h-run/v2/incidents.jsonl) and [automation receipts](../evidence/48h-run/v2/automation.jsonl) preserve current results. Export, final coverage and final verification are pending the scheduled end.
- A local launcher logging repair preserves transport diagnostics. The first guarded reload refuses without changing the running worker; the corrected reload verifies the same clock, identity, completed history and advancing cursor. [Recovery](../evidence/48h-run/v2/local-logging-reload.json). No cloud image or application configuration change occurs.
- The supervisor replaces this running report with the measured closeout after export, then commits the report and run evidence on this branch. No merge or push is scheduled.
