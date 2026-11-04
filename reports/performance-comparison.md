# Performance Comparison

## Setup

- Production model clients are exposed through simulator/src/phase2-models.ts. Full held-out accuracy, cost and latency comparison remains pending.
- evidence/checks/phase2-5-live.json records two development-scenario emails processed with actual Gemma/NIM and the Jev decision binding. These checks are integration evidence, not held-out benchmark measurements.
- Dataset: simulator/data/corpus-index.jsonl; 792 authored synthetic emails, 231 development and 561 held-out test examples. Class minimums and artifacts are checked in evidence/checks/sim-corpus.txt.
- Runner: simulator/src/benchmark.ts. Scoring behavior, failures, calibration bins and model-input isolation are checked with fixtures in evidence/checks/sim-benchmark.txt. Fixture scores are not provider measurements.
- P6-4 captures cold and warm full agent tool turns separately from direct API calls: exact tag, served context from ollama ps, thinking setting, load time, tool completion, final answer and memory/processor residency. No such deployed measurements are claimed here.
- P6-8 records the reason for the deployed CPU/RAM allocation and measured peak usage. Actual billed cost and dated list-price equivalents remain separate; verify prices when scoring.

## Routing decisions

| Task type | Planned route | Task property | Acceptance bar | Measured result |
| --- | --- | --- | --- | --- |
| T1 rule-undecided job triage | Gemma | Unknown privacy class stays local | Job recall >=95%; non-job false positive <=3% | Not measured |
| T2 job label and stage | NIM; Jev only after its gate | Accuracy | Label accuracy >=90%; recall >=95% on rejection, offer and invite | Not measured |
| T2 deadline | NIM | Free-text time extraction | Exact match >=90% on deadline-bearing examples | Not measured |
| T2 provisional fallback | Gemma | Cloud unavailability | Label accuracy >=80% | Not measured |
| T3 company, role and applied date | Gemma; structural escalation to NIM | Complexity | Exact match >=90% per field | Not measured |

These are intended routes from PRODUCT_SPEC.md 5.1 and 5.6. They are not correctness claims. Jev remains disabled for live primary classification until its held-out gate passes; probability calibration is evaluated on development data before freezing the escalation threshold.

## Response time

- Not measured. The runner records wall-clock latency per call, median and p95 by model/task, including failed-call time.

## Output quality

- Not measured. Errors count as incorrect examples. Reports include class recall, stage accuracy, deadline exact match and extraction accuracy by field.
- Simulator compare reports live triage/classification discrepancies separately from the balanced offline benchmark. Privacy leakage scans of journal/actions do not substitute for outbound cloud payload and agent transcript scans.

## Cost

- Not measured. The runner records provider-reported input/output tokens and billed amounts when returned. Missing usage or billing data is unmeasured, not a zero-cost claim.
- List-price-equivalent cost requires verified provider prices at scoring time. Actual subscription/free-access billing must be labeled separately.
- Local inference uses token counts and elapsed time; no dollar cost is invented.

## Run evidence boundary

The preliminary soak and controlled failures occur before the official window. Report only the recorded UTC interval and named deployment/model configuration. Do not count mock responses or the fixed development regression as held-out benchmark scores. Operational OAuth-bearing backups are private and excluded from report attachments.
