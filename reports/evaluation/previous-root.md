# Archived evaluation log

- Snapshot before the final-report rewrite. [Current evaluation](../../EVALUATION.md); [dated run index](README.md). Statements below describe their named run, not present deployment health.

## November 7 NIM evaluation: complete; late refusals remain

- Both native runs finish at frozen `ea04a09` (inference source matches repair `68cac81`), with unique coverage, preserved checkpoints and native exit 0. Code, settings, expected answers and corpus remain fixed. [Complete run and case inventories](../nim-evaluation-2026-11-07.md).

| Dataset | Predictions | Screening correct | Raw categories correct | Application categories correct | Complete extraction | Failed calls |
| --- | --- | --- | --- | --- | --- | --- |
| Development: 231 emails | 295/295 | 61/64 | 204/210 (97.1%) | 204/210 (97.1%) | 20/21 | One HTTP 502 |
| Final set: 561 emails | 718/718 | 143/157 | 475/510 (93.1%) | 479/510 (93.9%) | 42/51 | Seven HTTP 429 refusals |

- Classification has no failed calls. One final-set whitespace loop recovers through the existing retry. Refusals affect seven of the last 13 extraction calls; intervening requests still succeed. The first refusal is the 1,002nd full-benchmark HTTP attempt, after three successful preflight calls. No quota/reset headers identify a daily allowance or reset time.
- Raw labels improve from 195 to 204 correct on development and from 454 to 475 on the final set. Compare these directly. The final application score rises from 429 to 479, but repaired guards alone give 456 on yesterday's saved answers. Fresh model answers, availability and application repairs are separate effects.
- On the same 481 previously usable final-set classifications, raw correctness falls from 454 to 450. The higher full score comes from recovering correct answers on 25 previously failed cases. Response coverage improves; some model decisions regress.
- Offers and rejections reach 51/51 application recall. Invitations remain 48/51 (94.1%), below the 95% bar. Information requests regress from 34/51 to 27/51 raw recall; 24 are called general job updates. Time copying remains imperfect. All audited development acknowledgement, offer, start/finish and work-trial cases have correct application fields.
- NIM measurement is complete, not fully reliable or accepted. The actual Phase 5 gate stays blocked; the preserved combined record is partial. Reused wording and exposed final data still prevent a new independent held-out claim. Jev stays disabled. Billing is unmeasured. No deployment or Phase 6 work occurs.

## Phase 5 repair closeout

- Repair revision: `68cac81`. Shared application checks now retain valid offers, rejections and invitations; explicit ending/finishing interview endpoints parse correctly. NIM requests compact JSON and gets one changed-format retry for a detected whitespace loop. The strict schema, output allowance and existing Gemma/queue fallback stay intact.
- Controlled integration and saved-answer replay pass. Replay changes application labels from 477/510 to 507/510 for Gemma, 478/510 to 508/510 for Jev, and 429/510 to 456/510 for the latest NIM final-set retry. These are **application regression results on saved answers**, not new model scores or blind qualification; native results below remain unchanged.
- The bounded real development check gives Gemma 14/14 fully correct tasks. NIM answers screening, refuses extraction, then stops with 12 tasks unmeasured; no post-repair NIM classification accuracy is claimed. The [actual Phase 5 gate](../../evidence/checks/phase5-final-repairs-phase-gate.txt) records `LOCAL_GATE=PASS`, `PHASE_GATE=BLOCKED`. P5-7 remains blocked on usable qualifying provider measurements. [Repair closeout](../phase5-final-repairs.md) records the complete handoff. Jev stays disabled; these fixes are not deployed and Phase 6 is excluded.

## November 6 NIM retry: complete; provider refusals return

- Both NIM runs complete with unique coverage and native exit 0 at frozen revision f74add6. Code, prompts, models, settings, expected answers and both datasets remain unchanged. This measures service recovery and component accuracy; it does not retrain a model or test the deployed assistant.

| Dataset | Predictions | Screening correct | Raw categories correct | Application categories correct | Complete extraction | Failed calls |
| --- | --- | --- | --- | --- | --- | --- |
| Development: 231 emails | 295/295 | 62/64 | 195/210 (92.9%) | 195/210 (92.9%) | 21/21 | 8: seven cutoffs, one timeout |
| Final set: 561 emails | 718/718 | 134/157 | 454/510 (89.0%) | 429/510 (84.1%) | 5/51 | 75: 63 refusals, ten cutoffs, two timeouts |

