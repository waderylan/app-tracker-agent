# Search simulator

Runs on the laptop using Node 22.18 or later. Planning, validation, delivery and the standalone UI use Node built-ins. Connecting the Phase 2 pipeline requires `npm ci` for the repository's locked TypeBox dependency and makes real model calls. Saved scenario content is in data/. The cloud image excludes this directory.

## Current content

- The story basis is authoring/STORY.md; owner timing and coverage requirements live in [SIMULATOR_SPEC.md](../docs/SIMULATOR_SPEC.md).
- Canonical scenario: 100 applied records plus 8 sourced records, 60 companies, seven weeks, 452 emails and 49 background calendar entries. Five offers, two eight-round loops, the cancelled final and recruiter silence are included.
- Benchmark: 792 emails; 231 development and 561 test examples. Each job label and non-job mail has 51 test examples. The corpus is not delivered to Gmail.
- Rylan Wade approved the 50-example packet in authoring/REVIEW.md. Automated validation is separate from that review.

## Inspect and play locally

Run from the integration/phase-2-5 worktree:

```powershell
node simulator/src/cli.ts validate
node simulator/src/cli.ts show --limit 10
node simulator/src/cli.ts ui --state scratch/phase5/local-run
```

Open http://127.0.0.1:4315. Play writes the saved synthetic messages to scratch/phase5/local-run/sink and advances the simulator clock. Pause, step, milestone seek, dry-run preview and confirmed reset use the same core. No assistant classifications are invented: the dashboard shows Not processed until a real journal is connected. Stop the server with Ctrl+C.

The default file sink does not run the assistant. The built-in Phase 2 adapter connects file delivery to the actual poll, router, model clients, journal and ledger:

```powershell
node simulator/src/cli.ts ui --state scratch/integration/ui --pipeline-adapter phase2 --env-file PATH_TO_IGNORED_ENV_FILE
node simulator/src/cli.ts advance --state scratch/integration/replay --pipeline-adapter phase2 --env-file PATH_TO_IGNORED_ENV_FILE --to 2026-09-15T02:00:00Z --step-minutes 10
```

The alias phase2 loads simulator/src/phase2-pipeline.ts and creates an isolated assistant workspace under the run directory. Its clock file is automatic unless --clock-file is supplied. It reads delivered RFC822 files and calendar state, never plan truth or labels. File-source thread IDs approximate Gmail grouping from normalized subjects; Google mode uses the actual Gmail IDs through Phase 2's read-only source adapter. Telegram notices are captured in a local file, not sent to the network.

Custom modules may export createPipelineAdapter(options), or environment="local", poll(options) and health(). briefing(at) and recap(at) are optional for custom adapters; the built-in phase2 adapter implements both actual Phase 4 jobs. Missing jobs are logged as job_unavailable and reported by show. poll receives clock and suppression flags: seeding, notifications, proposals, prep and search. health returns pending_backlog and optionally gemma_ok. Local HTTP fixtures verify the integrated adapter; existing two-email live model probes remain separate evidence.

The engine splits replay at briefing and recap boundaries and pauses delivery on backlog. Do not run two operations against one state directory. A crashed process can leave run.lock; inspect its PID before removing that file. Changing plan, targets, mode or live placement requires a separate run directory. Milestone seek only moves forward.

## Place a live window

The canonical plan is an authoring coordinate system. Choose one fixed ISO timestamp for showcase start, reuse it for seed and live, and keep the same run directory and target configuration. All authored date bindings and event dates shift together. Date-sensitive authored facts are bindings, not copied absolute strings. Fingerprints always check canonical events.

Copy config.example.json to an ignored file under scratch/phase5 and enter the dedicated test mailbox, recipient mailbox and calendar ID. Do not use the primary calendar. gog uses the existing simulator OAuth client; it manages authentication outside this repository.

Real account writes require explicit owner authorization and all of:

- --execute
- --config PATH_TO_PRIVATE_CONFIG
- --confirm-account EXACT_TEST_MAILBOX
- --confirm-calendar EXACT_TEST_CALENDAR_ID
- --journal-dir PATH_TO_READ_ONLY_PIPELINE_EXPORTS or a local pipeline adapter

