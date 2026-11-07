# Phase 6 live walkthrough

- Current deployment: [DEPLOYMENT.md](../docs/DEPLOYMENT.md). The November 7 rollout includes the merged Phase 5 repairs. The scenarios below retain their November 5 outcomes.

- Date: November 5, 2026, Pacific. Real dedicated Gmail, Calendar and Telegram accounts; fictional messages. Repairs occur during this walkthrough. This is not a frozen benchmark or the official 48-hour run.
- [Evidence index](../evidence/checks/phase6-live-walkthrough.json). Private credentials and operational output remain excluded.
- Additional accounts: DEFERRED. Rylan Wade reports that the instructor has not decided how to handle a second Telegram account. Its refusal check is neither passed nor waived. The email recipient is the existing dedicated test Gmail account.

## Merge and push Phase 5

- Merge the closeout; preserve previous work.
- PASS. Main 22a5865 includes the closeout and checklist saved before execution. Work continues in its own phase/6 worktree. Later fixes also merge and push; previous evaluations remain intact.

## Verify and redeploy

- Inspect live state; deploy and verify the actual image.
- PASS. Running source, image, boot and operating commands are in [DEPLOYMENT.md](../docs/DEPLOYMENT.md). Startup OAuth, eleven allowed tools, Gemma inference, public readiness and WebSocket checks pass.

## Gemma reliability

- Repair the outage and verify queued private work.
- PASS. The old image lacks automatic connection repair. Plugged-in idle sleep is also enabled. During repair, an immediate check runs before Tailscale reconnects and falsely reports inference failure. The fix waits for connectivity, requires a completed answer from the exact model and uses a fresh connection. Plugged-in idle sleep is disabled.
- The third fault test confirms automatic repair in 6.7 seconds once triggered. An operator-invoked production poll completes the queued private email locally; backlog returns to zero and no NIM/Jev route occurs. [Passing test](../evidence/checks/phase6-gemma-recovery.json); both failed confirmations remain preserved. Past notices do not establish every historical outage's cause.
- Real Gemma agent selection also excludes its configured fallback from the allowed-model catalog. The corrected catalog and validation resolve that error. Actual jobs/calendar tool calls and Telegram replies pass; served context is 29,000 and thinking is off. Laptop battery sleep remains ten minutes; lid behavior is unchanged.

## Real Gmail scenario

- Process receipts, invitations, a reminder, offer, rejection and acknowledgement.
- PARTIAL. The selected models label all eight correctly: five NIM replies and three Gemma fallbacks. The application saves seven correctly. Its narrow offer check misses “is offering you,” removes the offer and clears its decision deadline. This reproduces the Phase 5 application error.
- Application recall: receipts 2/2; invitations 2/2; reminder 1/1; offer 0/1; rejection 1/1; acknowledgement 1/1. Both technical stages match. All six non-null raw time fields copy source text; the application retains five and loses the offer deadline. These small authored cases provide no independent accuracy qualification.
- [Cases, raw answers and saved outputs](../evidence/checks/phase6-gmail-calendar.json). Three private fault-test messages also complete locally.

## Real Calendar scenario

- Link an existing event; approve an email-only invitation; move the existing fixture.
- PASS. A replacement scheduling email supersedes the elapsed test slot. Human approval creates one Mossfen event for November 6, 10:00–10:30 Pacific, without attendees. The operator moves the existing Willowquay fixture to 11:00–11:30. Job and Calendar tools agree after the next poll; the original journal history remains unchanged. [Readback](../evidence/checks/phase6-approved-state.json).

## Approval controls

- Verify no write before approval and one approved test send.
- PASS for the owner. Native /approve intercepts the original commands. Project /jobapprove and /jobreject avoid that collision. Human commands send gpex3y and create p3x25k. Google confirms one message with the reviewed body, subject and recipient, and one event at the approved times. Second-account refusal remains DEFERRED. [Actual writes](../evidence/checks/phase6-human-approved-writes.json).

## Proactive delivery

- Check a fresh automatic alert and daily report scheduling.
- PASS: the next automatic poll delivers information-request alert 102, confirmed by the owner. Initial interview/rejection alerts come from an operator-invoked production poll.
- Fresh daily report delivery on the new image is DEFERRED to its next slot. November 5 briefing/recap markers already exist from the earlier image. A real scheduler invocation outside the slot skips delivery; no clock change or resend bypass occurs.

## Controlled restart and duplicate prevention

- Verify shutdown, restore, credentials, local inference and repeat processing.
- PASS through v2 start. Stop returns native 0; receipt and database checksums pass. CLI start returns native 0 while the instance stays stopped; that failed attempt remains preserved. The documented v2 start restores the same image and snapshot. Saved jobs, consumed approvals, source reads, OAuth, Gemma and Telegram pass. Repeated processing creates no duplicate test event or alert; Gmail still contains one sent test message. [Restart evidence](../evidence/persistence/phase6-restart.json).

## NIM availability and fallback

- Record failures; keep the large benchmark deferred.
- PARTIAL. The routing window records 23 successful NIM attempts, nine HTTP 429 refusals and one unfinished JSON reply. Refused classifications fall back locally. Exact provider quota/reset remains unmeasured.
- Willowquay prep becomes cached. Mossfen prep remains absent; final search logs contain blocked queries. This is separate from Gemma connectivity. The blocked query text is not retained.
- Jev remains disabled; this run adds no Jev calibration. Billing is unmeasured. [Attempts, usage and source references](../evidence/routing/phase6-provider-results.json), [CSV](../evidence/routing/phase6-failed-attempts.csv).

| Successful pipeline calls | Median / p95 | Known input / output tokens |
| --- | --- | --- |
| Gemma | 0.717 / 24.548 s | 5,634 / 596; three failed calls lack usage |
| NIM | 0.663 / 1.567 s | 16,878 / 2,331; nine refusals lack usage |

- Routing window: 03:58:41–07:15:29 UTC. Token sums include any measured rejected reply. Agent turns and startup/repair probes are separate.
- Agent wall times: OpenAI jobs/calendar 101.9 s; Gemma jobs 108.2 s; Gemma Calendar 25.3 s. These differ in task and use a resident model; no controlled cold/warm comparison occurs. [Usage and replies](../evidence/checks/phase6-agent-turns.json).
- The Gemma Calendar reply lists correct UTC times but calls November 6 “today” while Pacific is still November 5. That date wording remains wrong.

## Review and handoff

- Available checks finish; failures and deferred checks remain explicit. [Failure inventory](../evidence/checks/phase6-failure-inventory.json).
- Phase 6 remains in progress: account/security and cold/failover checks, full simulator seeding/upload, the restart schedule, ClawHub, soak, the 48-hour run, demo and packaging remain. NIM benchmark retries stay deferred. The offer check and date wording remain unresolved.
- Test messages and both Calendar fixtures remain for review. Their scheduled reminders remain active; full simulator seeding requires its separate preparation.
