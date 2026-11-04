# Development benchmark — 2026-11-03

## Read this first

- Follow-up: [answer key and instruction review](answer-key-instruction-audit.md) recommends keeping the shared-ten labels, identifies differences in the actual model instructions, and separates model mistakes from code/scoring faults. The measured results below are unchanged.
- This is the first full **development-split model-task benchmark**, requested by Rylan Wade. It is not the earlier 50-email smoke check, held-out qualification, a deployed-instance test, or evidence of end-to-end privacy/routing correctness.
- Evaluated commit: `59057895001aea6f93aefdd5a324e612dba8754a`; production baseline: `a5b405c`. Production pipeline/router/plugin/deploy code and prompts were unchanged. Only the benchmark harness was aligned with existing application time/source validation before freezing the run.
- Scope of revision: concurrent uncommitted changes in the main worktree were observed during final review and were not imported. These results apply to the frozen revision and source hashes above, not those later edits.
- Outcome: 800/800 planned predictions completed; 0 ended in model-call failure; 57 predictions differ from stored answers. Of those, 55 disagree with the contract-applicable stored answers; two flag the same historical-event truth discrepancy. Completion is not a quality PASS.
- Use this report to diagnose and improve development behavior. The 561 held-out emails have no inference results from this run. Do not enable Jev or close Phase 5 from these numbers.

## Findings, interpretation and follow-up

1. **Application rule rejects genuine offers.** Correct raw labels are downgraded after source validation (gemma-e4b: 5; nim: 5; jev: 0). Examples: `c04e23cd4b338c59`, `cc374d8d57d19339`, `cb9b80b941f7d861`. The messages explicitly say “writing with an offer” or “This is a formal offer”; `supportedLabel` in [evidence.ts](../pipeline/src/evidence.ts) does not accept those formulations. The application then also removes the offer deadline. This is a shared deterministic-rule defect, not proof that the model failed to recognize an offer. Review these false negatives while retaining the planted false-offer defense. Jev rows are raw label/stage results and do not exercise that application rule.
2. **Source-time parser withholds explicit interview endpoints.** Cases with an extracted source start but no accepted application start: gemma-e4b: 2; nim: 2; jev: 0. Examples: `cfebe5bb90c26f9c`, `c1dcd7a3cd57ddae`. In these development messages the two timestamps are separated by “Start …; finish …”. [temporal.ts](../pipeline/src/temporal.ts) accepts specific connectors (including “ends”) but not “finish”, so it withholds both endpoints and requests review. Inspect the parser and retain ambiguity/DST rejection; changing model prompts alone will not address this demonstrated wording case.
3. **Other-job stored labels disagree with model predictions; label review is pending.** Counts of disagreements with stored other_job labels: gemma-e4b: 10; nim: 11; jev: 10. The new-receipt subset is gemma-e4b: 10; nim: 6; jev: 10. Examples: `cf20fb4b2ab2d572`, `cb9bd93c97635d9a`, `ceb9257a325da11b`. Source text acknowledges additional materials, an existing thread, waiting for panel notes or an out-of-office reply. The same ten disagreements occur in every model and repeat two wording families; inspect the label audit below before treating them as ten independent model failures.
4. **Raw Gemma triage accepts five job digests, but the current production guard corrects all five.** Raw Gemma T1 is 92.2% (59/64); [the deterministic replay](../evidence/routing/benchmark-dev-production-replay.json) returns not_job on each misclassified digest. This is a standalone model weakness and evidence for retaining the guard. It is not five demonstrated deployed privacy leaks. NIM T1 is a comparison column, not the configured private-mail route.
5. **Work-trial stage needs targeted review.** Misses: gemma-e4b: 1; nim: 0; jev: 0. Examples: `c21dbc63e2fbcb7d`. Compare the exact stage prediction with the schema and prompt; do not broaden unrelated stage mappings from this small sample.
6. **One stored temporal answer conflicts with the output contract.** The rejection `ca116ab675b4d968` mentions the cancelled final interview’s old start/end. Null output is correct under the application contract. The literal and contract-applicable scores are both retained below; no expected value was silently changed.

The report records the baseline findings only. No production fix, prompt tuning, route change or deployment was performed. Start follow-up work with the shared offer validation and time-parser cases, then reassess model-specific errors on development data.

## Shared ten disagreements: label and test-design audit

