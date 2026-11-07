# Evaluation

Results as of November 7, 2026.

**Phase 5 is complete.** Rylan Wade accepts the existing implementation and reported results under [PRODUCT_SPEC L57](docs/PRODUCT_SPEC.md#111-offline-benchmark). No additional model runs are required.

The assistant reads fictional job-search emails, identifies the hiring step, and extracts details for tracking and scheduling. This evaluation measures those component tasks. It does not measure the complete deployed assistant or the required 48-hour run.

## What is tested

| Task | Question | Models |
| --- | --- | --- |
| Screening | Is the email job-related? | Gemma, NIM |
| Classification | Which category and interview stage apply? What deadlines or interview times are stated? | Gemma, NIM; Jev returns category/stage only |
| Extraction | What are the company, role and application date? | Gemma, NIM |

- Development uses 231 emails. The final set uses 561: 51 examples per job category and 51 non-job emails. Screening covers the 157 emails that sender rules cannot classify; classification covers 510 and extraction 51.
- Models: local Gemma 4 e4b (`gemma4:e4b`), NVIDIA Nemotron 3.5 Lightning (`nvidia/nemotron-3.5-lightning-30b-a3b`), and TypeSafe Jev (`typesafe-ai/jev-1.14.0`) through Vercel AI Gateway. Gemma/NIM thinking is off. Jev confidence threshold is 0.8.
- Free NVIDIA NIM refusals require testing across November 5–7. Each run keeps its own results, failures and settings. The account's exact limit and reset time remain unknown. [Run history](reports/evaluation/README.md).

## Current results

Raw results are the model's category choices. Application results include software checks against the email. Gemma/Jev application results below replay their saved November 5 answers through repaired checks; they are not fresh model runs. NIM uses fresh November 7 answers and repaired code. These are separate measurements, not one combined run.

| Model / answer date | Raw categories correct | Application categories correct |
| --- | --- | --- |
| Gemma / Nov 5 | 504/510 (98.8%) | 507/510 (99.4%); saved-answer replay |
| NIM / Nov 7 | 475/510 (93.1%) | 479/510 (93.9%); fresh run |
| Jev / Nov 5 | 508/510 (99.6%) | 508/510 (99.6%); saved-answer replay |

### Raw recall by category

Recall counts how many emails of each true category receive the right category. Every category has 51 examples.

| Category | Gemma | NIM | Jev |
| --- | --- | --- | --- |
| Application received | 48/51 | 50/51 | 50/51 |
| Recruiter outreach | 51/51 | 50/51 | 51/51 |
| Interview invitation | 51/51 | 48/51 | 51/51 |
| Scheduling update | 51/51 | 50/51 | 51/51 |
| Deadline reminder | 51/51 | 51/51 | 51/51 |
| Offer | 51/51 | 51/51 | 51/51 |
| Rejection | 51/51 | 51/51 | 51/51 |
| Recruiting event | 51/51 | 51/51 | 51/51 |
| Request for information | 51/51 | 27/51 | 51/51 |
| Other job update | 48/51 | 46/51 | 50/51 |

### Screening, time and extraction

| Check | Gemma | NIM | Jev |
| --- | --- | --- | --- |
| Screening correct | 157/157 | 143/157 | Not supported |
| Interview stage correct | 49/51; replay | 48/51 | 50/51; replay |
| Deadline correct | 127/127; replay | 122/127 | Not supported |
| Interview start / end correct | 92/95 / 92/95; replay | 91/95 / 91/95 | Not supported |
| Emitted times copied from source | 304/304 | 288/311 | Not supported |
| Company correct | 51/51 | 43/51 | Not supported |
| Role correct | 49/51 | 43/51 | Not supported |
| Application date correct | 50/51 | 44/51 | Not supported |
| All extraction fields correct | 48/51 | 42/51 | Not supported |

The application converts source times to UTC. Correct application times do not prove the model follows copying instructions. Copying counts emitted fields only; missing fields remain failures in the applicable accuracy checks. [Replay evidence](evidence/routing/phase5-final-repairs-replay.json), [fresh NIM results](reports/nim-evaluation-2026-11-07.md).

## What the results mean

- Gemma meets the screening and company/role/date accuracy targets. It finds all 106 job emails and rejects all 51 non-job emails in the final screening sample. Live screening stays local; NIM screening here is a synthetic-data comparison.
- NIM classification reaches 93.9% after application checks, above the 90% target. Offers and rejections are 51/51. Invitations are 48/51 (94.1%), accepted for Phase 5 completion. It mistakes 24 requests for information for general job updates.
- NIM has no failed classification call. One answer fills with blank space and succeeds on the existing retry. NVIDIA refuses seven final extraction calls (HTTP 429); one development extraction call gets a server error (HTTP 502). Failed calls stay in the scores.
- Shared checks now retain valid offers, rejections and invitations, and parse ending/finishing interview times. Replayed application results preserve every correct model category. All audited development acknowledgements, five offers, two start/finish interviews and the work trial have correct application fields. [Repair checks](reports/phase5-final-repairs.md).
- Jev has the strongest raw category result and the shortest classification calls. At threshold 0.8, 506/510 saved decisions are retained and all have the correct category/stage. Its confidence is too high in small lower-confidence groups. Jev remains disabled.

## Speed, usage and cost

Times show a typical successful model call (median) and the time within which 95% finish (p95), in milliseconds. They exclude benchmark spacing, retries and full assistant turns. Tokens measure text processed; totals include measured rejected attempts.

| Model / task | Median / p95 ms | Input / output tokens | Attempts with usage |
| --- | --- | --- | --- |
| Gemma / screening | 557 / 746 | 36,218 / 1,438 | 157/157 |
| Gemma / classification | 1042 / 1694 | 435,385 / 29,426 | 510/510 |
| Gemma / extraction | 1064 / 1127 | 10,787 / 2,330 | 51/51 |
| NIM / screening | 308 / 643 | 43,920 / 1,321 | 157/157 |
| NIM / classification | 653 / 1490 | 453,699 / 25,709 | 511/511 |
| NIM / extraction | 729 / 1084 | 11,601 / 1,531 | 44/51 |
| Jev / classification | 203 / 298 | 1,128,524 / 92,111 | 510/510 |

- NIM benchmark rows take about 2.2 seconds each because requests are spaced. Complete assistant response time is a separate measurement.
- Actual billing is **unmeasured**, not $0. Gemma uses local hardware; NIM has no verified per-token price for this endpoint. Jev's saved November 5 rate gives a $0.047398 list-price equivalent, not a measured charge. [Cost reference](reports/performance-comparison.md#cost).

## Phase 5 completion and evidence

- Phase 5 is complete by owner acceptance of the current results and limitations. [Completion record](evidence/checks/phase5-owner-acceptance-2026-11-07.json). Local implementation and [run-integrity checks](evidence/checks/nim-evaluation-2026-11-07-validation.json) pass. The [saved automated gate](evidence/checks/nim-evaluation-2026-11-07-phase5-gate.txt) retains its original blocked result; owner acceptance does not rewrite it as a passing measurement.
- Original development/test wording is reused, which prevents independent held-out qualification. The separate final set has no detected wording-family overlap, but it is now exposed and used after repairs. Current repeats and saved-answer replay do not establish a new blind test.
- [Dated run index](reports/evaluation/README.md) organizes the experiments, diagnostics, paused attempts and failure inventories. Original outputs stay unchanged. [Deployment status](docs/DEPLOYMENT.md) and [live walkthrough](reports/phase6-live-walkthrough.md) are separate from this component evaluation.
