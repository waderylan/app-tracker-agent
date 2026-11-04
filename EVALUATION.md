# Evaluation

This is a living explanation of how we develop and evaluate the assistant. Update it as the evaluation process changes. Detailed requirements remain in [PRODUCT_SPEC section 11](docs/PRODUCT_SPEC.md#11-evaluation-plan) and [SIMULATOR_SPEC section 15](docs/SIMULATOR_SPEC.md#15-offline-benchmark-corpus).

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