- **NIM is not fully reliable.** NVIDIA starts returning HTTP 429 near the end of the final run, after about 1,000 recorded inference attempts in this session. It refuses 17 classifications and 46 extraction calls. The exact limit and reset time remain unmeasured. All five returned extraction answers are correct; refused calls have no model answer.
- The owner confirms the free NVIDIA NIM plan. Public guidance gives an upper limit of 40 requests per minute; catalog page data also contains 10,000/day wording, without confirming this account's daily allowance. NVIDIA documents demand-related refusals for our exact model. An hourly/daily cause and a 1,000/day cap remain unproven. [Sources and research](../final-evaluation-nim-retry-2026-11-06.md#free-tier-limit-research).
- Development raw classification falls from the previous 201/210 to 195/210 as failed calls rise from two to eight. Accuracy among usable replies stays almost unchanged. On the same 80 final-set classifications that return usable answers yesterday, today's raw correctness stays 78/80; the much larger full score primarily reflects better response coverage.
- Model and application problems remain separate: NIM misses 23 job emails during final-set screening and returns 27 readable wrong categories. The application changes 27 correct category decisions into wrong ones and repairs two wrong decisions. It discards 13 of NIM's 51 correct offer labels.
- [Development report](../development-evaluation-nim-retry-2026-11-06.md) and [final-set report](../final-evaluation-nim-retry-2026-11-06.md) own per-class, stage/time, source-copy, latency/usage, refused-case CSVs and failure inventories. [Evidence validation passes](../../evidence/checks/nim-retry-2026-11-06-final-validation.json). A separate 21-prediction attempt stops at the owner-requested pause and stays preserved; the resumed native run starts fresh.
- P5-7 now has complete NIM retry coverage, but service failures and category-recall failures still prevent acceptance. Gemma/Jev are not rerun; Jev remains disabled. Billing is unmeasured. Yesterday's partial results remain intact, and no fix pass follows this measurement.

## November 5 Phase 5 result: final measurement is partial

- P5-6 simulator acceptance passes. P5-7 has complete Gemma and Jev measurements; NIM stops at the owner request after provider refusals. The full Phase 5 gate remains blocked.
- The fresh test set has 561 emails. The run records 1,707 unique predictions out of 1,946 planned. The remaining 239 NIM predictions have no completed result. [Run protocol](../phase5-closeout.md), [measured tables](../performance-comparison.md), [validation](../../evidence/checks/phase5-final-validation.json).
- **NVIDIA refuses 238 requests with HTTP 429; four more time out.** A provider limit or quota is reached; the exact limit and reset time are unmeasured. These refusals reveal no model label. [Case IDs and sources: CSV](../../evidence/routing/benchmark-test-nim-unavailable.csv), [full evidence: JSON](../../evidence/routing/benchmark-test-nim-unavailable.json).
- **The application still rejects valid wording.** For both Gemma and Jev, its text checks change 30 correct labels into wrong labels: 5 invitations, 13 offers and 12 rejections. This is an application error. The models also make separate mistakes. No fix pass occurs after scoring.

| Model | Raw job labels correct | Application job labels correct | Call failures | Coverage |
| --- | --- | --- | --- | --- |
| Gemma e4b | 504/510 (98.8%) | 477/510 (93.5%) | 0 | All T1-T3 |
| NIM | 78/322 (24.2%) | 76/322 (23.6%) | 238 refusals + 4 timeouts | Partial; no T3 |
| Jev | 508/510 (99.6%) | 478/510 (93.7%) | 0 | All supported T2 |

- NIM returns correct raw labels on 78/80 usable classification replies. This uneven subset does not qualify the model or replace its scored denominator. Separately, NIM triage misses 19 job emails with no call failure.
- Gemma triage is 157/157. Extraction passes each field's bar: company 51/51, role 49/51, applied date 50/51. Complete extraction is 48/51. [Per-class, stage, time, copying, latency and usage results](../performance-comparison.md).
- Jev returns raw decisions quickly: median 204 ms. Its raw label/stage decision is correct on 507/510; the frozen 0.8 threshold retains 506/510, all jointly correct. Small lower-confidence bins exceed the overconfidence limit. Shared application errors still fail the rare-class bars, so Jev remains disabled in production.
- Actual billing is unmeasured, not $0. Captured usage and the dated Jev list-price equivalent remain separate.

