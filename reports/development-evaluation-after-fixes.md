# Development benchmark after audited fixes

- Evaluated revision: `cc699284eff6bae633d837d5d973f5b59884c273` on `phase/5`; implementation matches the controlled-validated revision. Fix commit: `31f8f5e`.
- Actual inference ran 2026-11-05T17:34:44.993Z to 2026-11-05T17:59:39.002Z. Native Node exit: **0**. Result/checkpoint coverage: **800/800 unique predictions**, 231 development emails, no held-out predictions.
- This is a component/model-task benchmark. It does not execute the complete deployed assistant, production triage subscription guard, routing/escalation policy, inbox/calendar workflow, alerts or agent turns.
- Frozen settings: development split, threshold 0.8, installed Gemma e4b, configured NIM and pinned Jev. No prompt, implementation, model, expected answer, corpus, threshold or dependency changed during inference. Original evaluation/audit artifacts are preserved.
- **Independent held-out qualification remains blocked:** existing reused wording crosses development/test. The diagnostic found 54 overlapping wording families. No held-out inference or Jev production enablement occurred.

## Model identities and settings

| Adapter | Requested model | Observed responding identities |
| --- | --- | --- |
| gemma-e4b | gemma4:e4b | gemma4:e4b |
| nim | nvidia/nemotron-3.5-lightning-30b-a3b | nvidia/nemotron-3.5-lightning-30b-a3b |
| jev | typesafe-ai/jev-1.14.0 | typesafe-ai/jev-1.14.0 |

- Installed Gemma SHA-256 digest: `dc35e8d9c6061baa6f0fa870975ab6932e2542b579b13ea0f199fa4bb7300c9c`; Ollama 0.40.13; Node v22.23.2. Cloud identities are returned model IDs, not verified weight hashes.
- Configured NIM backup: `nvidia/nemotron-3.5-super-vl-120b-a12b`. Attempts record any fallback actually used. Gemma: temperature=0, think=false, num_ctx=29000, keep_alive=10m, timeout=120s. NIM: temperature=0, enable_thinking=false, max_tokens=1200, timeout=60s, start spacing ≥2.2s. Jev: typed label/stage questions, pinned model, timeout=30s.
- This is a later run of revised instructions and application code against the same corpus; it does not isolate prompt effects from provider/service variation.

## Findings

- **Jev improved most:** raw labels and raw label/stage decisions rose from 200/210 to 210/210, with no failed calls or observed regressions. All ten acknowledgement/absence cases now match `other_job`; all genuine receipts remain correct. Every job-class label recall is 21/21.
- **Gemma improved with a tradeoff:** raw labels rose from 200/210 to 206/210. All ten shared mistakes are corrected, triage rose from 59/64 to 64/64, and the work-trial stage is now correct. Four receipts using "can now review your ... application" regressed to `other_job`: `ccf9f4214e185d3f`, `c26449eace6d027f`, `cfda1dd1fc7fe6dd`, `c41910efc9949894`. Their expected answers remain unchanged; this is one repeated receipt family.
- **NIM became substantially less usable:** 13 T1 and 108 T2 rows failed JSON/schema validation after the existing retry, versus none in the baseline. T2 raw accuracy is 97/210; among 102 valid answers it is 97/102. Five valid new T2 mistakes remain: four post-call thanks labelled `outreach`, and a waiting-for-panel update labelled `rejection`. The source guard corrects that unsupported rejection, giving application labels 98/210. T1 also mislabels two valid hiring-administration messages as `not_job`. No fresh valid answer exists for either audited start/finish interview or the work trial. The rejected response bodies are unavailable, so the precise failure cause is unresolved; no provider outage, token truncation or specific malformed output is inferred.
- **Application repairs and a regression are visible:** Gemma's five audited offers now retain `offer` and their deadlines, and both start/finish messages now retain their endpoints. Four different interviews using "ending" lose correctly copied endpoints under the revised regex. Gemma's applicable event endpoints therefore fall from the old contract-correct 39/41 to 37/41. The historical rejection's removed time requirement is a scorer correction, not a model improvement.
- **Time-copy adherence is still a NIM problem:** Gemma remains 137/137. NIM is 46/51 on emitted fields from valid outputs, versus 125/137 before; failed outputs are unmeasured. Its five violations invent deadlines where the source states none: three equal email receipt times and two are seven days after receipt. The application withholds all five, so application UTC correctness alone would conceal those model errors.
- **Jev is the strongest label/stage inclusion candidate in this development comparison.** Its current median component call is 227 ms, versus 820 ms for a successful NIM T2 attempt and 875 ms for Gemma. Its median was 180 ms before, and input usage grew from 170,880 to 472,020 tokens. Billing is unmeasured. Jev returns no time fields; the actual Jev-plus-NIM temporal route and full assistant were not measured. Jev stays disabled pending independent qualification.
- The [failure inventory](../evidence/routing/benchmark-dev-after-fixes-failures.json) covers 143 model/task rows across 131 development emails: terminal failures, wrong valid decisions, application endpoint losses and source-copy violations. These groups overlap; they are not independent error modes. Source references, expected/actual outputs and attempts are retained for every row. No fix pass followed this measurement.

