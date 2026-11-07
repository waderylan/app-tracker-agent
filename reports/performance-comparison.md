# Performance comparison

- Current NIM measurement: [November 7 repaired-source evaluation](nim-evaluation-2026-11-07.md), with complete development/final coverage, separate raw/application scores, recall, time/copy accuracy, latency, usage and case failures. Late extraction refusals and invitation recall still prevent acceptance. [Evaluation sequence](../EVALUATION.md). The November 5 three-model measurement below stays unchanged.

## Preserved November 5 measurement

- Partial synthetic component benchmark: Gemma and Jev complete; NIM stops at the owner request after provider refusals. P5-7 remains incomplete. This does not measure the deployed assistant. [Protocol](phase5-closeout.md).
- Revision: dda738f2e81e65897adb9b8826800dd2bcb80098. First invocation: 2026-11-06T02:20:18.094Z to 2026-11-06T03:01:34.111Z; native exit 4294967295 after owner stop. Jev completion: 2026-11-06T03:02:04.727Z to 2026-11-06T03:03:59.838Z; native exit 0.
- Dataset: 561 fresh test emails; 51 per class. Gemma completes 157 T1, 510 T2 and 51 T3 predictions. NIM attempts 157 T1 and 322 T2; 188 T2 and all 51 T3 remain unscored. Jev completes 510 T2. Threshold: 0.8.
- [Observed records](../evidence/routing/benchmark-test-observed.json): 1707/1946 unique predictions; 239 NIM predictions have no completed result. This derived record preserves both native invocations. [Validation](../evidence/checks/phase5-final-validation.json) checks checkpoints, recomputed scores and unchanged source/corpus hashes.
- Raw labels are model choices. Application outputs also include source guards and time parsing. Failed calls stay in the denominators. Earlier development scores use different methods or inputs; they are not before/after scores for this fresh set.

## Routing decisions

| Task | Route | Property | Required bar | Measured result | Bar |
| --- | --- | --- | --- | --- | --- |
| T1 triage | Gemma e4b | Unknown privacy class stays local | Job recall >=95%; non-job false positive <=3% | Job 106/106 (100.0%); non-job false positive 0.0% | PASS |
| T2 label/stage | NIM | Classification accuracy | Label >=90%; offer/rejection/invite recall >=95% | Label 76/322 (23.6%); offer 11.8%, rejection 0.0%, invite 7.8%; invite stage 4/51 (7.8%) | FAIL for label bars |
| T2 label/stage | Jev | Classification accuracy | Label >=90%; offer/rejection/invite recall >=95% | Label 478/510 (93.7%); offer 74.5%, rejection 76.5%, invite 90.2%; invite stage 45/51 (88.2%) | FAIL for label bars |
| T2 deadline | NIM | Source time extraction | Exact match >=90% | 18/110 (16.4%) | FAIL |
| T2 fallback | Gemma e4b | Cloud unavailability | Label >=80% | 477/510 (93.5%) | PASS |
| T3 extraction | Gemma e4b | Company, role, application date | Each field >=90% | company 51/51 (100.0%); role 49/51 (96.1%); applied_date 50/51 (98.0%) | PASS |

Jev remains disabled in production. NIM T1 is an offline comparison under the synthetic-data exception; undecided live mail stays local.

## Triage recall

| Model | Job correct | Non-job correct | Non-job false positive |
| --- | --- | --- | --- |
| gemma-e4b | 106/106 (100.0%) | 51/51 (100.0%) | 0.0% |
| nim | 87/106 (82.1%) | 51/51 (100.0%) | 0.0% |

## Model and application quality

