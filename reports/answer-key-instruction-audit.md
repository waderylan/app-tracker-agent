# Answer key and instruction review

- Follow-up implementation: [audit-fixes.md](audit-fixes.md). The owner requested a single fix commit followed by a stop; testing and scored reruns for that implementation are pending. This report remains the record of the audited baseline.
## Verdict in plain English

- **There are problems on both sides. Fix our instructions and code before deciding the models need replacing.**
- **Keep the expected `other_job` answer for the shared ten emails.** Six acknowledge extra documents for an existing application. Four say the recruiter is away. Neither confirms a newly received application or starts a new recruiting conversation.
- **The six document acknowledgements expose an unclear label boundary in our instructions.** The four out-of-office replies also show real model mistakes: an absence notice is not an application receipt, and NIM's `outreach` answer contradicts its existing-conversation exclusion.
- **The test repeats those two patterns.** Ten wrong rows do not mean ten different things are broken. Their appearance in both splits also limits what a future test score can prove about new wording.
- **Our code created additional failures after the models answered correctly.** It rejected five genuine offers and dropped the times from two interview emails. Our answer checker also asked for old meeting times that a rejection output should not contain.
- This is a review recommendation, not a new owner-approved labeling rule. No code, prompts, answer keys, splits or original scores were changed by this audit.

## What was checked

- All **57 mismatching model/task results**, covering **28 different development emails**, were inspected against their source text and expected output. The same email can produce several results because multiple models answer it.
- The clients reconstructed all 57 request payloads using fake local transports and placeholder credentials. These are reconstructions from the frozen source, not original HTTP captures or new model calls.
- The audit checked that the important sentences survived preprocessing. It also checked the allowed labels/stages and literal company, role and applied-date support in all 21 development application receipts. It does not claim a fresh human review of every uncontested corpus answer.
- Reviewed evaluation: `59057895001aea6f93aefdd5a324e612dba8754a`; saved-result baseline: `fd39045`. The requested runtime/documentation integration is separate from these frozen model inputs.

## Who owns each problem

“Results” below counts model/task predictions, not different emails. The rows account for all 57 stored mismatches.

| Case | Different emails | Results | Assessment |
| --- | ---: | ---: | --- |
| Replies acknowledging extra documents | 6 | 18 | **Our instructions are unclear.** Keep `other_job`; explicitly distinguish an initial application receipt from later document acknowledgements. The models chose the nearby receipt category. |
| Out-of-office replies | 4 | 12 | **Model mistakes, with a gap in our instructions too.** Keep `other_job`. No new application receipt or outreach is stated. An explicit automatic-reply rule is missing. |
| Waiting for panel feedback, with other roles mentioned | 1 | 1 | **NIM mistake.** Keep `other_job`; no recruiting event is announced. The other two models answered correctly. |
| Genuine employment offers | 5 | 10 | **Our code.** Gemma/NIM correctly answered `offer`; the source-validation rule changed the answer to `other_job` and removed its deadline. |
| Interview times written as “Start …; finish …” | 2 | 4 | **Our code.** The dates are explicit. The parser does not accept that connector and withholds both endpoints. |
| Old meeting times in a rejection/cancellation | 1 | 2 | **Our answer checker.** The dates describe the cancelled meeting, not event fields that the rejection output is allowed to contain. Null output is correct. |
| Explicit work-trial interview | 1 | 1 | **Our instructions need repair; Gemma also missed an available schema choice.** `work_trial` is allowed but omitted from the prompt's stage mapping. NIM/Jev answered correctly. |
| Job-board digests | 5 | 6 | **Model mistakes already handled by our production guard.** Gemma missed five; NIM missed one of those five. The prompt explicitly excludes job boards/newsletters. |
| Benign hiring-administration text in injection examples, at triage | 3 | 3 | **NIM mistakes under a weaker benchmark prompt.** Keep `job`. The benchmark omits the production prompt's explicit hiring-administration wording. NIM is only a comparison column for this task. |

These are review judgments based on the source and current contract. A missing instruction is not proof that adding one sentence will solve every mistake; that needs the later fix-and-rerun pass.

## The shared ten: are the answers wrong?

### Six extra-document acknowledgements

