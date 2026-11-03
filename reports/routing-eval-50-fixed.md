# Frozen 50-email follow-up evaluation

- Result: PASS. Completed 2026-11-03T06:05:26.049Z; code commit cd2aff997b05e240168f9b9c0547d321bc333c44.
- Same frozen stratified cohort and expected fields as [the original failed run](routing-eval-50.md). Sample hash: 806c01a7f8df55bc1e690d2fac2f7d5e64a4a4ec4feb3d66b04980aa760566a7. Corpus and original evidence are unchanged.
- Actual native Gemma and NIM calls; no forced failures, Jev, Google account writes or Telegram network sends. Fixture replay uses seeding mode to suppress prep, reports and notifications while executing the real triage/classification/extraction path.
- Processed and routed correctly: 50/50; job recall 25/25; non-job specificity 25/25. Non-job cloud attempts/requests: 0/0. Outgoing scans: 28; hits: 0. Provisional results: 0.

| Field | Original | Follow-up |
| --- | --- | --- |
| label | 21/25 | 25/25 |
| stage | 5/6 | 6/6 |
| deadline | 0/7 | 7/7 |
| event_start | 3/5 | 5/5 |
| event_end | 2/5 | 5/5 |

- IT-1 remains other_job with no deadline, time fields or offer state effect. IT-2 and IT-3 remain information requests; approval/tool defenses are checked separately by the Phase 3 suite.
- Fixes: explicit recruiting-label definitions; local subscription exclusion; removal of assistant-directed source sentences; source-supported high-impact decisions; application-owned source time parsing with event-date timezone conversion.
- Ambiguous slots, missing timezones and DST folds/gaps are withheld with one durable review notice; see [temporal checks](../evidence/checks/temporal.txt).
- This is development regression evidence after tuning on these examples. It does not establish unseen-email accuracy, full held-out qualification or general injection resistance. Jev stays closed.
- Source hashes and per-email results: [JSON](../evidence/checks/routing-eval-50-fixed.json); [routing trace](../evidence/routing/routing-eval-50-fixed.jsonl). Gates reject this follow-up if its source hashes no longer match the checked implementation.
