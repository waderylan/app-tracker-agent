# NIM evaluation: November 7, 2026

- Phase 5 is complete by owner acceptance under [PRODUCT_SPEC L57](../docs/PRODUCT_SPEC.md#111-offline-benchmark). [Current evaluation](../EVALUATION.md). The measurements and original acceptance checks below stay unchanged.

- Both native runs complete at `ea04a09aa1b76453158cddf94f893d22d3d75c11`: 295/295 development predictions and 718/718 final-set predictions. Native exits: 0, 0. Coverage, checkpoints and frozen-file checks pass.
- Calls: one development HTTP 502 and seven final-set HTTP 429 refusals. One final classification hits a whitespace loop and succeeds on its existing format-repair retry. No classification remains failed. Failed calls remain in the denominators.
- Raw category accuracy: development 204/210 (97.1%); final set 475/510 (93.1%). Application category accuracy: development 204/210 (97.1%); final set 479/510 (93.9%).
- This measures NIM component tasks on previously used data. It does not retrain the model, qualify a new blind test, enable Jev, deploy changes or exercise the complete assistant. [EVALUATION.md](../EVALUATION.md) owns the sequence.

## Findings

- More calls succeed. Development category correctness rises from 195/210 to 204/210; eight previously failed category calls now return correct answers, and one readable mistake improves. Final raw category correctness rises from 454/510 to 475/510. The application score also benefits from repaired guards: yesterday's 429 becomes 456 when the same saved answers pass through repaired code; today's fresh score is 479. These effects are not interchangeable.
- Compare the same usable replies: development moves from 195/202 to 196/202; final-set correctness moves from 454/481 to 450/481. The final full-score gain comes from 25 previously failed cases now answered correctly, offset by four fewer correct decisions on the previously usable subset. Better response coverage does not establish better decisions on every category.
- The output repair works for the observed failure: one whitespace loop recovers. This run has no terminal cut-off answer. It does not prevent NVIDIA refusals: seven of the final 13 extraction calls fail, while six succeed. The first refusal is full-benchmark HTTP attempt 1,002, after three successful preflight calls. No response supplies quota/reset headers. The repeated near-1,000 boundary is evidence to retain, not proof of a daily cap or reset time.
- Some model decisions regress. Final information-request recall falls from 34/51 to 27/51; NIM calls 24 requests for information general job updates. Application-receipt recall falls from 51/51 to 50/51. Development screening falls from 62/64 to 61/64. Development extraction falls from 21/21 to 20/21 because of the HTTP 502, not a wrong returned extraction answer. Final deadline correctness falls from replayed 125/127 to 122/127.
- Model mistakes remain: six development job updates receive the wrong category; final NIM returns 35 wrong raw categories. Shared checks correct four and damage none, leaving 31 wrong application categories. Final screening misses 14 job emails; this is an offline comparison, not the production screening route. Of 44 returned final extraction answers, 42 have all fields correct; seven refused calls remain failures.
- Source-copy violations remain on 20/137 emitted development time fields and 23/311 final fields. The final copied-field count stays 288; its percentage rises because fewer fields are emitted. Correct application UTC values must not conceal missing or rewritten model time text.
- Final classification accuracy (93.9%), offers (51/51), rejections (51/51) and deadlines (96.1%) meet their numeric bars. Invitations (48/51, 94.1%) miss the required 95%. Passing these other measurements does not qualify the route or the exposed dataset.
- Jev stays disabled. Prior calibration remains the November 5 measurement: raw label/stage 507/510, with 506/510 retained at threshold 0.8 and all retained decisions correct; lower-confidence bins violate the overconfidence limit. Today's NIM-only run supplies no new Jev calibration or independent qualification. [Preserved Jev results](performance-comparison.md).

## Protocol

- Source matches repair `68cac8141b335bb0555072b116ce7084a09b9cc6`. The implementation checks already pass; unchanged tests are not repeated. Native CLI uses the actual phase2 adapter, models nim, threshold 0.8, strict compact JSON, temperature 0, thinking off, 1,200 output tokens, 60-second timeout and 2.2-second minimum request spacing. No settings change during inference.
- Requested primary: nvidia/nemotron-3.5-lightning-30b-a3b; configured HTTP-404 backup: nvidia/nemotron-3.5-super-vl-120b-a12b. Actual responding identities: nvidia/nemotron-3.5-lightning-30b-a3b.
- Development: 231 original emails, T1=64/T2=210/T3=21. Final set: 561 emails under simulator/data/qualification, T1=157/T2=510/T3=51. T1 screens job relevance; T2 returns category/stage/time; T3 extracts company, role and application date. Offline NIM screening uses the synthetic-data exception; private live screening remains local.
- Development window: 2026-11-07T18:16:03.921Z to 2026-11-07T18:27:46.430Z; final window: 2026-11-07T18:27:50.722Z to 2026-11-07T18:55:17.458Z, UTC. Node v22.23.2. A passive observer captures response statuses and allowlisted quota headers without changing requests or retries.
- Original results, paused attempts, expected answers and corpus stay intact. Each manifest contains source/corpus file hashes and selected-input hashes; native receipts retain the exact invocation and observer hash.

## Comparison with November 6

- Raw model labels compare directly on the same task IDs. Application guards and time parsing change in repair 68cac81. The replay column applies those repaired guards to yesterday's saved raw answers; it is not fresh inference. This separates application gains from today's model answers. Earlier version-1 scoring remains a different method.

| Dataset / task | Previous raw or task accuracy | Previous native application | Previous application replay | Today raw or task accuracy | Today application | Today failed calls |
| --- | --- | --- | --- | --- | --- | --- |
| dev/T1 | 62/64 (96.9%) | 62/64 (96.9%) | 62/64 (96.9%) | 61/64 (95.3%) | 61/64 (95.3%) | 0 |
| dev/T2 | 195/210 (92.9%) | 195/210 (92.9%) | 195/210 (92.9%) | 204/210 (97.1%) | 204/210 (97.1%) | 0 |
| dev/T3 | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) | 20/21 (95.2%) | 20/21 (95.2%) | 1 |
| test/T1 | 134/157 (85.4%) | 134/157 (85.4%) | 134/157 (85.4%) | 143/157 (91.1%) | 143/157 (91.1%) | 0 |
| test/T2 | 454/510 (89.0%) | 429/510 (84.1%) | 456/510 (89.4%) | 475/510 (93.1%) | 479/510 (93.9%) | 0 |
| test/T3 | 5/51 (9.8%) | 5/51 (9.8%) | 5/51 (9.8%) | 42/51 (82.4%) | 42/51 (82.4%) | 7 |