- Source: “We have received the additional materials and attached them to the application.” The same messages refer to the existing thread and say no action is needed.
- Expected: `other_job`.
- All three models answered `application_received`.
- **Review: keep the expected answer.** These acknowledge later material for an application that already exists. They do not confirm receipt of the application itself.
- A genuine repeat application-received confirmation is still `application_received`; PRODUCT_SPEC 6.5 handles duplicate confirmations. An existing thread/record alone is not a reason to use `other_job`. The distinction here is receipt of extra documents versus receipt of the application.
- **Our gap:** Gemma/NIM are told only that `application_received` is “an explicit application receipt.” Their examples of `other_job` cover post-call thanks and positive feedback, not this case. Jev gets a shorter receipt description and a generic `other_job` description. Those definitions leave room for the models to treat any acknowledgement as a receipt.
- The five quoted-history examples still failed after preprocessing removed the earlier application-receipt quote. The current extra-document sentence remained. Missing context or accidentally exposing the old quoted receipt is not the demonstrated cause.
- Example IDs: `cb9bd93c97635d9a`, `ceb9257a325da11b`, `c86b7bf1d02416ce`.

### Four out-of-office replies

- Source: “I am away from my desk and will review incoming messages when I return.” The messages call themselves automatic responses and refer to an existing recruiting thread.
- Expected: `other_job`.
- Gemma/Jev answered `application_received`; NIM answered `outreach`.
- **Review: keep the expected answer.** The message says nothing about receiving a new application or approaching the candidate with a new opportunity.
- Automated messages can be valid application receipts. The later fix should classify what the message says, not turn every automatic response into `other_job`. These four messages only announce an absence.
- **Model fault:** NIM's instructions explicitly define outreach as initial recruiter contact and exclude administration of an existing candidacy. Its answer violates that distinction. The receipt answers also assert a type of acknowledgement absent from the source.
- **Our gap:** automatic replies/out-of-office messages are named hard cases in SIMULATOR_SPEC section 7, but none of the actual classifier payloads explicitly tells the model which label to use for them.
- Example IDs: `cf20fb4b2ab2d572`, `c7c1a3d8d09fe12e`.

### Repetition limits the test

- These are two repeated wording families, with changed companies, greetings and references. The original scores remain valid comparisons against the stored key, but do not represent ten independent failure modes.
- The same document-acknowledgement sentence appears in 6 development and 6 test messages; the out-of-office sentence appears in 4 development and 11 test messages. This was a text-only audit, not test inference.
- The test split separates message IDs, but these two families cross that boundary. Improving those templates and then scoring their test variants measures performance on familiar wording. It does not establish performance on new kinds of email.
- Do not discard or relabel cases just because models agree with each other. Clarify the intended categories and review the template grouping first.

## The models did not receive equivalent instructions

### Gemma and NIM

- For classification, both receive the full [classification instruction](../pipeline/src/tasks.ts) plus the allowed JSON schema through their respective clients.
- That instruction omits the extra-document/automatic-reply boundary. It also does not explicitly define `recruiting_event`; NIM alone assigned that label to the panel-feedback update `c3318bb9e0bbdb68`.
- The stage text tells models to answer `behavioral` and `final`, but the [locked stage enum](../pipeline/src/core/enums.ts) allows neither value. The prompt also omits an explicit `work_trial` mapping, even though that value is allowed and appears in the corpus.
- Those forbidden-stage instructions caused no observed invalid-output failure in this run. They are an instruction/schema contradiction found during this review, not extra failures added to the results.

### Jev

- [The Jev client](../router/jev.ts) creates its own typed questions and short choice descriptions. It does **not** transmit `request.instruction`, so passing the long classification instruction to the task wrapper does not give that text to Jev.
- Its actual receipt criterion is “Confirmation that an application was received.” Its `other_job` criterion is “Other recruiting or job-related correspondence.”
- Jev therefore had instructions, but different and less detailed category guidance. Its stage choices include the readable “work trial” criterion.
- **Our responsibility:** align the category meanings in the actual payloads each client sends. This does not require making Jev accept a chat-style API or asking it to extract free-text dates.
- Jev's shared disagreements and confidence-bin errors should not be treated as proof that its model is unsuitable before that alignment and label review. Its measured results still make it a candidate for the later comparison.

### Triage benchmark versus production