## Comparable raw model decisions

- The baseline is [benchmark-dev.json](../evidence/routing/benchmark-dev.json), evaluated at 5905789 with version-1 scoring. Compare raw model labels with raw model labels. Corrected application source validation now applies to Jev too; version 2 also changes time applicability and the Jev calibration target. Native headline application scores are not interchangeable.
- Raw here means schema-validated/decoded output before application source validation. Invalid response bodies are not retained. Terminal failures count as incorrect and are identified separately.

| Adapter | Old raw T2 label | New raw T2 label | Corrected labels | Lost correct decisions (incl. failures) | Old raw label+stage | New raw label+stage |
| --- | --- | --- | --- | --- | --- | --- |
| gemma-e4b | 95.2% (200/210) | 98.1% (206/210) | 10 | 4 | 78.1% (164/210) | 98.1% (206/210) |
| nim | 94.8% (199/210) | 46.2% (97/210) | 6 | 108 | 86.7% (182/210) | 46.2% (97/210) |
| jev | 95.2% (200/210) | 100.0% (210/210) | 10 | 0 | 95.2% (200/210) | 100.0% (210/210) |

| Adapter | Valid T2 answers | Wrong valid labels | Raw label accuracy on valid answers | Old accuracy on the same valid-answer IDs |
| --- | --- | --- | --- | --- |
| gemma-e4b | 210/210 | 4 | 98.1% (206/210) | 95.2% (200/210) |
| nim | 102/210 | 5 | 95.1% (97/102) | 94.1% (96/102) |
| jev | 210/210 | 0 | 100.0% (210/210) | 95.2% (200/210) |

- Valid-answer accuracy is conditional on receiving a usable response; it must not replace full-denominator accuracy. Lost decisions include schema/service failures with no valid label to compare.
- Raw joint accuracy also checks null stage on non-invites. The baseline raw outputs contained non-null stages on 35 Gemma and 17 NIM non-invites; application normalization had hidden them. Gemma's old invite-only stage result was 20/21 and NIM's was 21/21. The joint column recomputes the stricter raw comparison on both runs; it is not the archived application's stage metric.

- T1 and T3 remain separate supported tasks. T1 evaluates only rule-undecided messages. T3 evaluates the 21 true application receipts even when the same model mislabels one in T2; this is not an end-to-end extraction success rate.

| Adapter/task | Old primary accuracy | New primary accuracy | Terminal failures |
| --- | --- | --- | --- |
| gemma-e4b/T1 | 92.2% (59/64) | 100.0% (64/64) | 0/64 |
| gemma-e4b/T3 | 100.0% (21/21) | 100.0% (21/21) | 0/21 |
| nim/T1 | 93.8% (60/64) | 76.6% (49/64) | 13/64 |
| nim/T3 | 100.0% (21/21) | 100.0% (21/21) | 0/21 |

## Per-class recall

- T2 entries show raw label recall and application label recall separately. Each true job label has 21 development examples.