## Phase 6 live checks

- Gemma connection repair, real agent tool calls, owner-approved Gmail/Calendar writes and restored state pass. The live scenario also reproduces the application offer error; local-day wording and one uncached interview-prep record remain wrong. NIM still refuses some calls. [Complete walkthrough and results](../phase6-live-walkthrough.md).
- These operational checks include repairs. They do not rescore the frozen component results above or establish the official 48-hour run. Additional-account testing remains deferred under the instructor question recorded in the walkthrough.

## Evaluation sequence

Dates use America/Los_Angeles; evidence timestamps use UTC. This is assistant development, not model-weight training.

| Step | Date | What the record contains | Source |
| --- | --- | --- | --- |
| First full development evaluation | November 3, 2026 | 800 predictions at 5905789; pre-fix baseline | [First evaluation](../development-evaluation.md) |
| Answer/instruction audit and fixes | November 3-4, 2026 | Category boundaries, offer/time checks, instructions and scoring; fix 31f8f5e, controlled validation at cc69928 | [Audit](../answer-key-instruction-audit.md), [fixes](../audit-fixes.md) |
| Second full development evaluation | November 5, 2026 | 800 predictions at cc69928; NIM answer-format failures and a separate time-parser regression | [Second evaluation](../development-evaluation-after-fixes.md) |
| NIM diagnosis and development follow-up | November 5, 2026 | Shared production/evaluation answer-format fix; 295 NIM predictions at 99bb774 | [NIM follow-up](../development-evaluation-nim-format.md) |
| Fresh held-out component measurement | November 5, 2026 | Frozen dda738f; Gemma/Jev complete, NIM partial and deferred; no post-score fixes | [Phase 5 closeout](../phase5-closeout.md) |
| Production walkthrough | November 5, 2026 | Real dedicated accounts; Gemma recovery, agent turns, human approvals and restart; failures and repairs retained | [Live results](../phase6-live-walkthrough.md) |
| NIM development and final-set retries | November 6, 2026 | Unchanged source at f74add6; 295 development and 718 final predictions complete; 63 late provider refusals; paused attempt stays separate | [Development](../development-evaluation-nim-retry-2026-11-06.md), [final set](../final-evaluation-nim-retry-2026-11-06.md) |
| Shared source/client repairs | November 6, 2026 | Repair 68cac81; controlled checks and saved-answer replay pass; bounded real NIM verification stops on refusal | [Repairs](../phase5-final-repairs.md) |
| Repaired-source NIM repeat | November 7, 2026 | Frozen ea04a09; development 295/295 and final set 718/718; classification completes; seven late extraction refusals remain | [Complete run](../nim-evaluation-2026-11-07.md) |

## Reading and preserving the evidence

- Compare raw model labels with raw model labels. The first development report uses version 1; later reports use version 2 with shared source validation and applicable time fields. The fresh final set also has different wording and case counts, so headline changes are not a before/after experiment on identical inputs.
- Keep model mistakes, provider failures and application changes separate. Correct application times can conceal wrong or missing model time fields. Copying compliance is separate from correct UTC conversion. Failed calls stay in attempted-row denominators; unfinished tasks are explicitly unscored.
- Development data guides changes to instructions, routing, parsing and validation. Final evaluation freezes source, models, settings, threshold and corpus first. Checkpoints, attempts, hashes and native exit codes preserve the measured configuration. A later NIM retry must retain this first-outcome record and identify its own time window; it must not silently replace refusals.
- The original corpus reuses wording across development and test. That wording still prevents independent held-out qualification. The fresh set preserves 231 development messages and uses separate blind authors and a reviewer for all 561 new test messages. Its automated audit detects no shared wording families; it does not prove every semantic similarity absent. Scenario facts remain reused and synthetic.
- This measures component tasks, not the complete assistant workflow. NIM triage is an offline synthetic-data comparison; undecided live mail stays local. Source verification does not establish deployment state; [DEPLOYMENT.md](../../docs/DEPLOYMENT.md) owns that state.
- Full requirements remain in [PRODUCT_SPEC section 11](../../docs/PRODUCT_SPEC.md#11-evaluation-plan) and [SIMULATOR_SPEC section 15](../../docs/SIMULATOR_SPEC.md#15-offline-benchmark-corpus). Phase 6 is the final phase; deployed acceptance, the 48-hour run and packaging remain separate.
