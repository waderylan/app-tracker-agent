# Phase 6 one-day rehearsal: summary and handoff

Handoff for the agent that runs the 48-hour window. The check-in log and findings are in [phase6-rehearsal.md](phase6-rehearsal.md); operating commands are in [DEPLOYMENT.md](../docs/DEPLOYMENT.md); the plan is in [SCOPE.md](../SCOPE.md) Phase 6 (run order steps 6 to 10, item P6-15).

## Result

- The rehearsal ran from 2026-11-10T06:30Z (placement) to 19:27Z, about 13 of the planned 24 hours. The owner ended it early because the laptop leaves the network.
- It does not continue as the window: P6-15 changes the image and configuration, which ends a rehearsal (L63). The window seeds again at a new placement.
- The cloud agent, bucket state, grader link, restart procedure and monitoring tools worked. Two defects remain: the primary model returns 403 on every agent chat turn, and `jobs_stats` returned a 111-record dump (fixed in `9abf395`, not deployed).

## What it measured (06:30Z to 19:27Z)

| Measure | Result |
| --- | --- |
| Polls | 72 of 77 expected; 4 gaps over 15 minutes, all planned (one image update, three rehearsal restarts) |
| Last poll | 19:20Z, backlog 0, no skipped runs, flags only `followup_recipient_blocked` and `temporal_review` |
| Boots | 5, of which 4 planned; each rehearsal restart PASS, start needed 2 attempts, healthy in 13 to 15 minutes, state restored |
| Live mail | 12 delivered, 12 distinct emails processed, none duplicated, none missed |
| Alerts | 12 sent: deadline 4, needs_review 2, action_needed 2, interview 1, offer 1, rejection 1, health 1 (the health alert is the failed polls before the fix) |
| Briefing | 07:30 PT sent at 15:30:04Z, NIM route |
| Preflight | 11 of 11 PASS at 19:27Z |
| Incidents | none after the fixes below |

Not verified: the 18:30 PT recap (due 02:30Z, after the rehearsal stopped), duplicate drafts or proposals for seeded mail beyond the processed count, and any chat turn answered by the primary model.

## Fixed during the rehearsal

| Problem | Fix | Commit |
| --- | --- | --- |
| Seeding stopped on Gmail and Calendar errors and a failed seed poll looked empty | Retries in the seeding pipeline; the seed validates before it archives or uploads; calendar update flags for gog 0.47 | `d6256ed`, `5f4bba0` |
| Every cloud poll, `/stats`, approvals and reports failed after seeding | Each call listed and fetched the whole 470-message inbox and hit Gmail's per-minute quota. Metadata is read once into `mail_seen` rows (PRODUCT_SPEC L64); only unseen mail is listed or fetched | `512bbea`, `89a7ea1` |
| Job list overflowed the local model's 29,000-token context | Lists are newest first, at most 25 (maximum 50), without record histories | `512bbea`, `ad4f8e8` |
| Preflight passed while polls were failing | Future-dated seed rows are ignored; `mail_source_failure` fails the check | `512bbea` |
| Live delivery exited with "No pipeline health summary" | Journal copy goes through a staging folder; `run-window.ts` restarts the simulator after a failed exit | `7feb0e5` |
| Preflight and coverage missed data after UTC midnight | Journal files are read by Pacific date | `103742e` |
| `jobs_stats` returned every record's stage list, and the model hedged | Record count and average hours per stage | `9abf395` (not deployed) |

Earlier Phase 6 fixes (Tailscale machine name, routing hooks, managed Serve, Google renewal, startup probe routing) are in the [WORK.md](../WORK.md) fix log, rows 1 to 18.

## Remaining

