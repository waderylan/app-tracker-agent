# Phase 6 mini soak (one-day trial)

A one-day trial of the 48-hour run. It exercises the parts of the real run that can fail: repeated clean restarts, state recovery, polling, the morning briefing and evening recap, the cloud-to-laptop Gemma tunnel, the grader link and Google sign-in. It does not run the simulator's live drip, so the mailbox is quiet. The real window is defined in [PRODUCT_SPEC.md](../docs/PRODUCT_SPEC.md) section 12 and planned in [SCOPE.md](../SCOPE.md) Phase 6.

## Setup

| Item | Value |
| --- | --- |
| Soak start | 2026-11-10T00:10:00Z (2026-11-09 4:10 PM Pacific) |
| Planned length | About 18 hours, until about 2026-11-10T18:00Z |
| Running image | Branch `phase/6` at the commit named in [DEPLOYMENT.md](../docs/DEPLOYMENT.md); boot `b137961a`, healthy 2026-11-09T23:53:50Z, `grader_access_ready` reported |
| Laptop | Plugged in, awake, Ollama running `gemma4:e4b`, Tailscale connected; no VPN |
| Google sign-in | Pipeline and simulator renewed 2026-11-09 (22:57Z, 22:59Z); the renewal rule is in [DEPLOYMENT.md](../docs/DEPLOYMENT.md#google-sign-in) |
| Restarts | [planned-restart.ts](../deploy/local/planned-restart.ts) runs from scheduled prompts in the agent session at 17:22, 20:22, 23:22, 02:22, 05:22 and 08:52 Pacific (each can run up to 30 minutes late). The Windows task from [restart-schedule.ps1](../deploy/local/restart-schedule.ps1) is not installed: it persists on the laptop and needs the owner's explicit approval. Install it with the command in that file. |
| Check-ins | Every 2 hours from the same agent session |

## What each check-in measures

- [coverage.ts](../deploy/local/coverage.ts): poll summaries against the 10-minute cadence and every gap over 15 minutes, briefing and recap deliveries, boots, planned restarts, incident events and router lines.
- [preflight.ts](../deploy/local/preflight.ts): image pin, readiness, boot health, grader route and URL, the Gemma tunnel, laptop power, tailnet policy, poll auth flags, sign-in age and the routing log.
- Recovery: if the instance is stopped or unhealthy at a check-in, it is started again with the v2 request and the cause is recorded below.

## Pass criteria

1. Every planned restart passes: shutdown receipt and snapshot verified, new boot restores state, healthy within 12 minutes.
2. The Tailscale machine keeps the name `a3-agent` and its address across every restart; the grader URL answers 200 after each.
3. The 2026-11-10 07:30 Pacific briefing and the 2026-11-09 18:30 Pacific recap are delivered.
4. No unplanned boot, no poll gap over 15 minutes outside a restart, no `mail_auth_failure` or `calendar_source_failure`.
5. Every Gemma incident has a recorded cause and a recovery inside the 30-second supervisor limits or a logged repair.

## Check-in log

| UTC | Polls (actual / expected) | Gaps over 15 min | Boots / planned restarts | Incidents | Preflight | Anomalies and actions |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-11-09T23:57Z (baseline) | n/a | n/a | boot b137961a, 0 restarts | none | 11 of 11 PASS | Windows restart task not installed (needs owner approval); session-triggered restarts used |
| 2026-11-10T00:10Z | 1 of 1 since the 23:54Z boot (poll gaps before 23:54Z are the planned redeploy) | 0 | boot b137961a, 0 restarts | none | 11 of 11 PASS | Preflight and coverage looked for a UTC-dated journal file; files are Pacific-dated. Fixed in 103742e |
| 2026-11-10T00:47Z | 4 / 3 | 0 | boot b137961a, 0 restarts (first scheduled restart not yet due) | none | 11 of 11 PASS | None. Ollama up, laptop on AC, Tailscale connected, machine a3-agent |
| 2026-11-10T02:13Z (restart 1, 17:52 PT) | 12 / 12 | 1 (01:50:30Z to 02:05:55Z, the restart) | boot a1632fc4, 1 restart: PASS, stopped 01:52:36Z, start needed 2 attempts, healthy 02:04:52Z, state restored | none | 11 of 11 PASS | Shutdown receipt and snapshot complete. Machine a3-agent, 100.72.159.10, grader URL 200. First poll after boot 02:05:55Z, no auth flags |

## Findings

None recorded yet.
