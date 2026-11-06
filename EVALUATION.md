# Evaluation

This is a living explanation of how we develop and evaluate the assistant. Update it as the evaluation process changes. Detailed requirements remain in [PRODUCT_SPEC section 11](docs/PRODUCT_SPEC.md#11-evaluation-plan) and [SIMULATOR_SPEC section 15](docs/SIMULATOR_SPEC.md#15-offline-benchmark-corpus).

## Current development evaluation sequence

- This sequence covers component tasks on the same 231 development emails. It does not measure the full deployed assistant or qualify held-out performance. Dates below use America/Los_Angeles; evidence timestamps use UTC.
- The current NIM follow-up records the shared production/evaluation answer-format fix and its completed development measurement. It preserves the two full evaluations and their different scoring methods.

| Step | Date | What the record contains | Source |
| --- | --- | --- | --- |
| First full development evaluation | November 3, 2026 | Gemma e4b, NIM and Jev; 800 predictions at 5905789. This is the pre-fix baseline. | [First evaluation](reports/development-evaluation.md) |
| Answer/instruction audit and audited fixes | November 3–4, 2026 | Reviewed category boundaries, offer/time validation, prompt alignment and scoring; fix 31f8f5e and controlled validation at cc69928. | [Audit](reports/answer-key-instruction-audit.md), [fixes and checks](reports/audit-fixes.md) |
| Second full development evaluation | November 5, 2026 | Gemma e4b, NIM and Jev; 800 predictions at cc69928. This record exposes the NIM answer-format failures and the separate ending-parser regression. | [Second evaluation](reports/development-evaluation-after-fixes.md) |
| NIM diagnosis and follow-up | November 5, 2026 | The diagnosis reproduces NIM filling an answer template instead of returning the answer directly. The shared-client fix enforces the expected answer shape; the completed follow-up contains 295 NIM T1–T3 rows at 99bb774 and retains its remaining failures. | [NIM follow-up](reports/development-evaluation-nim-format.md) |

## Reading the measurements

- Compare raw model labels with raw model labels. The first report uses version-1 scoring; later reports use version 2, which applies source validation to every provider and grades time fields under the label/cancellation contract.
- Read application labels and UTC times separately from raw model choices and source-copy compliance. Correct application output can conceal a wrong model choice or an invented deadline that code withholds.
- Keep failed calls in accuracy denominators. A rejected answer shape is a call failure, not evidence that the model chose a particular wrong label. Failure reasons and measured token usage remain inspectable without saving private replies.
- NIM's client is shared by simulator evaluation and production jobs. Local production-entrypoint checks prove source behavior; only a verified rollout establishes what the cloud instance currently runs. [DEPLOYMENT.md](docs/DEPLOYMENT.md) owns that state.
- Every scored rerun freezes its revision, source/corpus hashes, model identities, settings and threshold, and retains unique task coverage, per-row checkpoints, attempts and the native process exit code. Earlier results remain intact.
- Billing without provider-supplied measurements is unmeasured, not zero. Jev remains disabled without qualifying held-out evidence. Existing reused wording prevents independent held-out qualification even when development accuracy improves.

## Training set and test set

We mirror the train/test structure used in machine learning, but **we are not training model weights**. We improve the system around the models: its instructions, routing rules, validation, parsing and other code.

| Dataset | Purpose | How we use it |
| --- | --- | --- |
| Training / development set | Find problems and improve the assistant | Run repeatedly, inspect answers and failures, make changes, then run again. |
| Test / final evaluation set | Measure the finished configuration | Hold back until the agents and pipeline are locked. Do not use its results to guide development before the final measurement. |

Here, “training” means development and tuning of the assistant, not fine-tuning the underlying models. Development benchmarks are allowed during that process. Unit tests are also separate from the held-out email test set.

## Lock the system before final evaluation

Before using the final evaluation emails, freeze and record:

- The selected models and their roles.
- Model instructions and category definitions.
- Routing rules, escalation thresholds and validation/parsing behavior.
- The code revision and dataset version.

The sequence is:

**Develop on the training set → lock the configuration → run the held-out test set → report the results.**

Record failures as well as successes. If we change the assistant because of test results, those examples have influenced development. A later independent final score needs fresh held-out examples; keep the original result rather than replacing it with a better score on the same emails.

## Keep the datasets separate

Different names or dates on the same email template do not make independent examples. Test wording must be separate from wording used during development. The existing overlap issue and qualification safeguards are recorded in [the audit fix handoff](reports/audit-fixes.md#data-boundary).

Final evaluation remains deferred until the configuration is locked and the held-out data meets those requirements. This document does not authorize a run.
