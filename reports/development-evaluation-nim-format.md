# NIM development follow-up: answer format

- [EVALUATION.md](../EVALUATION.md) is the guide to the evaluation sequence: the original November 3 run, audited fixes, the November 5 second full evaluation and this NIM-only follow-up. This report owns the NIM diagnosis, shared-client fix and follow-up measurements.
- Scope: NIM T1–T3 on development only; 231 emails and 295 eligible model/task rows. The prior Gemma/Jev results remain separate. The held-out split, category rules, expected answers, corpus, threshold and unrelated parser behavior stay unchanged.
- Current status: the shared-client fix, controlled checks and NIM-only development follow-up are complete. The running cloud image is unchanged. Production source verification is not a deployment claim.

## Problem in plain English

- NIM often identifies the email correctly but puts the answer inside a copy of the answer template. For example, the reply contains an offer under `properties.label` instead of returning `label` directly. The program rejects that arrangement and the benchmark counts a failed call.
- Fix 31f8f5e expands the category instructions and changes the direct instruction "Return only the requested JSON" to "Follow the requested output schema." The client also places the schema in the written prompt while requesting arbitrary JSON. The provider accepts the template-shaped reply as valid JSON, but the application's stricter reader rejects it.
- The second full evaluation contains 13 NIM triage and 108 classification terminal failures. Its rejected bodies are unavailable, so no diagnosis assigns every historical failure individually. New isolated development probes reproduce answer-template confusion with valid category/time values, normal completion and room remaining in the output budget.

## Diagnosis and fix