- Rylan Wade asked whether every model missed the same ten and whether the test itself could be wrong. Exact raw-label overlap: **Gemma 10; NIM 11; Jev 10; all three share the same ten IDs**. NIM has one extra disagreement, `c3318bb9e0bbdb68`. [IDs, predictions and full synthetic sources](../evidence/routing/benchmark-dev-error-overlap.json). This comparison excludes the separate application-guard/time/stage failures.
- The shared ten comprise **six additional-material acknowledgements** and **four out-of-office replies**. Their core paragraphs repeat with different companies, greetings and references. They are two repeated semantic families, not ten independent failure modes. Exact-template hashes with unique footers had not detected this semantic repetition; the manifest warns that its exact-overlap statistic is not a family-independence audit.
- Additional-material wording: “We have received the additional materials and attached them to the application.” All three predict application_received on those six. The stored answer is other_job because the message concerns an existing application rather than a new application receipt.
- Automatic-reply wording: “I am away from my desk and will review incoming messages when I return.” Gemma/Jev predict application_received; NIM predicts outreach. All are scored against stored other_job. Thus shared failed IDs do not mean identical wrong predictions.
- **Assessment:** the stored other_job labels are defensible for existing-application administration, but the current task instructions do not explicitly state where these boundary cases belong. This is a label-definition/prompt-coverage question and a repetitive-data limitation. Agreement among models is not sufficient to declare the labels wrong, and the stored labels are not sufficient to declare ten independent model weaknesses. No fresh owner adjudication of these ten labels has occurred in this evaluation.
- **Follow-up:** adjudicate the intended boundary first, document it in the owning specification if clarification is needed, then align the model criteria and obtain varied development examples. Do not silently relabel this baseline, tune on the held-out set, or count repeated variants as independent evidence of generalization. The source-guard and “finish” parser defects have separate direct code evidence and are not explained away by this label audit.
- The failure inventory marks these shared T2 rows `label_adjudication_pending: true`. Counts and original expected labels remain unchanged. “Error” or “incorrect” in literal metric fields means disagreement with the stored answer, not completed human adjudication.

- **Confirmed cross-split wording overlap:** the core additional-material sentence appears in 6 development and 6 test messages; the out-of-office sentence appears in 4 development and 11 test messages. This targeted text-only audit performed no test inference. The holdout is ID-disjoint but not wording-family-disjoint for these cases. Tuning on these development families and testing their variants cannot establish generalization to new wording. Audit grouping/near-duplicates before claiming independent held-out generalization; no corpus or split was changed here.

## Dataset, tasks and denominators

- Corpus: 792 synthetic saved emails, split into 231 development and 561 test messages; 21 development emails per job label and 21 non-job emails. Only development rows were scored.
- T1: 64 rule-undecided emails per Gemma/NIM adapter. Deterministic sender/thread rules and the live subscription override are not executed. The benchmark T1 instruction is its existing short prompt, not the complete production triage instruction.
- T2: 210 known-job emails per adapter. Label accuracy uses all 210, including failed calls. Stage accuracy uses true invites only. Positive deadline/event metrics use messages with that true field; all-fields correctness additionally counts invented fields on negative examples.
- T3: 21 application receipts per Gemma/NIM adapter. Company, role and applied date are exact matches. This is standalone extraction, without production structural escalation, linking or tracking context.
- A message can appear in multiple tasks and models: 800 predictions do not mean 800 different emails. NIM receives synthetic non-job T1 messages under the explicit benchmark-only privacy exception (PRODUCT_SPEC 7.3), not the production routing policy.
- NIM/Gemma T2 preserves raw model JSON, then applies the same existing supported-label checks and source-time parser as the application. Thus temporal scores measure model plus deterministic application processing. Jev returns label/stage only and has no temporal score. Benchmark normalization parity is checked against the production classification entrypoint.
- This synthetic corpus and live scenario share an authoring process. Separate IDs and no exact unrendered template matches do not establish independence from related wording or scenario families. No unseen-real-email accuracy claim is made.

## Measured results

| Adapter | Task | Primary accuracy | All supported fields correct | Call failures | Raw label accuracy |
| --- | --- | --- | --- | --- | --- |
| gemma-e4b | T1 | 92.2% (59/64) | 92.2% (59/64) | 0/64 | Not applicable |
| gemma-e4b | T2 | 92.9% (195/210) | 91.0% (191/210) | 0/210 | 95.2% (200/210) |
| gemma-e4b | T3 | 100.0% (21/21) | 100.0% (21/21) | 0/21 | Not applicable |
| nim | T1 | 93.8% (60/64) | 93.8% (60/64) | 0/64 | Not applicable |
| nim | T2 | 92.4% (194/210) | 91.0% (191/210) | 0/210 | 94.8% (199/210) |
| nim | T3 | 100.0% (21/21) | 100.0% (21/21) | 0/21 | Not applicable |
| jev | T2 | 95.2% (200/210) | 95.2% (200/210) | 0/210 | 95.2% (200/210) |

