# Phase 5 final repairs

- Phase 5 is complete by owner acceptance under [PRODUCT_SPEC L57](../docs/PRODUCT_SPEC.md#111-offline-benchmark). [Current evaluation](../EVALUATION.md). The repair and gate records below retain their original outcomes.

- Follow-up: [November 7 NIM evaluation](nim-evaluation-2026-11-07.md) completes fresh source-matched development/final measurements. It supersedes the bounded check below for current provider measurement; seven extraction refusals and the invitation-recall bar remain failures. The repair evidence and historical results below stay intact.

- Scope: repair shared application/client code and validate Phase 5 locally. No Phase 6 work or deployment occurs. Native benchmark results and corpus files remain unchanged.
- Status: the Phase 5 repair pass and handoff are complete at `68cac81`. Local implementation/replay checks pass. Gemma passes all 14 selected live development tasks; NIM refuses the second call and stops. P5-7 acceptance remains blocked. The actual phase gate is recorded below; no Phase 6 work follows.

## Repairs

- Category checks reject valid employment offers, closed candidacies and named recruiting conversations because their wording differs from a narrow pattern. The checks now accept active/passive offer language, issued offer documents, closed/ended candidacies and named hiring conversations. Quoted instructions, denied offers and hypothetical future offers still cannot create an offer.
- The interview parser recognizes end/ends and finish/finishes but misses ending/finishing. Both connectors now join explicit endpoints. Missing zones, contradictory zones, alternate slots and ambiguous daylight-saving times still require review.
- One reproduced NIM answer contains 1,194 whitespace characters out of 1,227 characters, no reasoning text and only a partial JSON object. It reaches the 1,200-token cap. The shared client requests compact JSON; the same exposed development case completes correctly in 26 tokens. A detected whitespace loop gets a distinct safe reason and one changed-format retry. Persistent failures use the existing provisional Gemma/queue path. The output allowance and strict answer schema stay intact; provider refusal remains possible.

## Verification

- [Controlled checks](../evidence/checks/phase5-final-repairs-controlled.json): simulator/Phase 2 integration, Phase 4 local regression and Phase 3 controls pass with native exit 0. These use synthetic/loopback services, not real account writes. Fresh generated artifacts are captured separately; 38 original tracked evidence files are restored byte-for-byte.
- [Before-fix regressions](../evidence/checks/phase5-final-repairs-before.txt) reproduce every new wording/endpoint test failure. [Temporal checks](../evidence/checks/phase5-final-repairs-temporal.txt) and [bounded recovery checks](../evidence/checks/phase5-final-repairs-nim-recovery.txt) pass after repair. Production job-factory checks verify the actual shared compact/strict transport.
- [Saved-answer replay](../evidence/routing/phase5-final-repairs-replay.json) applies repaired application code to six preserved development/final result files. Every raw-correct category survives, all four development ending cases recover both endpoints, and no previously correct checked field regresses. Replay changes application behavior only; it does not replace historical scores or establish new model accuracy.
- [Baseline NIM diagnostic](../evidence/routing/phase5-final-repairs-nim-diagnostic.json), [structural diagnostic](../evidence/routing/phase5-final-repairs-nim-diagnostic-structure.json) and [compact-output probe](../evidence/routing/phase5-final-repairs-whitespace-compact.json) retain usage and safe shape metadata without rejected text or credentials. An actual HTTP 429 remains in the structural diagnostic. Two exploratory whitespace-parameter probes do not establish provider enforcement and are not used by the implementation.

## Application regression results

| Saved final-set replies | Original application labels | Repaired application labels |
| --- | --- | --- |
| Gemma e4b | 477/510 | 507/510 |
| Jev | 478/510 | 508/510 |
| NIM November 6 retry | 429/510 | 456/510 |

- These use the exact saved raw replies. The original scored files, failed-call denominators and corpus remain unchanged. The replay retains every raw-correct category. Additional gains are corrections of wrong raw categories already handled by the application; they do not become model successes.
- All four development ending-parser cases recover both endpoints. Application invite endpoints become 41/41 for the complete NIM development follow-ups. Native provider failures and wrong raw decisions still remain wrong; no answer is invented for a refusal.

## Bounded real development verification

- Revision: `68cac81`; source hashes remain unchanged throughout. Window: 2026-11-07T02:40:46.457Z to 02:41:17.397Z, November 6 Pacific. Fourteen selected tasks per provider: one screening, one extraction and twelve classification cases. These cover acknowledgement, offer, start/finish, work trial, all four ending cases and previous failed calls.
- Gemma e4b: 14/14 usable and fully application-correct. Tag `gemma4:e4b`; digest `dc35e8d9c6061baa6f0fa870975ab6932e2542b579b13ea0f199fa4bb7300c9c`. No model is downloaded.
- NIM: screening succeeds; extraction receives HTTP 429. The provider batch stops at 2/14 attempted tasks, with 12 unmeasured. No post-repair NIM classification accuracy is claimed from this partial check. The separate compact-format diagnostic above is one exposed-case result, not a broad reliability claim.
- [Real results and expected/actual case values](../evidence/routing/phase5-final-repairs-development.json), [native receipt](../evidence/routing/phase5-final-repairs-development-execution.json), [log](../evidence/routing/phase5-final-repairs-development-run.log). Native exit is 2 for partial/provider-blocked verification. Actual billing remains unmeasured.

## Phase 5 handoff

- [Actual gate output](../evidence/checks/phase5-final-repairs-phase-gate.txt): `LOCAL_GATE=PASS`; `PHASE_GATE=BLOCKED`; native exit 1. Every listed local check, real-delivery artifact and wording-family isolation check passes. P5-7 is the remaining open item.
- The preserved `benchmark-test.json` exists but is partial. The gate's `MISSING` line means it lacks a qualifying complete combined scored record, not that the file is absent. Separate NIM retries do not silently replace its refused/missing predictions. Saved-answer replay is not new native inference on the repaired revision.
- Completing acceptance still requires usable source-matched provider measurements and, for a new independent qualification claim, unexposed test wording. No threshold, expected answer, corpus or gate is weakened to report a pass. Jev remains disabled; NIM service limits remain unmeasured.
- The deployed assistant is unchanged. Merge/push, deployment, live Gmail/Calendar/Telegram actions, the Phase 6 setup/soak, 48-hour run and packaging do not occur.
- [Closeout validation: PASS](../evidence/checks/phase5-final-repairs-closeout-validation.json) verifies pinned source, saved-answer replay, restored originals, native outcomes, explicit NIM refusal/unmeasured cases and credential exclusion. All named gate files exist; this integrity PASS does not change the blocked Phase 5 acceptance result.

## Limits

- The tested final set is exposed. Replaying it after repair is regression evidence, not a new blind test. The original corpus's reused wording still prevents independent held-out qualification.
- Native NIM refusals, cutoffs and model category mistakes remain in their original scores. No shared-account hourly/daily reset is established. Billing remains unmeasured, not $0. Jev stays disabled.
- Phase 6 deployment, live accounts, security/soak tests, the 48-hour run and packaging are outside this pass.