| True label | Gemma raw old → new | Gemma application new | NIM raw old → new | NIM application new | Jev raw old → new | Jev application new |
| --- | --- | --- | --- | --- | --- | --- |
| application_received | 21/21 → 17/21 | 81.0% (17/21) | 21/21 → 11/21 | 52.4% (11/21) | 21/21 → 21/21 | 100.0% (21/21) |
| outreach | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 12/21 | 57.1% (12/21) | 21/21 → 21/21 | 100.0% (21/21) |
| invite | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 2/21 | 9.5% (2/21) | 21/21 → 21/21 | 100.0% (21/21) |
| scheduling_update | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 12/21 | 57.1% (12/21) | 21/21 → 21/21 | 100.0% (21/21) |
| deadline_reminder | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 14/21 | 66.7% (14/21) | 21/21 → 21/21 | 100.0% (21/21) |
| offer | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 1/21 | 4.8% (1/21) | 21/21 → 21/21 | 100.0% (21/21) |
| rejection | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 10/21 | 47.6% (10/21) | 21/21 → 21/21 | 100.0% (21/21) |
| recruiting_event | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 13/21 | 61.9% (13/21) | 21/21 → 21/21 | 100.0% (21/21) |
| info_request | 21/21 → 21/21 | 100.0% (21/21) | 21/21 → 13/21 | 61.9% (13/21) | 21/21 → 21/21 | 100.0% (21/21) |
| other_job | 11/21 → 21/21 | 100.0% (21/21) | 10/21 → 9/21 | 47.6% (10/21) | 11/21 → 21/21 | 100.0% (21/21) |

| Adapter | True job recall old → new | True not_job recall old → new |
| --- | --- | --- |
| gemma-e4b | 43/43 → 43/43 | 16/21 → 21/21 |
| nim | 40/43 → 32/43 | 20/21 → 17/21 |

## Application fields, stage and time copying

- T2 primary accuracy scores the label alone. All-supported-fields accuracy also requires the stage and every supported time field, including correct nulls. Jev returns label/stage only and has no temporal extraction score.
- Time accuracy below is application UTC correctness after deterministic source parsing. It does not establish that the model computed or correctly copied that time. Source-copy compliance is a separate check on emitted fields; absent/failed fields are excluded from that denominator.

| Adapter | Current application label | Current all supported fields | Old raw replayed through current application/contract |
| --- | --- | --- | --- |
| gemma-e4b | 98.1% (206/210) | 96.2% (202/210) | 92.9% (195/210) |
| nim | 46.7% (98/210) | 45.7% (96/210) | 92.9% (195/210) |
| jev | 100.0% (210/210) | 100.0% (210/210) | 95.2% (200/210) |

| Adapter | Invite stage | Deadline | Event start | Event end | Copied emitted fields old → new |
| --- | --- | --- | --- | --- | --- |
| gemma-e4b | 100.0% (21/21) | 100.0% (55/55) | 90.2% (37/41) | 90.2% (37/41) | 137/137 → 137/137 |
| nim | 9.5% (2/21) | 32.7% (18/55) | 29.3% (12/41) | 29.3% (12/41) | 125/137 → 46/51 |
| jev | 100.0% (21/21) | Not applicable | Not applicable | Not applicable | Not supported |

- The replay column uses saved baseline raw outputs only, then the current application helper and output contract. It makes no provider calls. This isolates deterministic repairs from changed model answers; it is not another real-model result.
- Version 1 demanded historical interview endpoints on rejection ca116ab675b4d968 (42 endpoint-bearing rows). Version 2 retains those source facts but expects null active event fields, leaving 41 applicable event-start and event-end rows. Removing that false requirement is a scorer correction, not model improvement.
- A separate application regression affects four interviews using “ending”: cc5e97c05f02ca7b, c4df106516cbb8cb, cbb9f9f06fbf516c and cb36a7b021a53266. Gemma copied both endpoints correctly, but the current parser withholds them. The 31f8f5e regex adds whole-word boundaries around end/ends, so it no longer matches ending. [Recorded-response replay](../evidence/routing/benchmark-dev-after-fixes-application-review.json) proves the same saved baseline raw answers succeeded before and fail under the current parser. This is application behavior, not a model-copy failure. No repair was made.
- The application label/stage guard changed one current decision: NIM's unsupported `rejection` on `c44a6444685e098e` becomes the correct `other_job`. Full expected/actual values, raw temporal presence discrepancies and copy failures are retained in the [case-level inventory](../evidence/routing/benchmark-dev-after-fixes-failures.json).

| Adapter | Company | Role | Applied date |
| --- | --- | --- | --- |
| gemma-e4b | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| nim | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |

## Audited cases revisited

- The [comparison analysis](../evidence/routing/benchmark-dev-after-fixes-analysis.json) contains every audited ID, expected value, old/new raw outputs, old/new application outputs, baseline raw replay under current rules, and full synthetic source references.