1. **P6-15, primary model 403.** Each primary-model request returns `403 reasoning_effort_not_allowed`, so chat turns run on local Gemma. The request names `gpt-5.6-luna` while the configuration declares `gpt-5.6-sol`; the source of `luna` is unknown. Candidate fixes and the log filter are in [DEPLOYMENT.md](../docs/DEPLOYMENT.md#open-issue-primary-model-rejected-with-403). Fix, rebuild, deploy with `9abf395`, run one agent turn on the primary model, save `evidence/checks/primary-model-turn.txt`.
2. **Chat end to end.** Run `/stats`, `/jobs` and `/brief` after the deploy through the grader chat page (needs the Chrome extension connected) or Telegram (owner).
3. **Recap and an event alert in the new window.** The 18:30 PT recap was not reached.
4. **Skipped poll.** One scheduled poll was skipped at 02:20Z with no restart; the cause is open (the cron run history needs the gateway password). Watch for a repeat.
5. **Cold cache.** An empty `mail_seen` cache makes the first poll list the whole inbox and fail on the quota. Seed with `seed-window.ts`, which fills it, and do not clear journals.
6. **Smaller items.** `skills/job-tracker/SKILL.md` does not mention `limit`; SCOPE.md statuses for P6-1, P6-2, P6-3 and P6-7 are not updated; attacks and approvals (P6-4, P6-5), README, AUDIT and performance report (P6-8) and the package (P6-12) are not started or finished.
7. **Owner items.** ClawHub (P6-6, by 11-15), `PROCESS_LOG.md`, Zoom video, 2SV off and test account password, Google consent clicks, Telegram login, Brightspace upload. Approval for the Windows restart task is undecided.

## State left

- The cloud instance keeps running image `sha256:2c0e1ea1484d` (source `ad4f8e8`), boot `10f386d8`.
- The live drip (`run-window.ts`) and the session restart and check-in schedules are stopped. No locks remain.
- Laptop offline: the cloud agent cannot reach Gemma, so local-routed requests are held and polls that need it fall back; the instance and the NIM route keep working.
- The test inbox holds the seeded history and the 12 live emails, and cannot be cleared. The next window needs a new `--showcase-start` placement (L63).
- Google sign-ins were renewed 2026-11-09 at 22:57Z (pipeline) and 22:59Z (simulator). Renew both before 2026-11-13T22:57Z and again before 11-17.
- Not committed on purpose: `evidence/48h-run/planned-restarts.jsonl`, `evidence/48h-run/preflight.txt`, `evidence/demo/local-tool-transcript.md` (test side effects).

## Order for the next agent

1. Read DEPLOYMENT.md, SCOPE.md Phase 6, this file. Check the laptop is on AC, awake, Ollama running, Tailscale connected; run `node deploy/local/preflight.ts`.
2. Renew Google sign-ins if older than 3 days (`deploy/local/renew-google.ts`; the owner clicks consent).
3. Do P6-15 and its chat checks; rebuild and deploy per DEPLOYMENT.md, Deploy a change (update the running instance, verify the digest through the v2 API).
4. Seed at a new placement (`deploy/local/seed-window.ts`), start `run-window.ts` with that `--showcase-start`, and start the 3-hour restarts. The window must start by Fri 2026-11-13 and last at least 48 hours.
5. Check in every 2 hours with `coverage.ts` and `preflight.ts`, and append rows to a copy of the rehearsal log. Run preflight no sooner than the first poll after a restart; it fails the poll check before that.
6. Verify the 07:30 PT briefing, the 18:30 PT recap and an event alert, then export (P6-7) and write the README, AUDIT and report (P6-8).

## Pitfalls

- Gmail's per-minute quota applies per user: never list or fetch the whole inbox in one call.
- An image update made while the instance is stopped keeps the old container; update the running instance and verify the digest.
- The first start request after a stop often returns 200 and does not boot; `planned-restart.ts` repeats it.
- Journals, ledger and routing files are named by Pacific date.
- Files are CRLF in the working tree; edit with line-ending-aware scripts.
- The harness ends background processes under memory pressure; close Docker and Telegram Desktop before seeding.