- On four selected development cases with the same model, current instructions produce 0/4 usable answers; original instructions produce 4/4. Restoring only the old format sentence produces 2/4. Keeping the current category rules and enforcing the answer schema produces 4/4. These are diagnostic probes, not a new benchmark score.
- A separate controlled live request instructs the model to return one value while the required response format permits another. Arbitrary-JSON mode follows the written instruction; strict schema mode returns the permitted value. The primary endpoint enforces the format rather than merely accepting the parameter. [NVIDIA's documentation](https://docs.nvidia.com/nim/large-language-models/1.15.0/structured-generation.html) explains that arbitrary-JSON mode permits any valid JSON object.
- The fix lives in [router/clients.ts](../router/clients.ts), which both the benchmark adapter and production job factory use. Every NIM task sends its answer schema through strict `response_format.type=json_schema`, with the provider compatibility adjustment below. The written instruction requests answer fields directly and omits the inline schema copy. The task's category definitions and source rules remain intact.
- Local schema/date validation, redaction, bounded retries and HTTP-404 model backup remain active. A format error does not trigger a silent downgrade to arbitrary JSON or acceptance of a template-shaped answer.
- The production-schema preflight catches one provider limitation: `uniqueItems` on the search-query array receives HTTP 400. The wire schema omits only that unsupported array constraint. Local validation still requires distinct queries; the original task schema is unchanged. The failed first preflight remains recorded, and the corrected shared client requires a fresh preflight before the benchmark.
- Rejection records use fixed reason codes for unreadable response JSON/text, wrong answer shape, invalid dates or missing model identity. They retain available token usage and allowlisted completion reasons. They exclude raw replies, arbitrary returned keys, email content and credentials.

## Verification and measurements

- [Initial controlled verification](../evidence/checks/nim-format-local.txt) passes 57 checks. [Compatibility verification](../evidence/checks/nim-format-local-compatible.txt) adds the duplicate-query rejection check for 58 passing checks across router, task, time/source, privacy, Jev, benchmark, simulator integration, prep, follow-up and day-replay behavior. Seven focused format checks cover both the benchmark adapter and the actual production job factory, temporal/writing schemas, rejected template-shaped answers, safe failure reasons/usage, locally enforced query uniqueness and strict formatting on backup/error paths. Services in these checks are synthetic; they do not measure real-model accuracy or hosted health. Existing fixture evidence is restored byte-for-byte.
- The NIM-only follow-up below contains native exit, frozen revision/settings/source hashes, checkpoints/attempts, complete unique coverage, raw/application metrics, class/stage/time/copy results, latency/usage and a source-linked failure inventory.
- [Pinned production-runtime verification](../evidence/checks/nim-format-container.txt) passes 14 focused client/task checks under Node 24.22.1 in the cached image used by the Dockerfile. The current frozen source mounts read-only, networking is disabled and no image pull, rebuild or deployment occurs.
- Existing known issues remain in scope as measurements, not additional fixes: Gemma receipt decisions, the ending-parser regression, and NIM category/source-copy mistakes. This run does not enable Jev or qualify independent held-out behavior.

## NIM follow-up measurement

- Evaluated revision: `99bb774296a277d40487a8926505a54bd5c7881e`. Inference window: 2026-11-05T18:59:45.588Z to 2026-11-05T19:14:02.918Z. Native Node exit: **0**.
- Integrity: **PASS**, 295/295 unique NIM task rows from 231 development emails; T1=64, T2=210, T3=21. Checkpoints match the final record. No held-out model calls occur.
- Model identities: nvidia/nemotron-3.5-lightning-30b-a3b. Configured backup: nvidia/nemotron-3.5-super-vl-120b-a12b; actual attempts record any backup use.
- Frozen settings: temperature 0, thinking disabled, max_tokens 1200, timeout 60s, minimum NIM start spacing 2.2s, threshold 0.8. The response format is strict json_schema. Category instructions, source parser, scorer, corpus, answers, model and threshold match the second evaluation; only the shared NIM format handling and safe rejection diagnostics change.

## Findings in plain English

- **NIM returns usable answers again.** Raw classification labels recover from 97/210 in the second evaluation to 201/210 here; the first evaluation contains 199/210. Triage is 62/64 and extraction is 21/21. Terminal failures fall from 121/295 to 2/295. No attempt records an answer-shape mismatch in this follow-up.
- **The two remaining failed calls run out of output space.** All 11 rejected attempts reach the unchanged 1,200-token limit and record `finish_reason:length` plus `invalid_json_text`. Seven calls recover on the existing retry; `c0e9b7714ab9fb13` and `cd13549eedfb796e` fail both attempts. [Two fresh unchanged requests](../evidence/routing/benchmark-dev-nim-format-cutoff-recheck.json) subsequently return valid `other_job` answers, but both failed scored rows remain in the denominator. The record does not assign a cause to the unretained text or claim this intermittent failure is eliminated.
- **Category mistakes remain.** Seven valid replies label `other_job` messages as outreach or recruiting events; two hiring-administration messages receive the wrong triage result. Every other job-label class has 21/21 raw recall. The shared ten acknowledgement/absence cases improve from 0/10 in the first evaluation and 5/10 in the second to 9/10; the remaining case is a cut-off response.
- **All five audited offers, both start/finish interviews and the work trial now produce usable correct application decisions.** All 21 invite stages and 55 applicable deadlines are correct. The separate ending-parser regression still drops endpoints on four other interview messages, leaving 37/41 starts and 37/41 ends correct. This source parser is unchanged by the NIM fix.
- **Correct application times still conceal model mistakes.** Source-copy compliance is 109/137, below the first evaluation's 125/137. NIM computes 28 timestamps instead of copying the source wording; five represent the wrong instant. The application's independent source parsing recovers those five. It also removes 17 non-invite raw stages. Raw joint label/stage correctness is therefore 184/210 even though invite-only stage accuracy is 21/21. The five invented deadlines from the second evaluation are absent in this run.
- **The format fix is not a general model-quality qualification.** The [failure inventory](../evidence/routing/benchmark-dev-nim-format-failures.json) records 42 affected model/task rows across 42 development emails, with IDs, expected/actual answers and sources. The parser, category and time-copy failures remain separate. Billing, a deployed rollout and independent held-out behavior remain unmeasured.

## Three NIM measurements on the same development cases

- The first and second columns remain measurements from the preserved full evaluations; this follow-up contains fresh NIM calls only. Raw labels compare directly across all three. Application time fields below use the current label/cancellation contract on the saved outputs, so the first report's historical-time grading error does not distort this comparison.

| Task / metric | First evaluation | Second evaluation | NIM format follow-up |
| --- | --- | --- | --- |
| T1 triage | 93.8% (60/64) | 76.6% (49/64) | 96.9% (62/64) |
| T2 raw label | 94.8% (199/210) | 46.2% (97/210) | 95.7% (201/210) |
| T2 usable answers | 210/210 | 102/210 | 208/210 |
| T2 raw label among usable answers | 94.8% (199/210) | 95.1% (97/102) | 96.6% (201/208) |
| T2 application label | 92.4% (194/210) | 46.7% (98/210) | 95.7% (201/210) |
| T2 raw label + stage | 86.7% (182/210) | 46.2% (97/210) | 87.6% (184/210) |
| T2 all application fields | 91.4% (192/210) | 45.7% (96/210) | 93.8% (197/210) |
| T3 all extraction fields | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| Terminal call failures | 0/295 | 121/295 | 2/295 |

- Raw joint correctness includes null stage on non-invites; the first saved raw outputs contain extra non-null stages that application normalization hides. It is different from invite-only stage accuracy. T3 always evaluates true application receipts; it does not depend on a model's T2 label in this component benchmark.
- Accuracy among usable answers is conditional on receiving a complete response. It does not replace the full-denominator accuracy above and does not use the same subset across runs.

| True label | First raw recall | Second raw recall | Follow-up raw recall | Follow-up application recall |
| --- | --- | --- | --- | --- |
| application_received | 100.0% (21/21) | 52.4% (11/21) | 100.0% (21/21) | 100.0% (21/21) |
| outreach | 100.0% (21/21) | 57.1% (12/21) | 100.0% (21/21) | 100.0% (21/21) |
| invite | 100.0% (21/21) | 9.5% (2/21) | 100.0% (21/21) | 100.0% (21/21) |
| scheduling_update | 100.0% (21/21) | 57.1% (12/21) | 100.0% (21/21) | 100.0% (21/21) |
| deadline_reminder | 100.0% (21/21) | 66.7% (14/21) | 100.0% (21/21) | 100.0% (21/21) |
| offer | 100.0% (21/21) | 4.8% (1/21) | 100.0% (21/21) | 100.0% (21/21) |
| rejection | 100.0% (21/21) | 47.6% (10/21) | 100.0% (21/21) | 100.0% (21/21) |
| recruiting_event | 100.0% (21/21) | 61.9% (13/21) | 100.0% (21/21) | 100.0% (21/21) |
| info_request | 100.0% (21/21) | 61.9% (13/21) | 100.0% (21/21) | 100.0% (21/21) |
| other_job | 47.6% (10/21) | 42.9% (9/21) | 57.1% (12/21) | 57.1% (12/21) |

| T1 class | First recall | Second recall | Follow-up recall |
| --- | --- | --- | --- |
| job | 93.0% (40/43) | 74.4% (32/43) | 95.3% (41/43) |
| not_job | 95.2% (20/21) | 81.0% (17/21) | 100.0% (21/21) |

## Stage, time and source-copy behavior

- UTC correctness measures application parsing/validation, not the model's ability to calculate UTC. Source-copy compliance measures only emitted model time fields; a missing field or failed response does not enter that denominator. Unsupported extra times and copied-but-misassigned phrases remain inspectable in the failure inventory.

| Metric | First evaluation | Second evaluation | Follow-up |
| --- | --- | --- | --- |
| stage | 100.0% (21/21) | 9.5% (2/21) | 100.0% (21/21) |
| deadline | 90.9% (50/55) | 32.7% (18/55) | 100.0% (55/55) |
| event_start | 95.1% (39/41) | 29.3% (12/41) | 90.2% (37/41) |
| event_end | 95.1% (39/41) | 29.3% (12/41) | 90.2% (37/41) |
| Emitted times copied from source | 91.2% (125/137) | 90.2% (46/51) | 79.6% (109/137) |

| T3 field | First | Second | Follow-up |
| --- | --- | --- | --- |
| company | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| role | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| applied_date | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |

## Previously audited cases

| Group | First raw label | Second raw label | Follow-up raw label | Follow-up application label |
| --- | --- | --- | --- | --- |
| Shared acknowledgements / absence notices | 0/10 | 5/10 | 9/10 | 9/10 |
| Five genuine offers | 5/5 | 1/5 | 5/5 | 5/5 |

| Audited case | Follow-up result |
| --- | --- |
| `cfebe5bb90c26f9c` — start/finish | Correct invite/recruiter-screen decision and both application endpoints. Raw times are computed UTC instead of copied wording. |
| `c1dcd7a3cd57ddae` — start/finish | Correct invite/take-home decision, deadline and both application endpoints. Raw times are computed UTC instead of copied wording. |
| `c21dbc63e2fbcb7d` — work trial | Correct work_trial stage, copied source endpoints and application UTC times. |
| `cc5e97c05f02ca7b`, `c4df106516cbb8cb`, `cbb9f9f06fbf516c`, `cb36a7b021a53266` — ending | Correct raw labels/stages and source endpoint copies; the unchanged application parser withholds both endpoints on all four. |
| `ca116ab675b4d968` — historical rejection | Correct rejection with null active appointment fields; the old meeting remains source history. |

- Full expected/actual raw and application values for every audited ID remain in `audited_cases` in the [comparison JSON](../evidence/routing/benchmark-dev-nim-format-analysis.json).
- The shared ten represent six extra-document acknowledgements and four absence replies, across two repeated semantic families. The first report's historical rejection times remain source facts but are not active appointment output. The source parser's separate ending regression is unchanged by this format fix.

## Reliability, latency and usage

- Row latency includes pacing and retries. Successful-attempt latency measures the client request; it is not whole-assistant latency. Usage totals include only recorded attempts; missing billing remains unmeasured, not $0.

| Run / task | Row median / p95 ms | Successful attempt median / p95 ms | Attempts / failed | Usage-covered attempts | Input / output tokens |
| --- | --- | --- | --- | --- | --- |
| original/T1 | 2207.1 / 2465.1 | 270.0 / 539.1 | 64 / 0 | 64/64 | 16423 / 479 |
| original/T2 | 2198.3 / 3115.4 | 694.6 / 1802.3 | 210 / 0 | 210/210 | 188677 / 11499 |
| original/T3 | 2229.4 / 2813.3 | 568.0 / 1163.3 | 21 / 0 | 21/21 | 6992 / 895 |
| second/T1 | 2262.2 / 4791.9 | 340.7 / 765.4 | 84 / 33 | 51/84 | 15724 / 376 |
| second/T2 | 4179.5 / 8235.6 | 820.5 / 1836.3 | 345 / 243 | 102/345 | 122274 / 5105 |
| second/T3 | 2224.1 / 13697.2 | 780.3 / 12265.3 | 21 / 0 | 21/21 | 7391 / 895 |
| nim_format/T1 | 2213.6 / 4080.0 | 393.6 / 2294.1 | 64 / 0 | 64/64 | 18087 / 727 |
| nim_format/T2 | 2244.1 / 7949.7 | 929.2 / 2317.6 | 219 / 11 | 219/219 | 196156 / 24798 |
| nim_format/T3 | 2248.7 / 2727.0 | 759.9 / 1246.6 | 21 / 0 | 21/21 | 5690 / 895 |

- Jev is not rerun or enabled. Its second-evaluation label/stage results and calibration remain in [that report](development-evaluation-after-fixes.md). The proposed Jev/NIM hybrid route and actual billing remain unmeasured here.

## Evidence and current limits

- [Scored NIM results](../evidence/routing/benchmark-dev-nim-format.json), [per-row checkpoints and attempts](../evidence/routing/benchmark-dev-nim-format.json.rows.jsonl), [three-run comparison and audited IDs](../evidence/routing/benchmark-dev-nim-format-analysis.json), [failure inventory](../evidence/routing/benchmark-dev-nim-format-failures.json).
- [Frozen manifest](../evidence/routing/benchmark-dev-nim-format-manifest.json) records source/corpus hashes, model identities, settings and exact command. [Native execution receipt](../evidence/routing/benchmark-dev-nim-format-execution.json) and [log](../evidence/routing/benchmark-dev-nim-format-run.log) retain the process outcome. [Integrity checks](../evidence/checks/nim-format-integrity.json) verify coverage, checkpoint equality, recomputed metrics and preservation.
- [Diagnosis evidence](../evidence/routing/benchmark-dev-nim-format-diagnosis.json) contains isolated synthetic examples and comparisons. [First production-format preflight](../evidence/checks/nim-format-live-production-schemas.json) preserves the uniqueItems rejection; [provider error](../evidence/checks/nim-format-provider-limit.json) identifies the unsupported keyword; [corrected live format checks](../evidence/checks/nim-format-live-production-schemas-verified.json) accept all five time/writing schemas.
- Production format probes exercise the actual shared client on synthetic facts. They establish accepted output formats, not the factual accuracy or action safety of generated prose. Controlled factory/task/replay checks cover orchestration and existing checks; no cloud rollout or deployed-instance verification occurs.
- The corpus contains 54 detected overlapping wording families. Existing reused wording still prevents independent held-out qualification. Development has only 21 examples per job class; P5-7 and Jev qualification remain open.