- Primary accuracy means triage for T1, label only for T2, and all three extraction fields together for T3. A correct T2 label does not imply a correct stage or timestamp.

### T1 confusion matrices

| Adapter | True job → job | True job → not-job/failure | True non-job → non-job | True non-job → job/failure |
| --- | --- | --- | --- | --- |
| gemma-e4b | 43/43 | 0 | 16/21 | 5 |
| nim | 40/43 | 3 | 20/21 | 1 |

### Label recall by true class

| True label | Gemma e4b | NIM | Jev |
| --- | --- | --- | --- |
| application_received | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| outreach | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| invite | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| scheduling_update | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| deadline_reminder | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| offer | 76.2% (16/21) | 76.2% (16/21) | 100.0% (21/21) |
| rejection | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| recruiting_event | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| info_request | 100.0% (21/21) | 100.0% (21/21) | 100.0% (21/21) |
| other_job | 52.4% (11/21) | 47.6% (10/21) | 52.4% (11/21) |

### Stage, temporal and extraction details

| Adapter | Metric | Correct / applicable |
| --- | --- | --- |
| gemma-e4b | stage | 95.2% (20/21) |
| gemma-e4b | deadline | 90.9% (50/55) |
| gemma-e4b | event_start | 92.9% (39/42) |
| gemma-e4b | event_end | 92.9% (39/42) |
| gemma-e4b | company | 100.0% (21/21) |
| gemma-e4b | role | 100.0% (21/21) |
| gemma-e4b | applied_date | 100.0% (21/21) |
| nim | stage | 100.0% (21/21) |
| nim | deadline | 90.9% (50/55) |
| nim | event_start | 92.9% (39/42) |
| nim | event_end | 92.9% (39/42) |
| nim | company | 100.0% (21/21) |
| nim | role | 100.0% (21/21) |
| nim | applied_date | 100.0% (21/21) |
| jev | stage | 100.0% (21/21) |
| jev | deadline | Not applicable |
| jev | event_start | Not applicable |
| jev | event_end | Not applicable |

### Corpus truth versus application field contract

- The native tables above retain the stored corpus truth unchanged. One development rejection, `ca116ab675b4d968`, carries two historical final-interview timestamps. PRODUCT_SPEC 5.10/6.9 outputs event fields only for invite or scheduling_update. A correct rejection output therefore has null event fields. This is an evaluator/truth applicability discrepancy, not a lost future interview.
- The table below separately applies that documented field contract. It does not change labels, source emails or stored benchmark answers. Both versions remain inspectable in JSON; the failure inventory marks this case as a contract discrepancy.

| Adapter | Event start under application contract | Event end under application contract | All supported fields under application contract |
| --- | --- | --- | --- |
| gemma-e4b | 95.1% (39/41) | 95.1% (39/41) | 91.4% (192/210) |
| nim | 95.1% (39/41) | 95.1% (39/41) | 91.4% (192/210) |
| jev | Not applicable | Not applicable | 95.2% (200/210) |

- [Recorded-prediction production replay](../evidence/routing/benchmark-dev-production-replay.json) also runs the actual production triage function with Gemma's five saved false-positive predictions: the existing subscription rule returns not_job for all five. This is a deterministic code replay, not a new live-model or deployed result.

## Failure inventory and diagnosis boundary

- [Every failed prediction](../evidence/routing/benchmark-dev-failures.json) includes ID, corpus path, synthetic message, expected/actual fields, raw JSON, application JSON, model identity and attempt outcomes. The failure buckets below overlap when one prediction has several wrong fields; do not sum them as unique messages.
- Raw JSON means schema-validated/decoded model output before application label/time processing. Invalid HTTP response bodies are not saved; call-failure rows contain sanitized outcome/status and attempt metadata.
- T1 model inputs also differ by privacy tier: Gemma receives the raw unknown-class message; NIM receives factual-filtered/redacted synthetic benchmark text. These numbers do not isolate model identity alone.

| Adapter/task/field | Failed messages |
| --- | --- |
| nim:T2:label | 16 |
| gemma-e4b:T2:label | 15 |
| jev:T2:label | 10 |
| gemma-e4b:T1:triage | 5 |
| gemma-e4b:T2:deadline | 5 |
| nim:T2:deadline | 5 |
| nim:T1:triage | 4 |
| gemma-e4b:T2:event_start | 3 |
| gemma-e4b:T2:event_end | 3 |
| nim:T2:event_start | 3 |
| nim:T2:event_end | 3 |
| gemma-e4b:T2:stage | 1 |

