# 48-hour run

Window: Tue 2026-11-17 10:08:28 PM to Thu 2026-11-19 10:08:28 PM Los Angeles time (2026-11-18T06:08:28Z to 2026-11-20T06:08:28Z). The start is the ready time of boot `bc999cb3` and the end is 48 hours later. The evidence was collected at 2026-11-20T06:10Z, read-only.

Deployment: Cloud Run Instance `job-assistant`, image `sha256:ce9cf53a4667b7904439c7ecd37caadc67526f4b44c3388a5cb9f21e3eace30f` built from commit `1c5831c`, generation 177, 2 vCPU and 4 GiB, restart policy `ON_FAILURE`, no scheduled restarts. The submitted code and the instance that ran the window are the same build: the image was deployed before the window (last `ReplaceInstance` complete 2026-11-17T05:49:30Z) and was neither replaced nor reconfigured during it, and it ran at 4 GiB throughout. The image digest and generation are the same at readback as at the window start (the generation counts each stop and start). Where to check: [window.json](../evidence/48h-run/window.json) `deployment`; [instance-readback-v2.json](../evidence/48h-run/export/instance-readback-v2.json) (`imageDigest`, `memory`); [deployment-audit.json](../evidence/48h-run/export/deployment-audit.json) (every Replace, Start and Stop call from 2026-11-16; only system records after the window start); [lifecycle.json](../evidence/48h-run/export/lifecycle.json) (boot IDs); [source hashes of the deployed files](../evidence/checks/alerts-deploy-verification.json). Since `1c5831c`, the only changed file under `deploy`, `pipeline`, `router`, `plugin`, `workspace` and `skills` is `pipeline/README.md`.

## Operating numbers

- Hours with at least one poll: 48 of 48.
- Polls: 287 of 288 nominal ten-minute slots (99.7%). The longest run of on-time polls is 37.2 hours (Tue 11-17 10:16 PM to Thu 11-19 11:30 AM).
- Gaps over 15 minutes: 1, of 23.6 minutes (Thu 11-19 11:30:24 AM to 11:54:03 AM). It contains the restart below.
- Restarts: 1, Thu 11-19 11:38 AM, immediately after an operator SSH session (11:38:16 AM) in which the operator reports running the morning-briefing command (`deploy/local/run-report.ts briefing`) during demo rehearsal; the briefing for that date had already been sent, and the cause of the stop signal is not established. Polling resumed 11:54 AM.
- Briefings: 2 of 2 delivered, at 7:30 AM on 11-18 (Telegram 263) and 11-19 (267).
- Recaps: 2 delivered, 1 scheduled (11-18 6:30 PM, Telegram 265) and 1 manual (11-19 11:54 AM, Telegram 274, run by hand during a demo recording). The scheduled 11-19 6:30 PM run delivered nothing: a recap for that date already existed (`already_sent`).
- Alerts: 5 delivered, no duplicate keys: four deadline alerts and one health alert (`gemma_unreachable`).
- Operator access: 8 SSH sessions to the instance (11-18 07:09 to 07:29Z, 11-19 19:38Z and 19:49Z, 11-20 00:39Z and 03:48Z). The Cloud Run audit log holds no deploy, update, start or stop call by a principal in the window. Times are in [operator-access.json](../evidence/48h-run/export/operator-access.json).
- Polls reporting `mail_auth_failure`, `calendar_source_failure` or `poll_failed`: 0.
- Laptop offline: 25 of 287 polls (8.7%) carry `gemma_unreachable`, from Thu 11-19 12:30 PM to 4:30 PM, with 496 `local_peer_offline` checks at 30-second spacing. Polling continued on the cloud models during that time, and the pipeline made no routing calls in that range.
- Pipeline routing: 10 records, all `ok`: 6 Gemma (triage and summary at the first poll) and 4 NIM (`nvidia/nemotron-3.5-lightning-30b-a3b`, the four briefing and recap narratives).
- Agent chat routing: 21 router lines. 13 local (`gemma4:e4b`), 5 cloud (`gpt-5.6-sol`, `reasoning_heavy`) and 3 held (`privacy_local_unavailable`, no model call).
- Email: no simulator fed this window. The job-email counts are 0 on every poll.

## Evidence

- [coverage.md](../evidence/48h-run/coverage.md): hourly poll counts, boots, restart times, reports and the gap.
- [verification.json](../evidence/48h-run/verification.json): each value above with its source file.
- [window.json](../evidence/48h-run/window.json): bounds, anchor boot and deployment.
- [export](../evidence/48h-run/export/): journals, briefing and recap receipts, routing logs, Cloud Logging lifecycle, chat-routing and audit lines, and the instance readback. `manifest.json` lists each file's SHA-256.

## Limits of the evidence

- The export holds the bucket files for Pacific dates 2026-11-17 to 2026-11-19, cut to rows inside the window. `routing-poll` for 11-18 and 11-19 and `ledger` for 11-18 and 11-19 do not exist on the bucket.
- Nominal slots are expectations, not individually diagnosed failed jobs.
- Laptop-side monitor output was not kept for this window.
- The restart log lines are in [restart-log.txt](../evidence/48h-run/export/restart-log.txt). Seven other SSH sessions were not followed by a restart; the cause of this stop signal is not established.
- The window had no simulated mail, so it does not measure triage or extraction accuracy.
