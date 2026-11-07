# Phase 5 closeout

- Phase 5 is complete by owner acceptance under [PRODUCT_SPEC L57](../docs/PRODUCT_SPEC.md#111-offline-benchmark). [Current evaluation](../EVALUATION.md). The dated records below retain their original outcomes.

- November 6 handoff: NIM retries complete, followed by approved shared application/client repairs at `68cac81`. Local integration and recorded-answer regression pass; provider refusals and qualification remain explicit blockers. [Final repair closeout](phase5-final-repairs.md) owns current validation and gate results. Phase 6 is not performed in that pass.

## Preserved November 5 stop record

- P5-6 local simulator acceptance passes. P5-7 remains incomplete: the owner defers NIM after provider refusals. Gemma and Jev measurements are complete. No further NIM inference occurs.
- Base: origin/main 3245cfe. Worktree: hw3-wt/phase-5-closeout; branch: phase/5-closeout. Earlier evaluation and audit artifacts remain intact.

## Recorded outcome

- Coverage: 1,707 unique recorded predictions out of 1,946 planned. Gemma completes 718; NIM records 479; Jev completes 510. The remaining 239 NIM tasks have no completed checkpoint; the first may be in flight or pacing when the process stops.
- NIM classification records 238 HTTP 429 refusals and four timeouts. Of 80 usable replies, 78 labels are correct. Two rejected length-cutoff attempts recover on the existing retry. No attempt records an answer-shape mismatch. NIM triage separately misses 19 job emails without call failures.
- HTTP 429 establishes provider throttling or quota, not a wrong model answer. Calls use the frozen 2.2-second minimum spacing. The authenticated model-list endpoint responds but exposes no limit/reset headers; the exact account limit remains unmeasured. No provider-limit fix or NIM retry occurs.
- The shared application checks turn 30 correct labels into wrong labels for both Gemma and Jev: 5 invitations, 13 offers and 12 rejections. Example: c91c4864aa5e5cde says Alderwake Systems is offering the position; the model returns offer, but the application changes it to other_job. This is a restrictive text-pattern check, not a model mistake. The code remains fixed.
- Gemma/Jev raw label accuracy is 504/510 and 508/510; application accuracy is 477/510 and 478/510. Both application results miss rare-class bars. [Measured tables](performance-comparison.md) separate raw labels, stages, time parsing, source copying, latency and usage. This new wording set is not a same-input before/after comparison with development.
- Jev is a promising decision provider: median 204 ms; its frozen 0.8 threshold retains 506 jointly correct decisions. Sparse low-confidence bins exceed the overconfidence limit, and application rare-class checks still fail. These results do not enable Jev in production.
- The existing development ending-parser failure remains unchanged. This run does not erase prior failures or start another fix pass. Actual billing remains unmeasured.

## Native and derived records

- The first invocation runs 2026-11-06T02:20:18.094Z to 03:01:34.111Z. The owner stops NIM; Windows records native exit 4294967295. [Native exit](../evidence/checks/phase5-final-exit.json) and [unchanged checkpoints](../evidence/routing/benchmark-test.json.rows.jsonl) remain available.
- benchmark-test.json is explicitly finalized from those checkpoints as partial, not native complete output. [The original running reservation](../evidence/routing/benchmark-test-reservation.json) is preserved. [The separate partial snapshot](../evidence/routing/benchmark-test-partial.json) retains its provenance.
- Jev completes independently at the same frozen revision/configuration, 03:02:04.727Z to 03:03:59.838Z, native exit 0. [Scored record](../evidence/routing/benchmark-test-jev.json), [native exit](../evidence/checks/phase5-jev-exit.json).
- [Observed analysis](../evidence/routing/benchmark-test-observed.json) combines the actual records without claiming complete three-model coverage. [Validation](../evidence/checks/phase5-final-validation.json) passes partial-evidence checks: unique rows, exact checkpoints, recomputed summaries and unchanged source/corpus hashes. Its coverage.complete remains false.
- [NIM CSV](../evidence/routing/benchmark-test-nim-unavailable.csv) and [JSON](../evidence/routing/benchmark-test-nim-unavailable.json) identify each refusal, timeout and unresolved task. [Full failure inventory](../evidence/routing/benchmark-test-failures.json) contains 358 affected model/task rows across 287 emails, including raw/application differences and source references. [Attempts](../evidence/routing/benchmark-test-attempts.jsonl) preserve measured usage and sanitized failure reasons.
- A later NIM recovery measurement must retain this first-outcome evidence and name its own time window. Refusals and unresolved tasks are not silently replaced in this score. No remaining NIM result or cost is invented.

## Frozen measurement

- Evaluated revision: dda738f2e81e65897adb9b8826800dd2bcb80098.
- Tasks: Gemma e4b and NIM T1-T3; Jev T2 label/stage. Dataset: simulator/data/qualification; split test only; 561 emails, 1,946 predictions; threshold 0.8.
- Eligibility: 157 rule-undecided triage emails, 510 job classifications and 51 application extractions per full adapter. NIM triage is an offline comparison under the synthetic-data exception; unknown live mail stays local.
- Three blind authors write all 561 test emails from unchanged event facts. A separate reviewer derives all labels and stages without the answer key. One ambiguous stage is clarified before scoring. All 231 development files remain byte-identical.
- The validator passes all 792 artifacts. The family audit finds 619 families and zero shared development/test families. This detects repeated wording, not every semantic similarity. Scenario facts remain synthetic and reused.
- The original exposed corpus remains unsuitable for independent held-out qualification. It and every earlier scored report remain unchanged.
- Application code, prompts, scoring rules, models and threshold remain unchanged throughout this final run. No final answer guides a fix.

## Model and runtime identity

- Gemma: gemma4:e4b; digest dc35e8d9c6061baa6f0fa870975ab6932e2542b579b13ea0f199fa4bb7300c9c; Q4_K_M. Ollama 0.40.13; Node v22.23.2.
- Gemma requests: temperature 0; thinking disabled; context 29,000; timeout 120s; keep-alive 10m. Model defaults and installed metadata are retained in preflight evidence.
- NIM: nvidia/nemotron-3.5-lightning-30b-a3b; configured backup nvidia/nemotron-3.5-super-vl-120b-a12b. Authenticated availability checks list both.
- NIM requests: strict JSON Schema; temperature 0; thinking disabled; max output 1,200 tokens; timeout 60s; minimum start spacing 2.2s. Existing bounded retry remains active. Array uniqueness remains locally validated.
- Jev: typesafe-ai/jev-1.14.0; Vercel AI Gateway /v1/evaluate; timeout 30s. Confidence is the chosen label probability, or the smaller chosen label/stage probability for an invitation.
- Installed e4b is the evaluated local variant. No e2b comparison or full deployed agent-turn measurement occurs. No models are downloaded. Jev remains disabled in production.

## Evidence

- [Preflight](../evidence/checks/phase5-final-preflight.json): frozen revision, model settings and SHA-256 manifests. Source manifest: 05b9e69bf73ed147f846974aa722f3c21aedda7f46c82ace31dcac23b22efd72. Corpus integrity: 910b0e5e25160ac31eeb6d2935566edace079b883bcc3bb646ef55c90ebc286c.
- [Corpus review](../simulator/data/qualification/review.json): independent review and the one pre-scoring clarification.
- [Live CLI checks](../evidence/checks/sim-advance.txt) and [integration checks](../evidence/checks/sim-integration.txt): local files, scripted health/model replies and actual production entrypoints. These do not establish provider accuracy, cloud cron or 48-hour operation.
- [Laptop residency](../evidence/checks/phase5-final-ollama-residency.json): direct inference only; ollama ps reports GPU execution and context 29,000. Aggregate GPU memory includes other allocations.
- [Price reference](../evidence/checks/phase5-price-reference.json): dated public pricing, separate from unmeasured actual billing.

## Boundary

- No deployment, real email/calendar writes, production seed upload, Jev enablement, merge or push occurs. Phase 6 owns deployed recovery, security, full agent turns, the 48-hour run and packaging.
