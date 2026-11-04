# Audit fix implementation

- Owner request: implement the reviewed fixes in one commit, commit, then stop. **Tests, evaluators, provider calls, deployment checks and phase gates were not run for this change.** Existing PASS artifacts describe earlier revisions.
- Baseline: `ed215f8` on `phase/5`, including the preserved instructor PDF and imported runtime safeguards. [The answer-key audit](answer-key-instruction-audit.md) owns the original findings; original corpus, labels, split files and evaluation/audit records remain unchanged.
- Status: implementation and regression definitions prepared; behavior and model-quality improvements are unverified until the owner requests testing.

| Finding | Implementation |
| --- | --- |
| Extra-document replies, absence notices and panel updates were underspecified | Shared label criteria distinguish application receipts from document acknowledgements, absence notices and existing-candidacy administration. Genuine automated/duplicate application receipts remain receipts. Recruiting events require an actual event. |
| Jev received different/incomplete rules | Its actual typed-question payload uses the shared category/stage criteria and forwards the task instruction. The API remains typed choice questions. |
| Prompt asked for forbidden stages and omitted work trials | The mapping is generated from the locked allowed stages, including `work_trial`. Behavioral/final alone select a supported source-named stage or `unknown`; no enum expansion. |
| Benchmark triage/extraction instructions differed from production | Both entrypoints use shared instruction definitions. The benchmark remains a component comparison; it does not pretend to run the full live pipeline or subscription guard. |
| Correct offers were downgraded | Source validation accepts the audited present-offer formulations while keeping negative-decision and injection filtering. |
| Start/finish times were withheld | The bounded two-endpoint parser accepts finish/finishes/finished while keeping timezone, alternate-slot and ordering checks. Pure cancellation handling is shared with scoring. |
| Scorer expected historical times on rejected/cancelled meetings | Expected output follows true label/stage/cancellation applicability. Historical times remain in source_truth; corpus facts are not rewritten. |
| Raw/effective comparisons differed between Jev and other models | All providers share the application label/stage normalizer. Raw labels are reported separately, with failed predictions retained in denominators. |
| UTC results hid failure to copy source phrases | Temporal instructions explicitly forbid computed/rephrased times. The evaluator records source-copy compatibility, allowing canonical equivalents only for explicit ISO instants already in the source. Model obedience still requires a real rerun. |
| Combined Jev confidence was compared with label-only correctness | Calibration now uses raw label-and-stage correctness. Application guards do not become model-confidence failures. |
| Repeated wording crossed the split | Body/long-sentence family diagnostics ignore greetings, bound facts and reference footers. Real test inference and acceptance reject detected overlap; development remains available. |
| Old qualification records could bypass corrected evidence requirements | Runtime Jev qualification requires family-isolation proof bound to the same corpus digest and the corrected calibration target. Jev remains disabled without qualifying evidence. |

## Data boundary

- The existing corpus still contains exposed, repeated wording. No rows were relabeled, deleted, or moved into a supposedly new holdout.
- The implemented fix prevents those variants from being accepted as independent held-out qualification. It does **not** manufacture fresh independent test data. Fresh wording is a remaining data prerequisite, separate from the code fix and later development rerun.
- Family detection is a conservative automated body/sentence check, not proof of absence of every semantic similarity.
- Archived version-1 results retain their original method and numbers. New version-2 results are not interchangeable with those application/calibration definitions; compare raw outcomes and explain the changed method.

## Checks prepared for the later run

- Typed Jev payload preservation and shared criteria; qualification rejection for missing/overlapping/mismatched family proof and obsolete calibration targets.
- Legitimate offer wording versus denied/injected offers; start/finish endpoints versus alternative slots.
- Historical-event scoring versus active invites/cancellations; raw source phrases versus computed UTC; raw joint-decision calibration versus application guards.
- Shared wording surviving different greetings/footers/extra paragraphs; contaminated real test calls refused before adapter inference.
- Existing behavioral suites remain necessary. No executable check, including these new regression definitions, was run for this commit.

Suggested later suites: `temporal`, `jev`, `model-tasks`, `sim-benchmark`, `sim-corpus`, then the relevant pipeline/integration checks. A new development-model result and source-matched smoke regression are still needed before quality or deployment claims.
