# Phase 6 live walkthrough

- Purpose: show the deployed assistant using dedicated Gmail, Calendar and Telegram accounts with fictional data. Record observed results under each item.
- Authorization: merge/push Phase 5, redeploy, run this walkthrough and its test-account writes. NIM benchmark retries, ClawHub publication and the official 48-hour run remain deferred. Email/calendar proposals still use the application's human approval gate.
- Evidence: evidence/checks/phase6-live-walkthrough.json. Credentials and private operational output stay outside shared evidence.
- Account scope: no additional accounts. The owner reports that the instructor has not decided how to handle a second Telegram account. Its refusal check is DEFERRED, not passed or waived. Approved email testing uses the existing dedicated Gmail account as recipient.

## Merge and push Phase 5

- Verify remote main and both worktrees; preserve newer work. Merge the Phase 5 closeout and push main.
- Result: PASS. Phase 5 and this checklist merge to main 22a5865; remote main matches. A separate phase/6 worktree starts from that revision. Earlier work remains intact.

## Verify and redeploy

- Inspect current image, health, credentials, Telegram and cloud-to-laptop Gemma access. Build the reviewed source, deploy its immutable image and verify the running digest.
- Result: PASS. Source a561e3b runs at the verified immutable image in docs/DEPLOYMENT.md. Startup OAuth, tool access and actual Gemma inference pass. Local plugin, image startup/snapshot/restore and recovery checks pass. The pre-deployment shutdown snapshot manifest checksum passes.

## Gemma reliability

- Fix the reported local-model outage; verify automatic connection repair and processing of queued private work.
- Result: two controlled outages queue private emails, restore traffic and finish the work locally; backlog returns to zero. Both fail supervisor confirmation. Logs identify a timing error: the supervisor checks before Tailscale finishes reconnecting, then mislabels that failure as inference. The repair now waits a bounded time before requiring an actual completed Gemma answer. Separate checks also prevent socket reuse and acceptance of incomplete/wrong-model replies. The third live fault test PASSES: the supervisor certifies a completed Gemma answer, the private email completes locally and backlog returns to zero. Repair takes 6.7 seconds once triggered. Evidence: evidence/checks/phase6-gemma-recovery.json; both earlier failures remain preserved.
- Laptop: plugged-in idle sleep changes from 60 minutes to never. Battery idle sleep remains 10 minutes; lid settings remain unchanged. This prevents plugged-in idle sleep from making Gemma unavailable.

## Real Gmail scenario

- Deliver a small fictional application receipt, interview invitation, deadline reminder, genuine offer, rejection and administrative acknowledgement. Inspect Gmail, Telegram and saved job records.
- Result: Google read access PASS. Three private recovery emails are imported and processed across the fault tests. Eight job-scenario messages and one no-attendee calendar fixture are now imported; production processing is running.

## Real Calendar scenario

- Read upcoming events; link an existing invitation; propose and approve one email-only invitation. Verify one event, then a reschedule or cancellation and updated answers.
- Result: pending.

## Approval controls

- Review a reply draft; prove no send before approval; approve one email to the designated test recipient. Verify a second allowed account cannot approve.
- Result: owner approval and test send pending. Second-account refusal DEFERRED under the account scope above; no additional account is created.

## Proactive delivery

- Deliver a briefing or recap through the deployed scheduler. Deliver a new time-sensitive test email and observe its alert. Save message/event IDs and log references.
- Result: pending.

## Controlled restart and duplicate prevention

- If the preceding checks permit it, restart once. Verify saved job information, restored credentials, messaging and local inference. Repeat processing and check for duplicate notifications/events.
- Result: pending.

## NIM availability and fallback

- Keep the large benchmark deferred. Record any refusal during this small live scenario; verify the intended local fallback and label blocked cloud-dependent checks.
- Result: pending.

## Review and handoff

- Record PASS/FAIL/BLOCKED for each behavior with evidence. Preserve failures. Update deployment documentation after verification. Do not start the official 48-hour window.
- Result: pending.
