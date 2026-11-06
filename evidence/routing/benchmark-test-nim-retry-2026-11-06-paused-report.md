# NIM final-set retry: November 6, 2026

- Status: paused at the owner request. All local retry processes stop; no automatic restart is scheduled.
- Coverage: 21/718 completed NIM predictions from the unchanged 561-email final set. T1=21, T2=0, T3=0. Remaining predictions are unscored; an in-flight request may lack a checkpoint.
- Completed rows contain 0 failed calls and 0 rate-limit refusals. This small screening-only subset does not establish full-set accuracy or reliability.
- Evaluated revision: `f74add61da4c9b11a8a969245a454b956eb9a3bb`. Source, corpus, models, prompts, scorer and settings remain frozen. No tuning or production action occurs.
- [Pause receipt](../evidence/routing/benchmark-test-nim-retry-2026-11-06-pause.json), [partial snapshot](../evidence/routing/benchmark-test-nim-retry-2026-11-06-partial.json), [native checkpoints](../evidence/routing/benchmark-test-nim-retry-2026-11-06.json.rows.jsonl), [manifest](../evidence/routing/benchmark-test-nim-retry-2026-11-06-manifest.json), [execution receipt](../evidence/routing/benchmark-test-nim-retry-2026-11-06-execution.json). The native CLI exit is unavailable because the launcher and CLI are forcibly terminated; outer launcher exit is 1. The original running reservation stays preserved.
- [Completed development results](development-evaluation-nim-retry-2026-11-06.md): 295/295 predictions, native exit 0; eight failed calls and no rate-limit refusals.
- Yesterday's final-test failures remain intact. This paused retry does not replace them, qualify a new unseen test or complete the Phase 5 gate. Billing is unmeasured.
