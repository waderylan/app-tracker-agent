# NIM final-set retry: November 6, 2026

- Status: native run complete; exit 0. Coverage and evidence checks pass: 718/718 unique predictions from 561 emails.
- Service: 75 failed calls: 63 HTTP 429 refusals, 2 timeouts, 10 cut-off answers and 0 other failures. Failed calls remain scored. 107 rejected or failed attempts occur across 750 attempts, including recovered retries.
- Quality: 454/510 (89.0%) raw classifications; 429/510 (84.1%) after application checks. 27 usable replies have the wrong category; the application changes 27 correct categories into wrong ones and corrects 2 wrong categories.
- Among complete classification replies, 454/481 (94.4%) are correct, versus 78/80 (97.5%) previously. This conditional accuracy excludes failed calls and does not replace the full score.
- This is a component benchmark. It does not test the deployed assistant, send email, write calendars or enable Jev. [EVALUATION.md](../EVALUATION.md) owns the evaluation sequence.

## What works and what remains wrong

- NIM answers most of the run, then starts refusing requests again. The first HTTP 429 occurs at prediction 643, at 19:23:58.210 UTC. The run records 63 refusals through 19:26:39.260 UTC: 17 classification calls and 46 extraction calls. The exact enforced limit and reset time are unmeasured.
- This session records 1,001 inference attempts before the first refusal, including development, preflight and the paused attempt. This count suggests a usage limit; it does not establish the account's total usage or whether the provider limits requests, tokens or shared capacity. [Provider timeline](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-provider-reliability.json), [all refused IDs and expected answers](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-refusals.csv).
- The larger headline score mainly reflects more answered cases. On the same 80 classification cases that return usable answers yesterday, raw correctness stays 78/80 today; one of today's failures is included. Today's 454/481 conditional score uses a broader subset and is not a direct quality comparison with yesterday's 78/80.
- NIM misses 23 job-related emails during screening, up from 19. It also gives 27 readable wrong categories. All 51 genuine offers receive the correct raw category; application text checks discard 13 of those correct decisions. Across categories, those checks damage 27 correct labels and repair two wrong labels.
- Only five extraction calls return answers; all five are correct. The other 46 are refused. A 5/51 extraction score therefore measures missing service responses, not 46 wrong company/role/date answers.
- Both runs finish, but NIM remains unreliable for sustained calls and the application still mishandles valid email wording. No fix pass follows this measurement.

## Free-tier limit research