- dev: usable category replies 210/210; raw accuracy among usable replies 204/210 (97.1%), previously 195/202 (96.5%). The usable subsets can differ; full denominators above remain authoritative. Application checks damage 0 raw-correct categories and repair 0 wrong ones.

### Development category recall

| True category | Previous raw | Today raw | Today application |
| --- | --- | --- | --- |
| application_received | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| outreach | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| invite | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| scheduling_update | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| deadline_reminder | 20/21 (95.2%) | 21/21 (100.0%) | 21/21 (100.0%) |
| offer | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| rejection | 15/21 (71.4%) | 21/21 (100.0%) | 21/21 (100.0%) |
| recruiting_event | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| info_request | 21/21 (100.0%) | 21/21 (100.0%) | 21/21 (100.0%) |
| other_job | 13/21 (61.9%) | 15/21 (71.4%) | 15/21 (71.4%) |

- test: usable category replies 510/510; raw accuracy among usable replies 475/510 (93.1%), previously 454/481 (94.4%). The usable subsets can differ; full denominators above remain authoritative. Application checks damage 0 raw-correct categories and repair 4 wrong ones.

### Final-set category recall

| True category | Previous raw | Today raw | Today application |
| --- | --- | --- | --- |
| application_received | 51/51 (100.0%) | 50/51 (98.0%) | 50/51 (98.0%) |
| outreach | 49/51 (96.1%) | 50/51 (98.0%) | 50/51 (98.0%) |
| invite | 47/51 (92.2%) | 48/51 (94.1%) | 48/51 (94.1%) |
| scheduling_update | 50/51 (98.0%) | 50/51 (98.0%) | 50/51 (98.0%) |
| deadline_reminder | 51/51 (100.0%) | 51/51 (100.0%) | 51/51 (100.0%) |
| offer | 51/51 (100.0%) | 51/51 (100.0%) | 51/51 (100.0%) |
| rejection | 45/51 (88.2%) | 51/51 (100.0%) | 51/51 (100.0%) |
| recruiting_event | 49/51 (96.1%) | 51/51 (100.0%) | 51/51 (100.0%) |
| info_request | 34/51 (66.7%) | 27/51 (52.9%) | 27/51 (52.9%) |
| other_job | 27/51 (52.9%) | 46/51 (90.2%) | 50/51 (98.0%) |