## Latency and usage

| Adapter | Task | Median row ms | p95 row ms | Successful attempt median ms | Attempts / failed attempts | Measured attempt usage coverage | Input / output tokens observed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| gemma-e4b | T1 | 299.8 | 365.3 | 299.1 | 64 / 0 | 64/64 | 14560 / 544 |
| gemma-e4b | T2 | 1042.9 | 1550.1 | 1035.2 | 210 / 0 | 210/210 | 119055 / 12408 |
| gemma-e4b | T3 | 851.1 | 1066.6 | 850.4 | 21 / 0 | 21/21 | 4770 / 964 |
| nim | T1 | 2207.1 | 2465.1 | 270.0 | 64 / 0 | 64/64 | 16423 / 479 |
| nim | T2 | 2198.3 | 3115.4 | 694.6 | 210 / 0 | 210/210 | 188677 / 11499 |
| nim | T3 | 2229.4 | 2813.3 | 568.0 | 21 / 0 | 21/21 | 6992 / 895 |
| jev | T2 | 179.7 | 265.9 | 179.3 | 210 / 0 | 210/210 | 170880 / 37954 |

- Row time includes local orchestration, retries and deliberate NIM pacing (request starts at least 2.2 seconds apart). Attempt time is measured by the provider client. These are distinct measurements; row latency is not an unbiased provider-speed comparison.
- Ollama uses Gemma e4b, temperature 0, think=false, context 29000; NIM uses temperature 0, enable_thinking=false and max_tokens 1200. Initial cold load is not removed. GPU is shared with any deployed fallback traffic; no exclusive GPU reservation is claimed.
- Input/output tokens above sum observed attempt usage. Attempts with missing usage make totals incomplete. Actual dollar billing is not returned by these adapters; dollar cost is **unmeasured**, not $0. No unverified price equivalents are supplied.

## Jev assessment: candidate for inclusion

- **Jev merits discussion as a primary label/stage classifier.** Its raw label result is 200/210 (95.2%), compared with Gemma 200/210 and NIM 199/210 before application guards. It correctly labels all 21 offers, 21 rejections and 21 invites, and returns all 21 invite stages correctly. These are development observations, not held-out qualification.
- Its median successful attempt is 179.3 ms, versus NIM 694.6 ms and Gemma 1035.2 ms for their T2 calls. Jev returns label/stage only; those other T2 requests also ask for time text. A Jev-plus-NIM temporal route has not been measured, so this is not a demonstrated whole-pipeline speedup. Actual dollar billing is unavailable.
- All ten Jev disagreements are stored other_job messages predicted as application_received; these are the shared boundary cases awaiting label adjudication. That class recall against stored labels is 11/21 (52.4%); the label-boundary audit above must be resolved before attributing that entire gap to model quality.
- The five genuine-offer rejections come from the shared application source guard, which was not applied to Jev rows. Switching to Jev alone would not fix that shared guard. Its 21/21 raw offer recall must not be compared directly with the guarded 16/21 offer recall in the NIM/Gemma table.
- Recommendation: continue Jev qualification work; resolve the shared guard/parser defects and the administrative-message errors, assess calibration/escalation on development data, then measure the actual proposed Jev/NIM route and qualify it on frozen held-out data before enabling it. No inclusion decision or runtime switch was made by this evaluation.

## Jev calibration and qualification

- Calibration caveat: the ten shared label disagreements await adjudication. The confidence-bin error rates and the paired threshold calculation use those stored labels; their interpretation can change after a documented label audit.
- Jev overconfidence check: at least one populated confidence bin exceeds observed label accuracy by more than 10 percentage points. Bins and sample counts are saved in the analysis JSON. Small bins are descriptive.
- Jev confidence is its top-label probability, or the minimum label/stage probability for an invite. Calibration in the current scorer compares that combined confidence with **label-only correctness**; do not treat it as joint label-and-stage calibration.
- The 0.80 escalation threshold was held fixed. This run does not activate Jev, choose a calibrated production threshold, or execute the Jev→NIM escalation policy.
- The native T2 gate also requires 50 true rejection/offer/invite examples per class. Development has only 21 each, so its gate flag cannot qualify any T2 model even with perfect predictions. Judge development weaknesses from numerators/denominators, not that flag alone. Held-out qualification is still pending.

