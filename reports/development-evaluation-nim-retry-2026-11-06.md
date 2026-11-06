# NIM development retry: November 6, 2026

- Status: native run complete; exit 0. Coverage and evidence checks pass: 295/295 unique predictions from 231 emails.
- Service: 8 failed calls: 0 HTTP 429 refusals, 1 timeouts, 7 cut-off answers and 0 other failures. Failed calls remain scored. 16 rejected or failed attempts occur across 303 attempts, including recovered retries.
- Quality: 195/210 (92.9%) raw classifications; 195/210 (92.9%) after application checks. 7 usable replies have the wrong category; the application changes 0 correct categories into wrong ones and corrects 0 wrong categories.
- Among complete classification replies, 195/202 (96.5%) are correct, versus 201/208 (96.6%) previously. This conditional accuracy excludes failed calls and does not replace the full score.
- This is a component benchmark. It does not test the deployed assistant, send email, write calendars or enable Jev. [EVALUATION.md](../EVALUATION.md) owns the evaluation sequence.

## What changes

- Overall classification falls from 201/210 to 195/210 as failed calls rise from two to eight. Among usable answers, accuracy is almost unchanged: 96.6% to 96.5%. Seven readable category mistakes remain in both runs.
- All ten acknowledgement/absence cases now pass, up from nine. The five genuine offers, both start/finish interviews and the work trial stay correct. Six rejection calls now cut off, including the historical-rejection case; one deadline-reminder call times out.
- Time copying worsens from 109/137 to 99/136. Thirteen computed timestamps represent the wrong instant; independent application parsing corrects them. The existing ending parser still loses both endpoints on four interviews. These are separate model/application problems.

## Frozen run

- Revision: `f74add61da4c9b11a8a969245a454b956eb9a3bb`. Window: 2026-11-06T17:54:33.113Z to 2026-11-06T18:11:00.153Z (UTC). Node v22.23.2.
- Corpus: `simulator/data`; split `dev`; NIM only. T1 screens job-related mail; T2 identifies category/stage/time; T3 extracts company, role and application date.
- Responding model identities: nvidia/nemotron-3.5-lightning-30b-a3b. Configured primary: nvidia/nemotron-3.5-lightning-30b-a3b; backup: nvidia/nemotron-3.5-super-vl-120b-a12b, eligible only after HTTP 404.
- Settings: strict JSON Schema, temperature 0, thinking disabled, 1,200 output tokens, 60-second timeout, 2.2-second minimum request spacing, existing bounded retries, threshold 0.8. Prompts, source, scorer, models, expected answers and corpus remain unchanged.
- [Manifest](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-manifest.json) records source/corpus file hashes and input identity. [Native receipt](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-execution.json), [log](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-run.log), [checkpoints](../evidence/routing/benchmark-dev-nim-retry-2026-11-06.json.rows.jsonl), [attempts](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-attempts.jsonl) and [integrity checks](../evidence/checks/nim-retry-2026-11-06-dev-integrity.json) preserve execution and coverage.

## Comparison

- Previous means the November 5 NIM format-fix follow-up on the same 295 task inputs. Both use version-2 scoring. The earlier original development headline uses different scoring; raw labels compare directly, historical application headlines do not.

| Metric | Previous | Today |
| --- | --- | --- |
| T1 screening | 62/64 (96.9%) | 62/64 (96.9%) |
| T2 raw category | 201/210 (95.7%) | 195/210 (92.9%) |
| T3 all extraction fields | 21/21 (100.0%) | 21/21 (100.0%) |
| Usable classification replies | 208/210 | 202/210 |
| Application category | 201/210 (95.7%) | 195/210 (92.9%) |
| All application classification fields | 197/210 (93.8%) | 191/210 (91.0%) |
| Raw category and stage | 184/210 (87.6%) | 177/210 (84.3%) |
| Invite stage | 21/21 (100.0%) | 21/21 (100.0%) |
| Deadline | 55/55 (100.0%) | 54/55 (98.2%) |
| Event start | 37/41 (90.2%) | 37/41 (90.2%) |
| Event end | 37/41 (90.2%) | 37/41 (90.2%) |
| Emitted times copied from source | 109/137 (79.6%) | 99/136 (72.8%) |