- Account plan: free NVIDIA NIM, confirmed by the owner. Research date: November 6, 2026. No new inference occurs for this research.
- Published ceiling: up to **40 requests per minute** for personal free-tier accounts. Enforcement can be lower depending on the model and shared demand. [NVIDIA moderator guidance](https://forums.developer.nvidia.com/t/request-for-nvidia-nim-api-rate-limit-increase-40-200-rpm/369798), [free-tier notice](https://forums.developer.nvidia.com/t/api-rate-limit-increase-is-not-granted-by-requesting-it-here/368420).
- Daily wording: the [public catalog](https://build.nvidia.com/) embeds a `rateLimits.requestsPerDay` value of **10,000 requests per day** in its page data. This is generic UI copy, not an inspected account allowance. No account-specific daily cap, numeric hourly cap or reset time is confirmed. The observed 1,001-attempt boundary does not prove a 1,000-per-day limit.
- Our model has a separate availability warning: NVIDIA documents that shared demand for Nemotron 3.5 Lightning can cause HTTP 429/503 and timeouts. Thus a refusal can reflect model capacity even below a published request ceiling. [Official model-specific troubleshooting](https://docs.nvidia.com/aiq-blueprint/2.2.0/resources/troubleshooting.html#nemotron-hosted-endpoint-availability).
- The benchmark spaces requests 2.2 seconds apart, about 27 per minute. That setting alone cannot identify the cause: other callers may share the account, and model limits can be lower. The [NVIDIA FAQ](https://forums.developer.nvidia.com/t/nvidia-nim-faq/300317) directs users to the signed-in Build account menu for their limits; the public account page requires login and is not inspected here.
- [Research evidence](../evidence/checks/nim-retry-2026-11-06-free-tier-research.json) records source URLs, the public-page hash and the boundary between published wording and unverified account limits. Frozen evaluation evidence remains unchanged.

## Frozen run

- Revision: `f74add61da4c9b11a8a969245a454b956eb9a3bb`. Window: 2026-11-06T18:46:13.308Z to 2026-11-06T19:26:44.223Z (UTC). Node v22.23.2.
- Corpus: `simulator/data/qualification`; split `test`; NIM only. T1 screens job-related mail; T2 identifies category/stage/time; T3 extracts company, role and application date.
- Responding model identities: nvidia/nemotron-3.5-lightning-30b-a3b. Configured primary: nvidia/nemotron-3.5-lightning-30b-a3b; backup: nvidia/nemotron-3.5-super-vl-120b-a12b, eligible only after HTTP 404.
- Settings: strict JSON Schema, temperature 0, thinking disabled, 1,200 output tokens, 60-second timeout, 2.2-second minimum request spacing, existing bounded retries, threshold 0.8. Prompts, source, scorer, models, expected answers and corpus remain unchanged.
- [Manifest](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-manifest.json) records source/corpus file hashes and input identity. [Native receipt](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-execution.json), [log](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-run.log), [checkpoints](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed.json.rows.jsonl), [attempts](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-attempts.jsonl) and [integrity checks](../evidence/checks/nim-retry-2026-11-06-test-resumed-integrity.json) preserve execution and coverage.
- The owner pauses the first retry after 21 screening predictions, then resumes. The native CLI has no checkpoint continuation, so this fresh full run starts again. Its 718 predictions exclude the paused attempt; the [pause receipt](../evidence/routing/benchmark-test-nim-retry-2026-11-06-pause.json), original checkpoints and partial snapshot remain separate.

## Comparison

- Previous means yesterday's partial final-set run on the same frozen corpus. It contains 479/718 NIM predictions and no T3 result. Unequal denominators are shown explicitly; this retry does not replace any previous refusal or missing row.

| Metric | Previous | Today |
| --- | --- | --- |
| T1 screening | 138/157 (87.9%) | 134/157 (85.4%) |
| T2 raw category | 78/322 (24.2%) | 454/510 (89.0%) |
| T3 all extraction fields | unmeasured | 5/51 (9.8%) |
| Usable classification replies | 80/322 | 481/510 |
| Application category | 76/322 (23.6%) | 429/510 (84.1%) |
| All application classification fields | 75/322 (23.3%) | 423/510 (82.9%) |
| Raw category and stage | 73/322 (22.7%) | 412/510 (80.8%) |
| Invite stage | 4/51 (7.8%) | 43/51 (84.3%) |
| Deadline | 18/110 (16.4%) | 113/127 (89.0%) |
| Event start | 8/95 (8.4%) | 85/95 (89.5%) |
| Event end | 8/95 (8.4%) | 85/95 (89.5%) |
| Emitted times copied from source | 34/36 (94.4%) | 288/318 (90.6%) |

- Stage/time rows count applicable expected values. Source copying counts emitted time fields only; missing fields do not enter its denominator. Correct application UTC times do not prove that the model copies or converts time correctly. Raw category/stage also checks that non-invitations have no stage.

| True category | Previous raw recall | Today raw recall | Today application recall |
| --- | --- | --- | --- |
| application_received | 41/51 (80.4%) | 51/51 (100.0%) | 51/51 (100.0%) |
| outreach | 9/51 (17.6%) | 49/51 (96.1%) | 49/51 (96.1%) |
| invite | 4/51 (7.8%) | 47/51 (92.2%) | 43/51 (84.3%) |
| scheduling_update | 5/51 (9.8%) | 50/51 (98.0%) | 50/51 (98.0%) |
| deadline_reminder | 11/51 (21.6%) | 51/51 (100.0%) | 51/51 (100.0%) |
| offer | 7/51 (13.7%) | 51/51 (100.0%) | 38/51 (74.5%) |
| rejection | 1/16 (6.3%) | 45/51 (88.2%) | 35/51 (68.6%) |
| recruiting_event | unmeasured | 49/51 (96.1%) | 49/51 (96.1%) |
| info_request | unmeasured | 34/51 (66.7%) | 34/51 (66.7%) |
| other_job | unmeasured | 27/51 (52.9%) | 29/51 (56.9%) |

| Screening class | Today recall |
| --- | --- |
| job | 83/106 (78.3%) |
| not_job | 51/51 (100.0%) |

| Extraction field | Today correct |
| --- | --- |
| company | 5/51 (9.8%) |
| role | 5/51 (9.8%) |
| applied_date | 5/51 (9.8%) |

## Failures and limits

- [Failure inventory](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-failures.json): 204 affected task rows across 193 emails. Each includes the source file, expected answer, raw model answer, application answer and separate reasons. [Comparison](../evidence/routing/benchmark-test-nim-retry-2026-11-06-resumed-analysis.json) records category improvements/regressions and latency/usage.
- Failed calls: `cc5c887d5e5e1623` (invalid_json), `c0cc14fb0bd5e311` (timeout), `c1629d6f1ab4df2f` (timeout), `c33a3037c3bfb615` (invalid_json), `c8ccf3d80fe911be` (invalid_json), `cc837307e8df6333` (invalid_json), `cc39a1635b8eec5e` (invalid_json), `c8f75cfb55bdf6bc` (invalid_json), `cf898e43eb079275` (invalid_json), `cd4352858444d226` (invalid_json); remaining IDs are in the inventory. No account limit or reset time is exposed by the preflight; service success does not establish unlimited quota.
- 10 calls return incomplete answers after reaching the application's unchanged 1,200-token allowance on every attempt. Captured completion reasons establish the cutoff; rejected reply text is not retained, so why those answers grow that long remains unmeasured. Timeouts and wrong readable answers are separate.
- Application errors and model errors remain separate. Existing source checks can discard valid category wording; the existing ending parser can lose interview endpoints. No repair or rescoring occurs during this measurement.

| Task | Row median / p95 ms | Successful attempt median / p95 ms | Attempts / failed | Usage-covered attempts | Input / output tokens |
| --- | --- | --- | --- | --- | --- |
| T1 | 2,202 / 2,745 | 345 / 903 | 157 / 0 | 157/157 | 39995 / 1801 |
| T2 | 2,212 / 14,715 | 877 / 2,271 | 542 / 61 | 523/542 | 451097 / 77267 |
| T3 | 2,204 / 2,697 | 604 / 1,289 | 51 / 46 | 5/51 | 1197 / 211 |

- Recorded usage totals 492289 input and 79279 output tokens across 685/750 attempts. Missing usage is unmeasured. Actual billing is unmeasured, not $0. Row latency includes pacing/retries; attempt latency is separate.
- Gemma and Jev are not rerun. This does not update Jev calibration or production eligibility.
- This repeats an already-used final set without tuning. Its audit detects no shared development/test wording families; scenario facts remain reused and synthetic. It is not a newly unseen test. The original corpus's reused wording still prevents independent held-out qualification.
- Previous evaluation/audit evidence remains intact. No model download, deployment, account write, merge or push occurs.