| Model | Task | Application correct | Raw label correct | Raw label + stage correct | App label + stage correct | Failed calls |
| --- | --- | --- | --- | --- | --- | --- |
| gemma-e4b | T1 | 157/157 (100.0%) | Not applicable | Not applicable | Not applicable | 0 |
| gemma-e4b | T2 | 477/510 (93.5%) | 504/510 (98.8%) | 502/510 (98.4%) | 475/510 (93.1%) | 0 |
| gemma-e4b | T3 | 48/51 (94.1%) | Not applicable | Not applicable | Not applicable | 0 |
| nim | T1 | 138/157 (87.9%) | Not applicable | Not applicable | Not applicable | 0 |
| nim | T2 | 76/322 (23.6%) | 78/322 (24.2%) | 73/322 (22.7%) | 76/322 (23.6%) | 242 |
| jev | T2 | 478/510 (93.7%) | 508/510 (99.6%) | 507/510 (99.4%) | 477/510 (93.5%) | 0 |

Raw joint correctness also requires null stage for non-invites. Jev raw_value contains its client-produced decision; that client already normalizes non-invite stages to null. Label accuracy alone does not prove correct stages or times.

NIM has 238 HTTP 429 classification refusals. Among its 80 successful classification calls, raw labels are correct in 78 and application labels in 76. This conditional view does not replace the scored denominator of 322, and refusals do not reveal a model label.

## Per-class recall

| Class | Gemma raw / app | NIM raw / app | Jev raw / app |
| --- | --- | --- | --- |
| application_received | 48/51; 48/51 | 41/51; 41/51 | 50/51; 50/51 |
| outreach | 51/51; 51/51 | 9/51; 9/51 | 51/51; 51/51 |
| invite | 51/51; 46/51 | 4/51; 4/51 | 51/51; 46/51 |
| scheduling_update | 51/51; 51/51 | 5/51; 5/51 | 51/51; 51/51 |
| deadline_reminder | 51/51; 51/51 | 11/51; 11/51 | 51/51; 51/51 |
| offer | 51/51; 38/51 | 7/51; 6/51 | 51/51; 38/51 |
| rejection | 51/51; 39/51 | 1/16; 0/16 | 51/51; 39/51 |
| recruiting_event | 51/51; 51/51 | Not attempted | 51/51; 51/51 |
| info_request | 51/51; 51/51 | Not attempted | 51/51; 51/51 |
| other_job | 48/51; 51/51 | Not attempted | 50/51; 50/51 |

Each cell shows raw correct/attempted; application correct/attempted. Failed calls count as wrong. NIM rejection has only 16 attempts; three classes and extraction remain unattempted. No NIM held-out qualification is claimed.

## Invite stages

| Expected stage | Examples | Gemma correct | NIM correct | Jev correct |
| --- | --- | --- | --- | --- |
| recruiter_screen | 11 | 7 | 0 | 7 |
| technical | 22 | 19 | 2 | 20 |
| onsite | 8 | 8 | 1 | 8 |
| take_home | 3 | 3 | 1 | 3 |
| work_trial | 1 | 1 | 0 | 1 |
| oa | 5 | 5 | 0 | 5 |
| unknown | 1 | 1 | 0 | 1 |

## Time fields and source copying

| Model | Deadline | Event start | Event end | Copied emitted times | All app fields correct |
| --- | --- | --- | --- | --- | --- |
| gemma-e4b | 114/127 (89.8%) | 85/95 (89.5%) | 85/95 (89.5%) | 304/304 (100.0%) | 470/510 (92.2%) |
| nim | 18/110 (16.4%) | 8/95 (8.4%) | 8/95 (8.4%) | 34/36 (94.4%) | 75/322 (23.3%) |

- Time metrics grade only applicable active fields; source_truth preserves historical times. Jev returns no time fields.
- Copy compliance checks emitted strings only. Correct UTC can violate copying instructions, and application parsing can recover model mistakes. Missing outputs and failed calls remain visible in accuracy metrics.

## Direct-call latency and usage