- Stage/time rows count applicable expected values. Source copying counts emitted time fields only; missing fields do not enter its denominator. Correct application UTC times do not prove that the model copies or converts time correctly. Raw category/stage also checks that non-invitations have no stage.

| True category | Previous raw recall | Today raw recall | Today application recall |
| --- | --- | --- | --- |
| application_received | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| outreach | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| invite | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| scheduling_update | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| deadline_reminder | 21/21 (100.0%) | 20/21 (95.2%) | 20/21 (95.2%) |
| offer | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| rejection | 21/21 (100.0%) | 15/21 (71.4%) | 15/21 (71.4%) |
| recruiting_event | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| info_request | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| other_job | 12/21 (57.1%) | 13/21 (61.9%) | 13/21 (61.9%) |

| Screening class | Today recall |
| --- | --- |
| job | 41/43 (95.3%) |
| not_job | 21/21 (100.0%) |

| Extraction field | Today correct |
| --- | --- |
| company | 21/21 (100.0%) |
| role | 21/21 (100.0%) |
| applied_date | 21/21 (100.0%) |

## Audited development cases

| Cases | Raw category correct | All application fields correct |
| --- | --- | --- |
| Acknowledgements / absence replies | 10/10 | 10/10 |
| Five genuine offers | 5/5 | 5/5 |
| Two start/finish interviews | 2/2 | 2/2 |
| Work trial | 1/1 | 1/1 |
| Four ending-parser cases | 4/4 | 0/4 |
| Historical rejection | 0/1 | 0/1 |

- The groups retain all ten acknowledgement/absence notices, five genuine offers, both start/finish emails, the work trial, four ending-parser cases and the historical rejection. The [case comparison](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-analysis.json) contains every ID, expected answer and both runs' raw/application outputs.

## Failures and limits

- [Failure inventory](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-failures.json): 50 affected task rows across 49 emails. Each includes the source file, expected answer, raw model answer, application answer and separate reasons. [Comparison](../evidence/routing/benchmark-dev-nim-retry-2026-11-06-analysis.json) records category improvements/regressions and latency/usage.
- Failed calls: `c9a79c61a6798a3b` (timeout), `c440425dc786a2bc` (invalid_json), `c32ade3d0dcee32d` (invalid_json), `c6ac79d6359780c1` (invalid_json), `c4c5e7f6b38c8c8b` (invalid_json), `ca116ab675b4d968` (invalid_json), `c08bed32247b78b3` (invalid_json), `cd9966243b19ffe2` (invalid_json). No account limit or reset time is exposed by the preflight; service success does not establish unlimited quota.
- 7 calls return incomplete answers after reaching the application's unchanged 1,200-token allowance on every attempt. Captured completion reasons establish the cutoff; rejected reply text is not retained, so why those answers grow that long remains unmeasured. Timeouts and wrong readable answers are separate.
- Application errors and model errors remain separate. Existing source checks can discard valid category wording; the existing ending parser can lose interview endpoints. No repair or rescoring occurs during this measurement.

| Task | Row median / p95 ms | Successful attempt median / p95 ms | Attempts / failed | Usage-covered attempts | Input / output tokens |
| --- | --- | --- | --- | --- | --- |
| T1 | 2,203 / 2,585 | 345 / 748 | 64 / 0 | 64/64 | 18087 / 727 |
| T2 | 2,232 / 14,385 | 910 / 2,633 | 218 / 16 | 217/218 | 194393 / 29339 |
| T3 | 2,249 / 2,552 | 706 / 1,007 | 21 / 0 | 21/21 | 5690 / 895 |

- Recorded usage totals 218170 input and 30961 output tokens across 302/303 attempts. Missing usage is unmeasured. Actual billing is unmeasured, not $0. Row latency includes pacing/retries; attempt latency is separate.
- Gemma and Jev are not rerun. This does not update Jev calibration or production eligibility.
- Reused wording in the original corpus still prevents independent held-out qualification. Development results do not establish final-set or deployed performance.
- Previous evaluation/audit evidence remains intact. No model download, deployment, account write, merge or push occurs.
