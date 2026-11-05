# NIM development follow-up: answer format

- [EVALUATION.md](../EVALUATION.md) is the guide to the evaluation sequence: the original November 3 run, audited fixes, the November 5 second full evaluation and this NIM-only follow-up. This report owns the NIM diagnosis, shared-client fix and follow-up measurements.
- Scope: NIM T1–T3 on development only; 231 emails and 295 eligible model/task rows. The prior Gemma/Jev results remain separate. The held-out split, category rules, expected answers, corpus, threshold and unrelated parser behavior stay unchanged.
- Current status: the shared-client implementation and controlled verification pass; the real NIM follow-up is pending. The running cloud image is unchanged. Production source verification is not a deployment claim.

## Problem in plain English

- NIM often identifies the email correctly but puts the answer inside a copy of the answer template. For example, the reply contains an offer under `properties.label` instead of returning `label` directly. The program rejects that arrangement and the benchmark counts a failed call.
- Fix 31f8f5e expands the category instructions and changes the direct instruction "Return only the requested JSON" to "Follow the requested output schema." The client also places the schema in the written prompt while requesting arbitrary JSON. The provider accepts the template-shaped reply as valid JSON, but the application's stricter reader rejects it.
- The second full evaluation contains 13 NIM triage and 108 classification terminal failures. Its rejected bodies are unavailable, so no diagnosis assigns every historical failure individually. New isolated development probes reproduce answer-template confusion with valid category/time values, normal completion and room remaining in the output budget.

## Diagnosis and fix

- On four selected development cases with the same model, current instructions produce 0/4 usable answers; original instructions produce 4/4. Restoring only the old format sentence produces 2/4. Keeping the current category rules and enforcing the answer schema produces 4/4. These are diagnostic probes, not a new benchmark score.
- A separate controlled live request instructs the model to return one value while the required response format permits another. Arbitrary-JSON mode follows the written instruction; strict schema mode returns the permitted value. The primary endpoint enforces the format rather than merely accepting the parameter. [NVIDIA's documentation](https://docs.nvidia.com/nim/large-language-models/1.15.0/structured-generation.html) explains that arbitrary-JSON mode permits any valid JSON object.
- The fix lives in [router/clients.ts](../router/clients.ts), which both the benchmark adapter and production job factory use. Every NIM task sends its actual schema through strict `response_format.type=json_schema`; the written instruction requests answer fields directly and omits the inline schema copy. The task's category definitions and source rules remain intact.
- Local schema/date validation, redaction, bounded retries and HTTP-404 model backup remain active. A format error does not trigger a silent downgrade to arbitrary JSON or acceptance of a template-shaped answer.
- Rejection records use fixed reason codes for unreadable response JSON/text, wrong answer shape, invalid dates or missing model identity. They retain available token usage and allowlisted completion reasons. They exclude raw replies, arbitrary returned keys, email content and credentials.

## Verification and measurements

- [Controlled verification](../evidence/checks/nim-format-local.txt) passes 57 checks across router, task, time/source, privacy, Jev, benchmark, simulator integration, prep, follow-up and day-replay behavior. Six focused format checks cover both the benchmark adapter and the actual production job factory, temporal/writing schemas, rejected template-shaped answers, safe failure reasons/usage and strict formatting on backup/error paths. Services in these checks are synthetic; they do not measure real-model accuracy or hosted health. Existing fixture evidence is restored byte-for-byte.
- The NIM-only development rerun is pending. The completed record includes native exit, frozen revision/settings/source hashes, checkpoints/attempts, complete unique coverage, raw/application metrics, class/stage/time/copy results, latency/usage and a source-linked failure inventory.
- Existing known issues remain in scope as measurements, not additional fixes: Gemma receipt decisions, the ending-parser regression, and NIM category/source-copy mistakes. This run does not enable Jev or qualify independent held-out behavior.