```powershell
node simulator/src/cli.ts seed --state scratch/phase5/live-run --showcase-start FIXED_UTC_START --pipeline-adapter PATH_TO_LOCAL_ADAPTER --clock-file scratch/phase5/seed-clock.txt --config PATH_TO_PRIVATE_CONFIG --execute --confirm-account TEST_MAILBOX --confirm-calendar TEST_CALENDAR
node simulator/src/cli.ts live --state scratch/phase5/live-run --showcase-start FIXED_UTC_START --journal-dir PATH_TO_PIPELINE_EXPORTS --config PATH_TO_PRIVATE_CONFIG --execute --confirm-account TEST_MAILBOX --confirm-calendar TEST_CALENDAR
```

Seeding drains Phase 2 batches until the backlog reaches zero, suppressing notifications, proposals, prep and searches. It reports incomplete when processing stops making progress. Upload the real pipeline's journal, ledger and routing outputs together under the Phase 6 brief. The simulator does not upload cloud state. Live requires both delivered history and the completed-processing marker and never uses a replay clock. The deployed assistant's cron owns job execution. Keep the laptop awake for simulator delivery and Gemma inference.

Imports set INBOX and UNREAD and disable spam classification for fictional senders. Message-ID, reply references and ordinary matching subjects preserve threading. The implementation uses the requirements in [Google's thread guide](https://developers.google.com/workspace/gmail/api/guides/threads); actual imported fields are verified by the real probe. Calendar private properties identify scenario invitations across retries. Calendar operations request no attendee notifications. There is no email-send method in the delivery adapter.

## First real delivery check

```powershell
node simulator/src/probe.ts
node simulator/src/probe.ts --execute --config PATH_TO_PRIVATE_CONFIG --confirm-account TEST_MAILBOX --confirm-calendar TEST_CALENDAR --output scratch/phase5/delivery-probe.json
```

The first command is a dry run. The second imports two probe emails, creates and inspects one invitation, then deletes the invitation. Probe emails remain because the insert-only grant cannot trash mail. The redacted receipt records check booleans without credentials or account identifiers. The first accepted probe is saved in evidence/checks/sim-delivery-google.json.

## Compare and export

```powershell
node simulator/src/cli.ts compare --state scratch/phase5/local-run --journal-dir PATH_TO_PIPELINE_EXPORTS --output scratch/phase5/comparison.json
node simulator/src/cli.ts export --state scratch/phase5/local-run --output scratch/phase5/delivery-export.jsonl
```

The comparison joins Message-ID hashes and reports missing processing, triage confusion, label/stage/deadline differences, final statuses, invitation links, duplicate proposals and unapproved sends. Its canary scan covers the supplied journal/actions only; it is not the Phase 2 cloud-payload/transcript scan. This comparison does not score alert timing or report content. The separate `node pipeline/phase4.ts verify` checks an actual day replay and saves report transcripts.

Reset requires --confirm-reset. Real reset is restricted to recorded scenario messages/events and needs the same target confirmations. It may fail when the simulator token lacks Gmail modify scope; the current insert-only grant is intentionally not broadened. Connected local-file reset clears the adapter's isolated journal/ledger and notices as well as the deliveries, so replay can process the same messages again. Google mode refuses assistant-state reset; it never removes remote bucket journals. Saved authored content remains available for replay.

## Benchmark

The audited fixes and their checks are recorded in [audit-fixes.md](../reports/audit-fixes.md). [EVALUATION.md](../EVALUATION.md) records the evaluation sequence. Version 2 separates raw labels, application validation, source-copy compliance and Jev raw label/stage calibration. Historical source times remain in source_truth; only applicable active fields are graded.

The [Phase 5 repair closeout](../reports/phase5-final-repairs.md) records later source/client repairs and bounded development verification. Its saved-answer replay is regression evidence, not fresh inference or independent qualification. Original scored files remain unchanged; separate provider retries are not silently merged into an earlier score. NIM whitespace recovery uses the shared production client and does not substitute Gemma answers into NIM component scores.

Every new benchmark computes body/sentence family overlap after removing greetings, footer identifiers and bound facts. Development runs report the overlap; real test runs refuse it before inference. The existing corpus contains reused families and is retained unchanged for development/regression. Independent held-out qualification requires fresh unexposed wording; the guard does not make existing test variants independent. The phase gate also checks the integrity snapshot against the current corpus.

`--corpus-dir` selects a directory containing `corpus-plan.json`, `corpus-index.jsonl` and `corpus/`. The default remains `simulator/data`. Fresh qualification wording lives separately under `simulator/data/qualification`; its development messages retain the original text. The scored record names its selected directory. The phase gate reloads it, checks the frozen integrity hash, minimum class counts, required model/task bindings and complete unique coverage. Failed calls count as predictions and remain incorrect. Missing billing does not invalidate an otherwise measured report.

Development evaluation: [results and next-agent instructions](../reports/development-evaluation.md). It scores only the 231 development emails and preserves the held-out split. The report distinguishes standalone model tasks from deployed/end-to-end behavior, raw predictions from application outputs, and corpus-answer discrepancies from application failures.

The model adapter module exports adapters: an array of {name,tasks,infer}, with tasks T1, T2 and/or T3. infer(task,{subject,body,from,at}) returns {value,model,tokens_in?,tokens_out?,billed_usd?,confidence?}. model is the actual responding identity. T1 returns triage; T2 returns label, stage and supported deadline fields; T3 returns company, role and applied_date. The adapter must use Phase 2 clients and their timeouts. It receives no truth labels or corpus index.

The built-in --model-adapter phase2 uses the existing Phase 2 clients and task schemas. Default bindings: gemma-e4b and NIM on T1-T3; Jev on its supported label/stage task T2. --models selects a comma-separated subset. gemma-e2b is optional and must already be installed. No model is downloaded automatically. The integration run did not execute the full benchmark or qualify Jev as primary.

The adapter preserves schema-validated raw outputs and routing attempts. All T2 labels/stages pass through the same application source validation; Gemma/NIM also return source time fields for application UTC conversion. Jev remains label/stage only. NIM client calls are paced at least 2.2 seconds apart. `<output>.rows.jsonl` checkpoints each completed prediction; sanitized failures remain in accuracy denominators. The final JSON is the scored record. T2's minimum-class-count gate cannot qualify a development split with only 21 examples per class.

```powershell
node simulator/src/cli.ts benchmark --model-adapter PATH_TO_PHASE2_ADAPTER --split dev --output scratch/phase5/benchmark-dev.json --execute --confirm-scored
node simulator/src/cli.ts benchmark --model-adapter PATH_TO_PHASE2_ADAPTER --split test --output evidence/routing/benchmark-test.json --execute --confirm-scored
```

Tune only on development data. Freeze prompts, structural signals and Jev threshold before the test run. Output reservation is exclusive: a scored result is not silently overwritten. Interrupted results retain their completed rows. Fixture adapters require --fixture and cannot produce real scored evidence. The runner reports latency, tokens, actual billed cost when supplied, class recall, extraction fields and Jev probability bins. List-price equivalents require current provider prices; no estimates or fabricated scores are inserted. Reported agent-turn latency and the Gemma hardware capture remain separate attended measurements.

## Checks and phase gate

Phase 5 is complete by owner acceptance under [PRODUCT_SPEC L57](../docs/PRODUCT_SPEC.md#111-offline-benchmark). The automated gate below retains its original measurement criteria and historical output; the [completion record](../evidence/checks/phase5-owner-acceptance-2026-11-07.json) records the accepted phase status. No model score or qualification artifact is rewritten.

```powershell
node tests/check.ts simulator
node tests/check.ts sim-validate-tool
node tests/check.ts sim-validate
node tests/check.ts sim-corpus
node tests/check.ts sim-delivery
node tests/check.ts sim-advance
node tests/check.ts sim-benchmark
node tests/check.ts sim-ui
node simulator/src/cli.ts gate
node simulator/integration.ts verify
```

The gate distinguishes local fixture evidence from actual account delivery and complete real scored results. [EVALUATION.md](../EVALUATION.md) records current coverage and blockers. The stopped benchmark retains its native reservation/checkpoints and an explicitly partial snapshot; independent Jev completion is separate. A combined observed record is analysis, not complete three-model evidence. Phase 4 acceptance is checked by `node pipeline/phase4.ts gate`. Historical integration probes remain in evidence/checks/phase2-5-integration.txt and phase2-5-live.json.

`node simulator/integration.ts verify` reruns Phase 2, Phase 1 regressions and simulator/integration suites locally. `node simulator/integration.ts gate` checks their saved evidence, the two-email live result and ancestry of both source branches. Neither command makes new account writes or launches a full model benchmark.

## Read-only run evidence viewer

- `node simulator/src/cli.ts ui --viewer-export evidence/48h-run/v1-export --port 4315`
- Opens only on `127.0.0.1`. Select a delivered email to inspect exact source, processing-run, model, record, calendar and Telegram receipts.
- Viewer mode constructs no delivery adapter and refuses every POST. It reads an export copy; refresh the copy through the authorized exporter for newer observations.
- Observation time and age are visible. Authored previews are templates, not Gmail readbacks. A missing receipt is displayed explicitly. Rule-based triage need not have a model receipt.