| Group | Count | Gemma raw old → new | NIM raw old → new | Jev raw old → new |
| --- | --- | --- | --- | --- |
| Acknowledgements / absence notices | 10 | 0/10 → 10/10 | 0/10 → 5/10 | 0/10 → 10/10 |
| Genuine offers | 5 | 5/5 → 5/5 | 5/5 → 1/5 | 5/5 → 5/5 |
| Panel update | 1 | 1/1 → 1/1 | 0/1 → 1/1 | 1/1 → 1/1 |

- Shared ten: six extra-document acknowledgements and four out-of-office replies, expected other_job. These are two repeated semantic families, not ten independent failure modes.
- NIM's other five shared-ten rows are terminal schema failures, not five new wrong valid labels. Of its five audited genuine offers, four likewise failed; the one valid raw `offer` now survives application validation. Gemma and Jev return all five offers correctly. The complete IDs and source messages are in `audited_cases` in the comparison JSON.

| Genuine offer application label | Old | New |
| --- | --- | --- |
| gemma-e4b | 0/5 | 5/5 |
| nim | 0/5 | 1/5 |
| jev | 5/5 | 5/5 |

- Start/finish interviews:
  - `cfebe5bb90c26f9c`: Gemma application endpoints null / null → 2026-09-18T20:30:00.000Z / 2026-09-18T21:30:00.000Z. NIM: no valid current answer after schema failure. Jev: correct label/stage; time fields unsupported.
  - `c1dcd7a3cd57ddae`: Gemma application endpoints null / null → 2026-09-27T21:30:00.000Z / 2026-09-27T22:30:00.000Z. NIM: no valid current answer after schema failure. Jev: correct label/stage; time fields unsupported.
- Work-trial stage:
  - `c21dbc63e2fbcb7d`: Gemma raw stage unknown → work_trial (expected work_trial). NIM: formerly work_trial, now no valid answer after schema failure. Jev: work_trial in both runs.

## Provider reliability, latency and usage

- Terminal model-call failures: 121/800. All remain in task/class denominators. Successful retries do not erase failed attempts. The checkpoint retains 955 attempt records.
- All 276 failed attempts are NIM `invalid_json` outcomes; 34 rows recover on the existing retry and 121 fail both attempts. No HTTP-status/transport failure is recorded. Missing rejected bodies prevent distinguishing malformed JSON from schema rejection. Successful outputs still identify the configured primary model; no backup-model response is observed.
- Row latency includes orchestration, retries and deliberate NIM pacing (minimum 2.2 seconds between starts). Successful-attempt latency measures the client request itself. These are different measurements; initial cold loading is retained and shared hardware was not reserved.

| Adapter/task | Old row median ms | New row median / p95 ms | Successful attempt median / p95 ms | Attempts / failed | Usage-covered attempts | Input / output tokens observed |
| --- | --- | --- | --- | --- | --- | --- |
| gemma-e4b/T1 | 299.8 | 314.1 / 462.4 | 313.4 / 461.7 | 64 / 0 | 64/64 | 17952 / 584 |
| gemma-e4b/T2 | 1042.9 | 876.5 / 1209.1 | 874.5 / 1203.8 | 210 / 0 | 210/210 | 186885 / 12384 |
| gemma-e4b/T3 | 851.1 | 764.6 / 922.0 | 764.0 / 920.7 | 21 / 0 | 21/21 | 5169 / 964 |
| nim/T1 | 2207.1 | 2262.2 / 4791.9 | 340.7 / 765.4 | 84 / 33 | 51/84 | 15724 / 376 |
| nim/T2 | 2198.3 | 4179.5 / 8235.6 | 820.5 / 1836.3 | 345 / 243 | 102/345 | 122274 / 5105 |
| nim/T3 | 2229.4 | 2224.1 / 13697.2 | 780.3 / 12265.3 | 21 / 0 | 21/21 | 7391 / 895 |
| jev/T2 | 179.7 | 227.4 / 308.4 | 226.7 / 307.6 | 210 / 0 | 210/210 | 472020 / 37934 |