| Model | Task | Row median / p95 ms | Attempt median / p95 ms | Attempts / failed | Attempt tokens in / out | Token coverage |
| --- | --- | --- | --- | --- | --- | --- |
| gemma-e4b | T1 | 558.2 / 747.2 | 557.0 / 746.2 | 157 / 0 | 36218 / 1438 | 157/157 |
| gemma-e4b | T2 | 1045.6 / 1699.8 | 1041.6 / 1694.1 | 510 / 0 | 435385 / 29426 | 510/510 |
| gemma-e4b | T3 | 1064.5 / 1128.5 | 1063.6 / 1127.1 | 51 / 0 | 10787 / 2330 | 51/51 |
| nim | T1 | 2203.7 / 2900.1 | 320.4 / 1140.5 | 157 / 0 | 39995 / 1797 | 157/157 |
| nim | T2 | 2203.6 / 3436.5 | 50.3 / 1316.9 | 324 / 244 | 70845 / 6431 | 82/324 |
| jev | T2 | 204.3 / 301.1 | 203.0 / 297.7 | 510 / 0 | 1128524 / 92111 | 510/510 |

Row time includes pacing and retries. Attempt time covers provider calls. Attempt token totals include measured rejected attempts; accepted-row usage remains separately in the scored JSON. Neither measures full assistant turns.

NIM T2 attempt latency is dominated by quick refusals, so its 50 ms median is not model inference speed. Its 80 successful attempts have median 816.1 ms and p95 2230.0 ms. Usage for refusals, timeouts and any unfinished request remains unmeasured.

## Jev calibration

| Confidence bin | Count | Mean stated | Observed raw joint accuracy |
| --- | --- | --- | --- |
| 0.5-0.6 | 1 | 51.0% | 0.0% |
| 0.6-0.7 | 2 | 62.5% | 50.0% |
| 0.7-0.8 | 1 | 76.0% | 0.0% |
| 0.8-0.9 | 9 | 84.9% | 100.0% |
| 0.9-1.0 | 497 | 99.4% | 100.0% |

- Overconfidence greater than 10 percentage points in a nonempty bin: yes.
- At frozen threshold 0.8: 506/510 decisions are retained; 4 fall below threshold and 0 fail.
- Development calibration and threshold remain unchanged. These test bins measure raw label/stage correctness; they do not guide retuning or enable production routing.

## Cost

| Model | List-price equivalent | Actual billed USD |
| --- | --- | --- |
| Gemma e4b | Local tokens and elapsed time only | Unmeasured |
| NIM | No published per-token price for the evaluated NVIDIA-hosted endpoint | Unmeasured |
| Jev | $0.047398 for measured usage at $0.042/million input and $0.000/million output tokens | Unmeasured |

- Missing billing is not $0. Jev rates come from the dated [official Gateway catalog](https://ai-gateway.vercel.sh/v1/models); [saved reference](../evidence/checks/phase5-price-reference.json). This equivalent has no invoice or cache adjustment.
- NVIDIA advertises a [free API endpoint](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b/build). That label does not measure this account bill; partner prices are not this endpoint price.
- OAuth tool turns, Gemma e2b/e4b agent turns and deployed hardware/cost measurements remain Phase 6 work.

## Failure evidence

- [Failure inventory](../evidence/routing/benchmark-test-failures.json): 358 affected model/task rows across 287 emails; expected, application and raw values with source references. It includes copy violations when application output is correct.
- [NIM unavailable inventory](../evidence/routing/benchmark-test-nim-unavailable.json) lists every refusal, timeout and unresolved prediction. Refusals reveal no label; unfinished work is explicitly unscored.
- [Attempts](../evidence/routing/benchmark-test-attempts.jsonl), [stopped-run checkpoints](../evidence/routing/benchmark-test.json.rows.jsonl) and [Jev checkpoints](../evidence/routing/benchmark-test-jev.json.rows.jsonl) preserve native evidence. The first invocation stops at owner request; the independent Jev invocation exits 0.
- [EVALUATION.md](../EVALUATION.md) records the development sequence. The original reused wording remains unqualified; this fresh corpus has its own review and frozen identity.