- At fixed confidence threshold 0.80, 13/210 (6.2%) cases would be sent to NIM; 9/10 Jev label errors are below the threshold and 1/10 are at or above it. Substituting the already saved NIM raw labels gives 200/210, compared with Jev alone at 200/210. This is a **paired offline counterfactual**, not an executed hybrid route. Correlated errors mean escalation is not automatically a fix. Full IDs and definitions are in the analysis JSON.

## Reproduction and evidence

- Dates in this title use America/Los_Angeles; result timestamps are UTC. Completed: 2026-11-04T03:28:16.988Z.
- The instructor PDF was added during the run via document-only cherry-pick `1ea7973`, from main `b5e4cc4`; evaluated source hashes did not change.
- Launch caveat: the PowerShell command wrapper returned exit 1 while the saved benchmark status is complete. Its log contains the Node experimental SQLite warning, not a benchmark fatal error. A local warning-only reproduction returned native Node exit 0 but PowerShell success=false under the same redirection. The original native exit code was not captured. Result completeness is established by the 800 validated checkpoints and integrity receipt, not a claimed clean launcher exit. Future invocations can use `node --no-warnings` to suppress that known warning; call failures still remain explicit scored rows.
- Evaluated code: `59057895001aea6f93aefdd5a324e612dba8754a`. Full source/corpus hashes, development IDs, settings, requested models and exact command template: [manifest](../evidence/routing/benchmark-dev-manifest.json). Actual responding identities are in each result/attempt.
- [Complete scored results](../evidence/routing/benchmark-dev.json); [incremental per-prediction checkpoints](../evidence/routing/benchmark-dev.json.rows.jsonl); [independently recomputed analysis](../evidence/routing/benchmark-dev-analysis.json); [failure inventory](../evidence/routing/benchmark-dev-failures.json); [integrity receipt](../evidence/checks/benchmark-dev-integrity.txt).
- JSON field guide: `truth` is the original stored answer; `raw_value` is schema-validated model output; `value` is the scored output (application-processed for Gemma/NIM T2, raw for Jev); `attempts` records responding identities, outcomes and measured usage. In the analysis, `contract_events` and `contract_all_fields_correct` separately apply the documented event-field contract. In the failure inventory, `spec_applicable_mismatches` and `disposition` identify the historical-event answer discrepancy. Native `billed_usd: 0` with `billing_measured: 0` means no billing measurement, not a measured zero charge.
- The [Ollama/GPU capture](../evidence/routing/benchmark-dev-ollama.txt) was taken after the Gemma block; it records current residency and hardware, not per-request peak memory.

```powershell
node tests/check.ts sim-benchmark
node simulator/src/cli.ts benchmark --model-adapter phase2 --models gemma-e4b,nim,jev --env-file "<MAIN_CHECKOUT>/deploy/.env" --split dev --output scratch/phase5-development/NEW_RUN.json --execute --confirm-scored
```

- Run from phase/5 with its locked npm dependencies installed and native Ollama serving gemma4:e4b. Use a new output path: scored evidence is reserved exclusively. The env file remains ignored and only supplies provider credentials/settings; no secret is stored in the report.
- Integrity checks verify exact eligible coverage, development-only IDs, unique predictions, recomputed metrics, checkpoint equivalence, unchanged corpus/source hashes and zero production-code diff from the baseline. They establish record integrity, not model quality.
- Missing comparisons: Gemma e2b (not installed), Jev T1 (unsupported by the current adapter), real agent-turn latency, deployed end-to-end routing, full held-out results and actual billed dollar cost.

## Instructions for the next agent

1. Read this report and the failure inventory before editing. Reproduce a failed development ID through the actual production task/pipeline entrypoint before attributing a standalone benchmark error to the deployed system.
2. Adjudicate the shared-ten label boundary before tuning for those examples. Separate wrong model output, application validation/time conversion, incorrect corpus truth, and service/schema failures. Do not change expected labels/times merely to make scores pass; record any independently verified authoring defect explicitly.
3. Fix only owner-authorized weaknesses. Use development data and targeted regressions; retain this baseline and give a new evaluated revision/output path to follow-up runs.
4. Audit cross-split template-family overlap and resolve the interpretation of the holdout before claiming generalization. Before final scoring, freeze prompts, rules, source validation and thresholds. Keep the 561 test rows out of the tuning loop. Report held-out failures rather than repeatedly tuning and replacing the test score.
5. Keep Phase 5 open and Jev disabled until actual held-out qualification and the remaining required comparisons are completed. Phase 6 operational/deployment evidence remains separate.