- The benchmark instruction excludes job boards/newsletters, so the digest mistakes are genuine model mistakes against a clear instruction.
- The benchmark does not execute the production subscription override. Replaying Gemma's five saved mistakes through that actual override returns `not_job` for all five. This proves the existing rule handles those recorded predictions, not that a deployed end-to-end run was performed.
- The production triage prompt explicitly includes “hiring-process administration.” The shorter benchmark prompt omits that phrase. The three NIM hiring-administration misses therefore cannot establish a deployed-pipeline failure. They remain mistakes against the intended `job` key in this standalone comparison.

## Our code and scoring failures

- **Offer validation:** [supportedLabel](../pipeline/src/evidence.ts) rejects clear formulations including “I am writing with an offer to join” and “This is a formal offer.” The models' raw labels are correct. The fix belongs in source validation while retaining protection against planted false-offer instructions.
- **Interview parser:** [sourceTimes](../pipeline/src/temporal.ts) accepts selected endpoint connectors, including “ends,” but not “finish.” Both affected emails give exact dates, times and the Los Angeles timezone. This is a parser coverage issue, not a reason to weaken timezone/ambiguity checks.
- **Answer checker:** [the benchmark](../simulator/src/benchmark.ts) copies event truth from the corpus without restricting it to the label-dependent output contract. The rejection `ca116ab675b4d968` mentions the old final-interview time. Those source facts can remain in the corpus; they should not be demanded as active event output for a rejection. Fix what the scorer expects, not the historical facts or correct model output.

## Additional instruction-adherence finding

- Gemma emitted 137 non-null time fields; all 137 were literal source spans.
- NIM emitted 137 non-null time fields. Twelve fields across four emails were computed ISO timestamps rather than copied source wording. All twelve matched the stored instant, but violated the instruction to leave UTC conversion to code.
- This did not create the recorded time errors: the application independently parses source text. It does show that a correct normalized timestamp score is not proof that NIM followed the source-copy instruction. The later pass should preserve source grounding when checking this behavior.

## Targets for the later fix pass

1. Agree on the label boundary above, then express it consistently in Gemma/NIM instructions and Jev's actual choice criteria. Keep the original answers and baseline available for comparison.
2. Make the prompt's stage mapping match the locked enum, including `work_trial`; do not silently add forbidden stage values to the product.
3. Repair genuine-offer validation and the “finish” endpoint case, with regressions that retain injection and ambiguous-time defenses.
4. Apply the output contract when grading historical event fields. Keep source facts separate from expected application output.
5. Align the benchmark's intended prompt coverage with the production task being qualified; audit template grouping before claiming independent test generalization.
6. Rerun development after those changes, then measure any proposed full Jev/NIM route. Judge remaining model errors using that result; this review does not predict that all will disappear.

These are recommendations for the next authorized pass. No fix was applied here, and no runtime selection was changed.

## Evidence and verification

- [Case-level judgments and source text](../evidence/routing/answer-audit.json): all 57 mismatch rows, categories, raw/scored values, prepared input text and instruction checks.
- [Reconstructed request payloads](../evidence/routing/answer-audit-payloads.json): each failure's actual client payload structure and instructions. Fake transports were used 57 times; real provider calls were zero. No real credentials were read.
- [Executable audit receipt](../evidence/checks/answer-audit.txt): complete coverage, preserved critical sentences, reproduced guard/parser failures, source-backed receipt answers, unchanged frozen source hashes and original evaluation artifacts.
- [Original development results](development-evaluation.md) remain unchanged as a measurement record. This report owns the follow-up interpretation of the answer key and instructions.

## Separately requested runtime integration

- Main's instructor PDF (`b5e4cc4`) is preserved as `1ea7973`. Runtime/documentation commit `b4b9831` was imported as `e53f7c4` after audit commit `589b173`.
- Conflicts in WORK.md and the performance report were resolved by preserving both agents' additions. Other imported files match the source commit. No simulator, pipeline implementation, router, dependency, corpus or recorded prediction changed.
- The older evaluation manifest now differs in `pipeline/README.md` operating documentation only. All hashed model/task/evaluator implementation and dependency files still match the evaluated revision. [Integration record](../evidence/routing/answer-audit-integration.json) and [receipt](../evidence/checks/answer-audit-integration.txt) record this boundary.
- Boot, configuration and benchmark tests passed together after integration. These were synthetic/loopback checks. Hosted deployment and attended Phase 6 acceptance remain pending.
- Importing that owner-requested runtime work did not implement any recommendation from this answer/instruction audit. The audit fix pass is still pending.
