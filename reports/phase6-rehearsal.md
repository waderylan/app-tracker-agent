# Phase 6 rehearsal (seeded history and live simulator drip)

A rehearsal of the 48-hour run on the real procedure: the simulator seeds the history, the cloud agent processes it, the simulator delivers live mail, and the agent restarts every 3 hours. It exercises everything that can fail in the real run: seeding and upload, ledger restore and duplicate prevention, polling of live mail, classification, alerts, the morning briefing and evening recap, the cloud-to-laptop Gemma tunnel, the grader link and Google sign-in. The decision (PRODUCT_SPEC L63) and the window definition are in [PRODUCT_SPEC.md](../docs/PRODUCT_SPEC.md) section 12; the plan is in [SCOPE.md](../SCOPE.md) Phase 6.

A passing rehearsal continues as the official window on the same placement, because mail seeded into the test inbox cannot be removed. A change to the image, models or configuration ends it, and the rerun seeds again at a new placement.

## Procedure

The commands are in [DEPLOYMENT.md](../docs/DEPLOYMENT.md#seed-and-run-a-window). Restarts run every 3 hours and check-ins every 2 hours from the agent session.

## Setup

| Item | Value |
| --- | --- |
| Showcase start (placement) | 2026-11-10T06:30:00Z (2026-11-09 10:30 PM Pacific) |
| Delivery | Test inbox `williamryan22usc@gmail.com` and the dedicated test calendar, imported by the simulator client; recruiter replies are not deliverable (the recipient account is not created) |
| Laptop | Plugged in, awake, Ollama running `gemma4:e4b`, Tailscale connected; no VPN |
| Google sign-in | Pipeline and simulator renewed 2026-11-09 (22:57Z, 22:59Z); the rule is in [DEPLOYMENT.md](../docs/DEPLOYMENT.md#google-sign-in) |
| Image | `ad4f8e8`, digest `sha256:2c0e1ea1484d`; boot `fa6b3534` healthy 2026-11-10T07:13Z; first successful poll 07:20Z |
| Live drip | `run-window.ts` started 2026-11-10T07:22Z; 25 showcase emails over 48 hours, the first at 07:30Z |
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
| 2026-11-10T08:55Z | 13 / 14 since 06:30Z | 1 (06:50:37Z to 07:20:27Z, the image update) | boot fa6b3534, 1 planned restart since 06:30Z (mail-cache-fix) | none | 11 of 11 PASS | 2 / 2 live emails (07:30Z invite, 08:30Z deadline reminder) | Ollama up, laptop on AC, machine a3-agent online, run-window.ts alive, live.log cursor current. The invite became an onsite stage change with a linked calendar event and no Telegram alert; the 08:30Z reminder sent a 72 h deadline alert. A health alert for three failed polls was sent at 06:50Z before the fix. No action |
| 2026-11-10T11:05Z (restart 2 of the rehearsal, 02:38 PT) | 25 / 27 since 06:30Z | 2 (06:50:37Z to 07:20:27Z image update; 10:30:18Z to 10:59:25Z restart) | boot 950fa7d6, 2 planned restarts since 06:30Z; rehearsal restart PASS, stopped 10:38:51Z, start needed 2 attempts, healthy 10:52:53Z, state restored | none | 11 of 11 PASS at 11:04Z; 10 of 11 at 10:53Z | 3 / 3 live emails (07:30Z, 08:30Z, 09:30Z), no alerts after 08:30Z | Shutdown snapshot complete. Ollama up, run-window.ts alive, no skipped runs. The tunnel inference check failed once right after the boot and passed two minutes later; the poll check passed after the 11:00Z poll. See Findings |
| 2026-11-10T12:55Z | 36 / 38 since 06:30Z | 2 (06:50:37Z to 07:20:27Z image update; 10:30:18Z to 10:59:25Z rehearsal restart); none since 10:59Z | boot 950fa7d6, 2 planned restarts since 06:30Z | none | 11 of 11 PASS | 6 / 6 live emails (07:30Z, 08:30Z, 09:30Z, 11:30Z, 11:43Z, 12:30Z) | Alerts since the last check-in: deadline and rejection at 11:30Z, action_needed at 12:30Z. Last poll 12:50Z, backlog 0, no skipped runs, flags only followup_recipient_blocked and temporal_review. Ollama up, laptop on AC, machine a3-agent online, run-window.ts alive. No action |
| 2026-11-10T14:55Z | 47 / 50 since 06:30Z | 3 (06:50:37Z to 07:20:27Z image update; 10:30:18Z to 10:59:25Z and 13:30:32Z to 13:59:06Z rehearsal restarts); none since 13:59Z | boot 4 since 06:30Z, 3 planned restarts; rehearsal restart at 13:38Z PASS, start needed 2 attempts, healthy 13:51:37Z, state restored | none | 11 of 11 PASS | 9 / 9 live emails (07:30Z, 08:30Z, 09:30Z, 11:30Z, 11:43Z, 12:30Z, 13:30Z, 13:46Z, 14:30Z) | Alerts since the last check-in: interview 13:00Z, offer 13:58Z, needs_review and action_needed 14:30Z. The 13:46Z email was delivered while the instance was stopped and processed at the 13:59Z poll. The 13:56Z preflight failed the poll check (no poll since 13:30Z) and passed after the 13:59Z poll. Last poll 14:50Z, backlog 0, no skipped runs. Ollama up, run-window.ts alive. Next: 07:30 PT briefing in the cloud. No action |
| 2026-11-10T17:05Z (restart 3 of the rehearsal, 08:38 PT) | 58 / 63 since 06:30Z | 4 (06:50:37Z to 07:20:27Z image update; 10:30:18Z to 10:59:25Z, 13:30:32Z to 13:59:06Z and 16:30:21Z to 17:00:27Z rehearsal restarts) | boot 5 since 06:30Z, 4 planned restarts; rehearsal restart at 16:38Z PASS, start needed 2 attempts, healthy 16:52:55Z, state restored | none | 11 of 11 PASS at 17:04Z; 10 of 11 at 16:54Z (no poll since 16:30Z) | 11 / 11 live emails (07:30Z through 16:30Z, hourly plus 11:43Z and 13:46Z) | 07:30 PT briefing sent at 15:30:04Z (message 151, NIM route). Alert since the last check-in: deadline 16:30Z. Backlog 0, no skipped runs. The 16:55Z `/stats` turn ran on local Gemma after a 403 from the primary model; finding rewritten. `jobs_stats` returned a per-record list that made Gemma hedge; fixed in `9abf395`, not deployed until the window ends. Ollama up, run-window.ts alive. No action |
| 2026-11-10T18:55Z | 69 / 74 since 06:30Z | 4, all planned (06:50:37Z to 07:20:27Z, 10:30:18Z to 10:59:25Z, 13:30:32Z to 13:59:06Z, 16:30:21Z to 17:00:27Z); none since 17:00Z | boot 5 since 06:30Z, 4 planned restarts; last at 16:38Z PASS | none | 11 of 11 PASS | 12 / 12 live emails (07:30Z through 17:05Z) | Alert since the last check-in: deadline 17:30Z. Last poll 18:50Z, backlog 0, no skipped runs, flags only followup_recipient_blocked and temporal_review. Ollama up, run-window.ts alive. Next restart due 19:38Z. No action |

## Findings

| UTC | Finding | Cause | Action |
| --- | --- | --- | --- |
| 2026-11-10T10:53Z | Preflight failed the cloud-to-laptop Gemma check right after the restart boot | Open: first answer after a boot is not complete within the check window; the same check passed about two minutes later | Run preflight after the next restart no sooner than five minutes after the healthy time |
| 2026-11-10T06:04Z to 07:13Z | Every poll ended `poll_failed` with `mail_source_failure`; `/stats` answered "unavailable" | The poll, the job tools, approvals and reports listed the whole inbox and fetched every message on each call. The seeded inbox of 470 messages exceeds Gmail's per-minute quota (403 `rateLimitExceeded`, reproduced at page 3 of the inbox listing) | Fixed in `512bbea`: metadata is read once and kept in `mail_seen` rows (PRODUCT_SPEC L64). The history was filled from the laptop; the first poll on the new image completed with no source failure |
| 2026-11-10T05:56Z | Preflight passed while three polls had failed | It took the latest poll summary by timestamp; the seed rows carry the replay time 06:29:59Z, later than the real polls. It also ignored `mail_source_failure` | Fixed in `512bbea`: future-dated rows are ignored and `mail_source_failure` fails the check |
| 2026-11-10T06:30Z | Live delivery stopped twice with "No pipeline health summary" | The journal copy replaced the mirrored file while the simulator read it | Fixed in `7feb0e5`: copies go through a staging folder and `run-window.ts` restarts the simulator after a failed exit |
| 2026-11-10T05:11Z to 05:44Z | Seeding stopped and stale locks blocked the rerun | The harness ended the seed process under memory pressure; its run lock and poll lock stayed held by the ended process | Closed unused Docker and Telegram Desktop (RAM 6.5 GB to 16 GB free); removed the two locks after confirming the process was gone |
| 2026-11-10T07:06Z | The restart kept the old container after an image update made while the instance was stopped | Documented platform behavior (DEPLOYMENT.md, Deploy a change, step 6) | The same update on the running instance applied the image; the running digest equals the intended one |
| 2026-11-10T06:29Z and 16:55Z | Agent chat turns end on local Gemma: each primary-model request returned 403 `reasoning_effort_not_allowed` ("This reasoning level isn't available for the selected model in your workspace"); the only two primary requests in the last 14 hours of logs both failed | Open: the request names `gpt-5.6-luna`, but the configuration declares `gpt-5.6-sol`; the source of `luna` and the allowed reasoning level are not established | After the window: set a lower `thinkingDefault` or turn the model `reasoning` flag off, or change the model id, rebuild, and test one turn. Details in DEPLOYMENT.md, Open issue: primary model rejected with 403 |
| 2026-11-10T02:20:32Z to 02:40:34Z | One scheduled poll skipped with no restart (`skipped_runs: 1`) | Open: the OpenClaw cron run history needs gateway credentials that the host shell does not have | Watch for a repeat; read the run history with the gateway token if it recurs |