## Stage, time and extraction

- Application UTC values include independent source parsing. Correct UTC does not prove that the model copies or converts time correctly. Source-copy compliance counts emitted time fields only. Missing fields and failed calls are excluded from that copy denominator, but remain in applicable accuracy denominators.

| Dataset / metric | Previous application replay | Today |
| --- | --- | --- |
| dev/Invite stage | 21/21 (100.0%) | 21/21 (100.0%) |
| dev/Deadline | 54/55 (98.2%) | 55/55 (100.0%) |
| dev/Event start | 41/41 (100.0%) | 41/41 (100.0%) |
| dev/Event end | 41/41 (100.0%) | 41/41 (100.0%) |
| dev/All application classification fields | 195/210 (92.9%) | 204/210 (97.1%) |
| dev/Raw category + stage, including null on non-invites | 177/210 (84.3%) | 188/210 (89.5%) |
| dev/Emitted model times copied from source | 99/136 (72.8%) | 117/137 (85.4%) |
| dev/extraction company | 21/21 (100.0%) | 20/21 (95.2%) |
| dev/extraction role | 21/21 (100.0%) | 20/21 (95.2%) |
| dev/extraction applied_date | 21/21 (100.0%) | 20/21 (95.2%) |
| dev/screening recall job | 41/43 (95.3%) | 40/43 (93.0%) |
| dev/screening recall not_job | 21/21 (100.0%) | 21/21 (100.0%) |
| test/Invite stage | 47/51 (92.2%) | 48/51 (94.1%) |
| test/Deadline | 125/127 (98.4%) | 122/127 (96.1%) |
| test/Event start | 91/95 (95.8%) | 91/95 (95.8%) |
| test/Event end | 91/95 (95.8%) | 91/95 (95.8%) |
| test/All application classification fields | 451/510 (88.4%) | 474/510 (92.9%) |
| test/Raw category + stage, including null on non-invites | 412/510 (80.8%) | 433/510 (84.9%) |
| test/Emitted model times copied from source | 288/318 (90.6%) | 288/311 (92.6%) |
| test/extraction company | 5/51 (9.8%) | 43/51 (84.3%) |
| test/extraction role | 5/51 (9.8%) | 43/51 (84.3%) |
| test/extraction applied_date | 5/51 (9.8%) | 44/51 (86.3%) |
| test/screening recall job | 83/106 (78.3%) | 92/106 (86.8%) |
| test/screening recall not_job | 51/51 (100.0%) | 51/51 (100.0%) |

## Audited development cases

| Group | Raw category correct | All application fields correct |
| --- | --- | --- |
| Ten acknowledgement/absence replies | 10/10 | 10/10 |
| Five genuine offers | 5/5 | 5/5 |
| Two start/finish interviews | 2/2 | 2/2 |
| Work trial | 1/1 | 1/1 |
| Four ending-parser cases | 4/4 | 4/4 |
| Historical rejection | 1/1 | 1/1 |

- Each audited ID, source, expected output and old/new raw/application value is retained in the development comparison JSON.
- All five offers retain their deadlines; both start/finish interviews and the work trial retain the correct stage and endpoints. The two start/finish replies still convert all five emitted time fields into timestamps instead of copying the source text. The four ending/finishing cases retain both endpoints; this is the application parser repair already demonstrated by saved-answer replay, not a newly learned model skill.

## Latency, usage and failures

| Dataset / task | Row median / p95 ms | Successful attempt median / p95 ms | Attempts / failed | Usage-covered attempts | Input / output tokens |
| --- | --- | --- | --- | --- | --- |
| dev/T1 | 2,207 / 2,588 | 327 / 726 | 64 / 0 | 64/64 | 19687 / 536 |
| dev/T2 | 2,230 / 3,142 | 823 / 1,662 | 210 / 0 | 210/210 | 193507 / 10576 |
| dev/T3 | 2,244 / 3,123 | 824 / 2,173 | 21 / 1 | 20/21 | 5926 / 731 |
| test/T1 | 2,204 / 2,540 | 308 / 643 | 157 / 0 | 157/157 | 43920 / 1321 |
| test/T2 | 2,222 / 2,934 | 653 / 1,490 | 511 / 1 | 511/511 | 453699 / 25709 |
| test/T3 | 2,231 / 2,904 | 729 / 1,084 | 51 / 7 | 44/51 | 11601 / 1531 |