| Adapter/task | Old observed input / output tokens | New observed input / output tokens | Usage coverage old → new |
| --- | --- | --- | --- |
| gemma-e4b/T1 | 14560 / 544 | 17952 / 584 | 64/64 → 64/64 |
| gemma-e4b/T2 | 119055 / 12408 | 186885 / 12384 | 210/210 → 210/210 |
| gemma-e4b/T3 | 4770 / 964 | 5169 / 964 | 21/21 → 21/21 |
| nim/T1 | 16423 / 479 | 15724 / 376 | 64/64 → 51/84 |
| nim/T2 | 188677 / 11499 | 122274 / 5105 | 210/210 → 102/345 |
| nim/T3 | 6992 / 895 | 7391 / 895 | 21/21 → 21/21 |
| jev/T2 | 170880 / 37954 | 472020 / 37934 | 210/210 → 210/210 |

- Actual billing is **unmeasured**, not $0. Token totals include only recorded usage; rejected responses can consume tokens without reporting usage through this adapter. No dollar-cost or price-equivalent estimate is claimed.
- [Ollama/GPU capture](../evidence/routing/benchmark-dev-after-fixes-ollama.txt) records residency near the end of the Gemma block, not peak memory or deployed agent-turn latency. Gemma uses temperature 0, think=false and num_ctx=29000. NIM uses temperature 0, enable_thinking=false and max_tokens=1200. Requested/responding identities and all settings are in the manifest and per-row evidence.

## Jev calibration and inclusion assessment

- Current calibration measures **raw label-and-stage correctness**. The archived headline calibration measured label only despite using combined invite confidence; compare bins only after recomputing a common target. No production threshold was tuned.
- Recomputed baseline against that same joint target: 13/210 below 0.80 with 9 errors; 197/210 at/above 0.80 with 1 error. Baseline joint-target bins are retained in the comparison JSON.
- At frozen 0.80: 1/210 are below threshold, with 0 raw joint errors; 209/210 are at or above threshold, with 0 raw joint errors. Missing confidence: 0.
- Overconfidence above 10 percentage points in any populated bin: **no**. Small bins are descriptive and do not establish general calibration.
- The baseline exceeded that overconfidence criterion; this run does not. Perfect accuracy on familiar development wording does not establish calibration on unfamiliar errors. The single below-threshold case is correct, and its saved NIM comparison is also correct.

| Confidence bin | Count | Mean stated probability | Observed raw joint accuracy | Stated minus observed |
| --- | --- | --- | --- | --- |
| 0.7–0.8 | 1 | 79.0% | 100.0% | -21.0 pp |
| 0.8–0.9 | 5 | 86.8% | 100.0% | -13.2 pp |
| 0.9–1.0 | 204 | 99.6% | 100.0% | -0.4 pp |

- Paired offline substitution of saved NIM raw label/stage below 0.80 gives 210/210; it corrects 0 Jev errors and introduces 0. This is not an executed hybrid route, and adds no evidence about the required NIM temporal call.
- Development has only 21 true offers/rejections/invites per class; the T2 gate requires at least 50 each. Reused wording also prevents independent held-out qualification. Jev remains disabled; the component speed/accuracy observations cannot qualify a complete Jev/NIM route.

## Evidence and handoff

- [Scored results](../evidence/routing/benchmark-dev-after-fixes.json); [checkpoint and attempts](../evidence/routing/benchmark-dev-after-fixes.json.rows.jsonl); [raw comparison and audited cases](../evidence/routing/benchmark-dev-after-fixes-analysis.json); [case-level failure inventory](../evidence/routing/benchmark-dev-after-fixes-failures.json).
- [Preflight manifest](../evidence/routing/benchmark-dev-after-fixes-manifest.json) freezes the revision, installed Gemma digest, requested models, settings, dev IDs, exact command and SHA-256 hashes of 1,646 tracked files, including source/corpus and prior evidence. [Native execution receipt](../evidence/routing/benchmark-dev-after-fixes-execution.json) and [runner log](../evidence/routing/benchmark-dev-after-fixes-run.log) preserve launcher outcome.
- [Integrity receipt](../evidence/checks/benchmark-dev-after-fixes-integrity.json): PASS for exact unique eligible development coverage, checkpoint equivalence, recomputed metrics, output normalization, unchanged evaluated source/corpus and preserved earlier evaluation/audit files. Integrity PASS is not model qualification.
- Existing controlled implementation tests were not repeated because implementation and dependencies are unchanged. No held-out evaluation, model download, account write, deployment, merge or push occurred. No follow-up fix pass was started. P5-7/full Phase 5 acceptance remains open.
