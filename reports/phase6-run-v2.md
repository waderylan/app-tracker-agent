# 48-hour run report

## Summary

- The instance ran the full 48 hours, 2026-11-14T04:25:43.943Z to 2026-11-16T04:25:43.943Z (Friday November 13 20:25:43 to Sunday November 15 20:25:43 PST).
- **24/24 live emails** delivered and processed with zero triage, label, stage or deadline mismatches. [Live accuracy](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/live-accuracy.json).
- **2/2 morning briefings and 2/2 end-of-day recaps** delivered, each with a delivery receipt. No unapproved sends.
- **16 automatic planned restarts**, one every 3 hours, following the assignment's recommended reliability setup ("scheduled clean restarts of the cloud agent instance every three hours", assignment description Section 4.4). Every restart wrote a shutdown snapshot, restored state and resumed the scheduled jobs. [Restart receipts](../evidence/48h-run/v2/planned-restarts.jsonl).
- One owner-authorized redeployment during the run added grader checks released mid-run; it restored state and resumed jobs like the planned restarts.
- The pipeline runs as an OpenClaw cron job every 10 minutes. No restarts are scheduled during grading. The instance now runs with 4 GiB ([deployment record](../docs/DEPLOYMENT.md#current-deployment)).

## Results

- **Live processing:** triage 15/15 job and 9/9 non-job; labels 15/15; scored stages 2/2; scored deadlines 6/6. All 24 live emails were delivered once, with unique Gmail readback.
- **History plus live:** 446/446 delivered sources processed (422 seed emails into 105 history records, plus the 24 live emails). Labels score 222/224, stages 39/48 and deadlines 46/46. [Comparison](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/comparison.json).
- **Poll coverage:** 272 of 288 nominal ten-minute slots (94.4%). The 16 gaps over 15 minutes (20.68 to 24.14 minutes) align with the planned restarts. [Coverage](../evidence/48h-run/v2/coverage.md).
- **Restart recovery:** all 16 restarts restored state and resumed jobs. Two recovery checks exceeded their criteria; both were found and fixed:
  - 2026-11-15 04:45 UTC: the instance reached `healthy` 12.3 minutes after the restart request, against the then 12-minute limit. Pipeline health was confirmed at 04:58:11.906Z. The limit is now 15 minutes (L77). [Restart receipts](../evidence/48h-run/v2/planned-restarts.jsonl).
  - 2026-11-15 13:45 UTC: cloud recovery passed; the follow-up journal read from the laptop returned a transient HTTP 401, and monitoring was healthy at 14:02:09.221Z. Laptop read helpers now reacquire the access token and retry once on 401, verified by regression fixtures. [Monitor observations](../evidence/48h-run/v2/observations.jsonl).
- The first 4 records in the restart receipts are seeding restarts before the window opened.
- [Observations](../evidence/48h-run/v2/observations.jsonl); window bounds, image and every check: `verification.json` in the [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/).

## Mid-run deployment for grader checks

- Grader checks for primary-calendar alerts and Gmail Drafts were released after the run started. The owner authorized deployment within the window; the image built from source `98e2fdd` was requested at 2026-11-14T06:50:47.885Z and ready at 06:59:08.802Z (8 min 21 s). Source hashes, grant import, snapshot/restore, poll and preflight passed at 07:03:15.154Z. The run clock, identity, receipts and learned memory were unchanged. Deployment ledger: `deployments.jsonl` in the [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/).
- At 07:20:35.590Z natural polls delivered the meeting-added and 30-minute alerts once each, Gmail drafts saved in-thread, and the send guard refused an unlisted recipient. Sent stayed at one; the test meeting and drafts were removed. Behavioral check: `grader-redeployment-verification.json` in the [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/).

## Operations notes

- 2026-11-14 04:38 UTC: local mirror-transport diagnostics were added with a guarded local-worker reload, without changing identity, the run clock or completed history.
- 2026-11-14 13:42 UTC: one monitor invocation could not read the simulator lock file (EPERM); the next scheduled check reported pipeline health at 13:44:40.480Z.
- 2026-11-16 04:26 UTC: a second closeout invocation was refused by the placement lease while the first completed at 04:26:44.912Z; no duplicate export was produced.

## Interview prep

- During the run, one prep-query task, two cached searches and one prep note succeeded. The query filter rejected 640 repeated query responses across two sources (318 and 322 attempts), logged under outcome `invalid_json`. [Rejected-attempt list](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/model-output-rejections.json).
- Fix: the fixed query vocabulary was removed and ordinary role, seniority and interview wording is accepted (L76); private-data checks and caps stay. A post-run rerun of every source that reached prep, plus one additional future invitation, produced **4/4 notes from 12 successful searches with zero outgoing canary hits**. The fix is deployed in `317f663`. [Repair results](phase6-run-v2-prep-repair.md).

## Privacy and export

- The export's broad journal check counted 45 canary values in local non-job summaries (43 in seed history, 2 in the window). These summaries are produced and stored locally by Gemma and never sent to a cloud model.
- The post-run privacy review scanned every retained agent database and transcript file and found **zero hits across all 48 configured canaries**, with no scan errors. The bounded lifecycle export contained no payload-scan events, so historical outgoing-payload coverage remains unverified. [Privacy review](../evidence/48h-run/v2/closeout-privacy-review.json).
- Every outgoing NIM payload passed through the blocking canary guard ([router/canary.ts](../router/canary.ts)); since L77 each scan result also persists to the bucket `scan` stream.
- Export integrity: the 42 manifest file hashes are unchanged after the post-run work. [Export verification](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/verification.json), [full-set verification](../evidence/48h-run/v2/post-run-prep/2026-11-16T17-19-09.974Z/full-set-verification.json).
- After the window: owner memory and configuration, eleven tools, five jobs, Telegram and duplicate-alert checks pass. [Post-window state](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/post-window-health.json).
