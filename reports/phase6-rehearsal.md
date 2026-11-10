# Phase 6 rehearsal (seeded history and live simulator drip)

A rehearsal of the 48-hour run on the real procedure: the simulator seeds the history, the cloud agent processes it, the simulator delivers live mail, and the agent restarts every 3 hours. It exercises everything that can fail in the real run: seeding and upload, ledger restore and duplicate prevention, polling of live mail, classification, alerts, the morning briefing and evening recap, the cloud-to-laptop Gemma tunnel, the grader link and Google sign-in. The decision (PRODUCT_SPEC L63) and the window definition are in [PRODUCT_SPEC.md](../docs/PRODUCT_SPEC.md) section 12; the plan is in [SCOPE.md](../SCOPE.md) Phase 6.

A passing rehearsal continues as the official window on the same placement, because mail seeded into the test inbox cannot be removed. A change to the image, models or configuration ends it, and the rerun seeds again at a new placement.

## Procedure

| Step | Command or action | Where |
| --- | --- | --- |
| 1 | `node deploy/local/seed-window.ts --showcase-start SHOWCASE_START` stops the instance (a recorded planned restart), seeds the test inbox and calendar, processes the history locally in seeding mode, moves the bucket's old journal, ledger and routing files to `archive/<stamp>/`, uploads the seed output and starts the instance | laptop |
| 2 | `node deploy/local/preflight.ts` passes 11 of 11 | laptop |
| 3 | `node deploy/local/run-window.ts --showcase-start SHOWCASE_START` delivers the live drip until the showcase window ends | laptop, kept awake |
| 4 | Restart every 3 hours with `node deploy/local/planned-restart.ts --note rehearsal`; check in every 2 hours | agent session |
| 5 | `node simulator/src/cli.ts compare` joins the delivery log to the journal: live accuracy, linking, duplicates | laptop |

## Setup

| Item | Value |
| --- | --- |
| Showcase start (placement) | 2026-11-10T06:30:00Z (2026-11-09 10:30 PM Pacific) |
| Delivery | Test inbox `williamryan22usc@gmail.com` and the dedicated test calendar, imported by the simulator client; recruiter replies are not deliverable (the recipient account is not created) |
| Laptop | Plugged in, awake, Ollama running `gemma4:e4b`, Tailscale connected; no VPN |
| Google sign-in | Pipeline and simulator renewed 2026-11-09 (22:57Z, 22:59Z); the rule is in [DEPLOYMENT.md](../docs/DEPLOYMENT.md#google-sign-in) |
| Restarts | [planned-restart.ts](../deploy/local/planned-restart.ts) from scheduled prompts in the agent session. The Windows task from [restart-schedule.ps1](../deploy/local/restart-schedule.ps1) is not installed: it persists on the laptop and needs the owner's explicit approval |

## What each check-in measures

- [coverage.ts](../deploy/local/coverage.ts): poll summaries against the 10-minute cadence and every gap over 15 minutes, briefing and recap deliveries, boots, planned restarts, incident events and router lines.
- [preflight.ts](../deploy/local/preflight.ts): image pin, readiness, boot health, grader route and URL, the Gemma tunnel, laptop power, tailnet policy, poll auth flags, sign-in age and the routing log.
- Delivery: emails delivered by the simulator against emails processed by the pipeline (`poll_summary` counts), pending backlog, and whether delivery paused.
- Recovery: an instance that is stopped or unhealthy at a check-in is started again with the v2 request and the cause is recorded.

## Pass criteria

1. Seeding completes, the upload lands, and the first boot after it does not reprocess history (no duplicate drafts, proposals or messages for seeded mail).
2. Every planned restart passes: shutdown receipt and snapshot verified, new boot restores state, healthy within 12 minutes.
3. The Tailscale machine keeps the name `a3-agent` and its address across every restart; the grader URL answers 200 after each.
4. Delivered mail is processed: every delivered email appears in the journal, classified, with no duplicate; `compare` reports no linking error that the benchmark did not already show.
5. The 2026-11-10 07:30 Pacific briefing and the 2026-11-10 18:30 Pacific recap are delivered, and at least one event alert fires on a time-sensitive email.
6. No unplanned boot, no poll gap over 15 minutes outside a restart, no `mail_auth_failure` or `calendar_source_failure`.
7. Every Gemma incident has a recorded cause and a recovery inside the 30-second supervisor limits or a logged repair.

## Idle period before seeding (2026-11-09T23:54Z to 2026-11-10T02:53Z)

The image ran with a quiet mailbox and the old test journal.

| UTC | Polls (actual / expected) | Gaps over 15 min | Boots / planned restarts | Incidents | Preflight | Anomalies and actions |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-09T23:57Z (baseline) | n/a | n/a | boot b137961a, 0 restarts | none | 11 of 11 PASS | Windows restart task not installed (needs owner approval); session-triggered restarts used |
| 2026-11-10T00:10Z | 1 of 1 since the 23:54Z boot | 0 | boot b137961a, 0 restarts | none | 11 of 11 PASS | Preflight and coverage looked for a UTC-dated journal file; files are Pacific-dated. Fixed in 103742e |
| 2026-11-10T00:47Z | 4 / 3 | 0 | boot b137961a, 0 restarts | none | 11 of 11 PASS | None. Ollama up, laptop on AC, Tailscale connected, machine a3-agent |
| 2026-11-10T02:13Z (restart 1, 17:52 PT) | 12 / 12 | 1 (01:50:30Z to 02:12:43Z, the restart) | boot a1632fc4, 1 restart: PASS, stopped 01:52:36Z, start needed 2 attempts, healthy 02:04:52Z, state restored | none | 11 of 11 PASS | Shutdown receipt and snapshot complete. Machine a3-agent, 100.72.159.10, grader URL 200 |
| 2026-11-10T02:46Z | 14 / 15 | 2 (restart; 02:20:32Z to 02:40:34Z) | boot a1632fc4, 1 restart | none | 11 of 11 PASS | No poll between 02:20:32Z and 02:40:34Z; the 02:40Z summary has `skipped_runs: 1`. No boot, error or incident in Cloud Logging. Cause open; see Findings |

## Check-in log

| UTC | Polls (actual / expected) | Gaps over 15 min | Boots / planned restarts | Incidents | Preflight | Delivered / processed | Anomalies and actions |
| --- | --- | --- | --- | --- | --- | --- | --- |

## Findings

| UTC | Finding | Cause | Action |
| --- | --- | --- | --- |
| 2026-11-10T02:20:32Z to 02:40:34Z | One scheduled poll skipped with no restart (`skipped_runs: 1`) | Open: the OpenClaw cron run history needs gateway credentials that the host shell does not have | Watch for a repeat; read the run history with the gateway token if it recurs |
