# Evaluation run history

- Phase 5 is complete by owner acceptance under [PRODUCT_SPEC L57](../../docs/PRODUCT_SPEC.md#111-offline-benchmark). [Completion record](../../evidence/checks/phase5-owner-acceptance-2026-11-07.json). No additional model calls are required.
- Start with the [current evaluation](../../EVALUATION.md). This index keeps the experiments in date order; historical reports describe their own frozen run.
- Dates use America/Los_Angeles. Evidence timestamps use UTC. NIM refusals spread the provider measurements across several days; retries never replace an earlier failed result.
- [Complete artifact catalog](runs.json) groups every preserved report and evaluation evidence file below by run, with its role and Git content ID. Original filenames stay stable for existing checks and links.

## Runs and checks

| Date | Run / record | Type | Result |
| --- | --- | --- | --- |
| 2026-11-02 | [50-email routing check](../../reports/routing-eval-50.md) | Real models in file-delivery harness | Fails privacy, classification, time and injection checks. |
| 2026-11-02 | [50-email routing follow-up](../../reports/routing-eval-50-fixed.md) | Real models on the same frozen cohort | 50/50 routed correctly; exposed development regression. |
| 2026-11-03 | [First full development evaluation](../../reports/development-evaluation.md) | Real models: Gemma, NIM, Jev | 800 predictions; original version-1 scoring. |
| 2026-11-03–04 | [Answer/instruction audit and controlled fixes](../../reports/answer-key-instruction-audit.md) | Audit, regression and replay | Reviews category meanings, source times and scoring; no new blind qualification. |
| 2026-11-05 | [Second full development evaluation](../../reports/development-evaluation-after-fixes.md) | Real models: Gemma, NIM, Jev | 800 predictions after audited fixes; NIM answer-format failures remain. |
| 2026-11-05 | [NIM answer-format diagnosis and follow-up](../../reports/development-evaluation-nim-format.md) | Provider diagnostics, controlled checks and real NIM development | 295 native development predictions; exploratory probes stay separate. |
| 2026-11-05 | [First separate final-set measurement](../../reports/phase5-closeout.md) | Real models: Gemma, NIM, Jev | Gemma/Jev complete; NIM stops on owner request. 1,707/1,946 observed rows; combined record remains partial. |
| 2026-11-05 | [Dedicated-account walkthrough](../../reports/phase6-live-walkthrough.md) | Operational checks; repairs during the walkthrough | Real account/tool/approval evidence; separate from component scores and the 48-hour run. |
| 2026-11-06 | [NIM development retry](../../reports/development-evaluation-nim-retry-2026-11-06.md) | Real NIM; unchanged pre-repair source | 295/295 predictions; eight failed category calls. |
| 2026-11-06 | [Paused NIM final-set attempt](../../evidence/routing/benchmark-test-nim-retry-2026-11-06-paused-report.md) | Real NIM; owner-requested pause | 21 completed predictions; preserved separately from the fresh resumed run. |
| 2026-11-06 | [Fresh NIM final-set retry](../../reports/final-evaluation-nim-retry-2026-11-06.md) | Real NIM; unchanged pre-repair source | 718/718 predictions; 63 refusals, ten cutoffs and two timeouts. |
| 2026-11-06 | [Free-tier limit research](../../evidence/checks/nim-retry-2026-11-06-free-tier-research.json) | Public-source research; no inference | Published guidance does not establish the account allowance or reset time. |
| 2026-11-06 | [Shared source/client repairs](../../reports/phase5-final-repairs.md) | Controlled integration and saved-answer replay | Valid category wording and interview endpoints recover; replay is not new model inference. |
| 2026-11-06 | [NIM whitespace diagnostics](../../evidence/routing/phase5-final-repairs-whitespace-compact.json) | Bounded provider experiments | Compact-output probe informs the repair; exploratory parameter probes do not prove enforcement. |
| 2026-11-06 | [Bounded repaired-source development check](../../evidence/routing/phase5-final-repairs-development.json) | Real Gemma and NIM on 14 selected tasks each | Gemma 14/14; NIM answers one task, refuses the second and leaves 12 unmeasured. |
| 2026-11-07 | [Repaired-source NIM development and final repeats](../../reports/nim-evaluation-2026-11-07.md) | Real NIM; source and settings frozen | 295/295 development and 718/718 final predictions; one HTTP 502, seven HTTP 429 refusals and one recovered whitespace loop. |
| 2026-11-07 | [Phase 5 completion](../../evidence/checks/phase5-owner-acceptance-2026-11-07.json) | Owner acceptance; no inference | Phase 5 is complete with existing results and limitations accepted. |

## Where records live

| Location | Contents |
| --- | --- |
| [EVALUATION.md](../../EVALUATION.md) | Current results and acceptance limits |
| [reports/](../) | Dated run reports, diagnosis and audit explanations |
| [evidence/routing/](../../evidence/routing/) | Native results, checkpoints, manifests, attempts, provider observations and case inventories |
| [evidence/checks/](../../evidence/checks/) | Integrity checks, controlled regressions, preflights and native gate outcomes |
| scratch/ (ignored) | Temporary runner/analysis scripts, downloaded research pages and duplicate working output; not submission evidence |

## Reading the history

- Native runs make new model calls. Saved-answer replay runs old replies through changed application checks. Controlled fixtures and exploratory probes do not measure general model accuracy.
- The artifact catalog pins the history at its recorded Git revision. Later completion notes do not change the original native results or their recorded outcomes.
- First-development scoring is version 1; later reports use version 2. Compare raw labels on matching task IDs before comparing application totals. The 561-email final set differs from development.
- The original November 5 combined record stays partial. Complete later NIM runs do not turn it into one complete three-model run or erase its refusals.
- [Previous root status log](previous-root.md) retains the detailed narrative removed from the current report. [Audit fixes](../audit-fixes.md), [repair closeout](../phase5-final-repairs.md) and [November 7 NIM report](../nim-evaluation-2026-11-07.md) retain the diagnoses and case-level comparisons.
- Local scratch folders nim-retry, phase5-final-repairs and nim-evaluation-2026-11-07 correspond to the November 6 retry, November 6 repair and November 7 repeat records above. Their durable outputs are cataloged; temporary files stay outside the tracked report.
- Reused wording prevents original held-out qualification. The separate final set is now exposed; later repairs/repeats are regression evidence. Jev remains disabled.