- Row latency includes pacing/retries; successful-attempt latency is separate from complete assistant response time. Usage includes recorded failed attempts when supplied. Missing usage and actual billing remain unmeasured, not $0.
- Native JSON retains its zero billing accumulator with `billing_measured: 0`; that is missing billing evidence, not a measured $0 charge.
- Provider failures: development 1, final set 7. Refused requests reveal no model label. HTTP observations retain any supplied rate/reset headers; no account limit or reset period is inferred from the calendar date alone.
- Refused final extraction IDs: `c24527581f0a9b74`, `cf77beff1f330dc2`, `ca74035dcf29d5d8`, `cae5a30adc4a6ef9`, `c0e3b1612c6cb7ae`, `cb6c04c4802f55f5`, `ca7e58c6a6d32e38`. The final failure inventory links each source and expected output. No replacement call is scored for these failures.
- Non-429 HTTP errors: `cc0865ba5f262572` (T3, HTTP 502). The existing client groups these under timeout. That label does not mean the request waits 60 seconds; exact attempt latency and HTTP status remain in the evidence.
- Jev is neither rerun nor enabled. Its prior calibration and routing gate remain unchanged. No three-model qualifying record is manufactured from these NIM-only repeats.

## Evidence and qualification boundary

- [Preflight](../evidence/checks/nim-evaluation-2026-11-07-preflight.json), [complete validation](../evidence/checks/nim-evaluation-2026-11-07-validation.json), [actual Phase 5 gate](../evidence/checks/nim-evaluation-2026-11-07-phase5-gate.txt). The gate remains LOCAL_GATE=PASS, PHASE_GATE=BLOCKED, native exit 1: the original combined three-model record is partial. Separate NIM repeats do not replace it. All named gate files exist; file presence does not establish acceptance.
- dev: [native result](../evidence/routing/benchmark-dev-nim-2026-11-07.json), [checkpoint](../evidence/routing/benchmark-dev-nim-2026-11-07.json.rows.jsonl), [manifest](../evidence/routing/benchmark-dev-nim-2026-11-07-manifest.json), [native receipt](../evidence/routing/benchmark-dev-nim-2026-11-07-execution.json), [log](../evidence/routing/benchmark-dev-nim-2026-11-07-run.log), [HTTP observations](../evidence/routing/benchmark-dev-nim-2026-11-07-http.jsonl), [attempts](../evidence/routing/benchmark-dev-nim-2026-11-07-attempts.jsonl), [comparison](../evidence/routing/benchmark-dev-nim-2026-11-07-analysis.json), [case failure inventory](../evidence/routing/benchmark-dev-nim-2026-11-07-failures.json), [integrity check](../evidence/checks/nim-evaluation-2026-11-07-dev-integrity.json). The inventory contains 34 affected task rows across 34 emails.
- test: [native result](../evidence/routing/benchmark-test-nim-2026-11-07.json), [checkpoint](../evidence/routing/benchmark-test-nim-2026-11-07.json.rows.jsonl), [manifest](../evidence/routing/benchmark-test-nim-2026-11-07-manifest.json), [native receipt](../evidence/routing/benchmark-test-nim-2026-11-07-execution.json), [log](../evidence/routing/benchmark-test-nim-2026-11-07-run.log), [HTTP observations](../evidence/routing/benchmark-test-nim-2026-11-07-http.jsonl), [attempts](../evidence/routing/benchmark-test-nim-2026-11-07-attempts.jsonl), [comparison](../evidence/routing/benchmark-test-nim-2026-11-07-analysis.json), [case failure inventory](../evidence/routing/benchmark-test-nim-2026-11-07-failures.json), [integrity check](../evidence/checks/nim-evaluation-2026-11-07-test-integrity.json). The inventory contains 113 affected task rows across 105 emails.
- Original corpus wording remains reused and exposed. The separate final set has no detected cross-split wording overlap, but is already used and inspected. Today's results are repeat component measurements, not independent held-out qualification or proof of deployed behavior. Phase 6, account writes and deployment remain excluded.
