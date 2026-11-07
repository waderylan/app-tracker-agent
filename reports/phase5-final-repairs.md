# Phase 5 final repairs

- Scope: repair shared application/client code and validate Phase 5 locally. No Phase 6 work or deployment occurs. Native benchmark results and corpus files remain unchanged.
- Current status: implementation, saved-answer replay and controlled integration checks pass. A bounded real development check and the final Phase 5 gate review follow at the pinned repair revision.

## Repairs

- Category checks reject valid employment offers, closed candidacies and named recruiting conversations because their wording differs from a narrow pattern. The checks now accept active/passive offer language, issued offer documents, closed/ended candidacies and named hiring conversations. Quoted instructions, denied offers and hypothetical future offers still cannot create an offer.
- The interview parser recognizes end/ends and finish/finishes but misses ending/finishing. Both connectors now join explicit endpoints. Missing zones, contradictory zones, alternate slots and ambiguous daylight-saving times still require review.
- One reproduced NIM answer contains 1,194 whitespace characters out of 1,227 characters, no reasoning text and only a partial JSON object. It reaches the 1,200-token cap. The shared client requests compact JSON; the same exposed development case completes correctly in 26 tokens. A detected whitespace loop gets a distinct safe reason and one changed-format retry. Persistent failures use the existing provisional Gemma/queue path. The output allowance and strict answer schema stay intact; provider refusal remains possible.

## Verification

- [Controlled checks](../evidence/checks/phase5-final-repairs-controlled.json): simulator/Phase 2 integration, Phase 4 local regression and Phase 3 controls pass with native exit 0. These use synthetic/loopback services, not real account writes. Fresh generated artifacts are captured separately; 38 original tracked evidence files are restored byte-for-byte.
- [Before-fix regressions](../evidence/checks/phase5-final-repairs-before.txt) reproduce every new wording/endpoint test failure. [Temporal checks](../evidence/checks/phase5-final-repairs-temporal.txt) and [bounded recovery checks](../evidence/checks/phase5-final-repairs-nim-recovery.txt) pass after repair. Production job-factory checks verify the actual shared compact/strict transport.
- [Saved-answer replay](../evidence/routing/phase5-final-repairs-replay.json) applies repaired application code to six preserved development/final result files. Every raw-correct category survives, all four development ending cases recover both endpoints, and no previously correct checked field regresses. Replay changes application behavior only; it does not replace historical scores or establish new model accuracy.
- [Baseline NIM diagnostic](../evidence/routing/phase5-final-repairs-nim-diagnostic.json), [structural diagnostic](../evidence/routing/phase5-final-repairs-nim-diagnostic-structure.json) and [compact-output probe](../evidence/routing/phase5-final-repairs-whitespace-compact.json) retain usage and safe shape metadata without rejected text or credentials. An actual HTTP 429 remains in the structural diagnostic. Two exploratory whitespace-parameter probes do not establish provider enforcement and are not used by the implementation.

## Limits

- The tested final set is exposed. Replaying it after repair is regression evidence, not a new blind test. The original corpus's reused wording still prevents independent held-out qualification.
- Native NIM refusals, cutoffs and model category mistakes remain in their original scores. No shared-account hourly/daily reset is established. Billing remains unmeasured, not $0. Jev stays disabled.
- Phase 6 deployment, live accounts, security/soak tests, the 48-hour run and packaging are outside this pass.
