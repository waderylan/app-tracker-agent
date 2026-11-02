# Search simulator

Runs on the laptop using Node 22.18 or later. No npm packages or LLM calls are needed for planning, validation, delivery, comparison or the local UI. Saved scenario content is in data/. The cloud image excludes this directory.

## Current content

- The story basis is authoring/STORY.md; owner timing and coverage requirements live in [SIMULATOR_SPEC.md](../docs/SIMULATOR_SPEC.md).
- Canonical scenario: 100 applied records plus 8 sourced records, 60 companies, seven weeks, 452 emails and 49 background calendar entries. Five offers, two eight-round loops, the cancelled final and recruiter silence are included.
- Benchmark: 792 emails; 231 development and 561 test examples. Each job label and non-job mail has 51 test examples. The corpus is not delivered to Gmail.
- Rylan Wade approved the 50-example packet in authoring/REVIEW.md. Automated validation is separate from that review.

## Inspect and play locally

Run from the phase/5 worktree:

```powershell
node simulator/src/cli.ts validate
node simulator/src/cli.ts show --limit 10
node simulator/src/cli.ts ui --state scratch/phase5/local-run
```

Open http://127.0.0.1:4315. Play writes the saved synthetic messages to scratch/phase5/local-run/sink and advances the simulator clock. Pause, step, milestone seek, dry-run preview and confirmed reset use the same core. No assistant classifications are invented: the dashboard shows Not processed until a real journal is connected. Stop the server with Ctrl+C.

The default file sink does not run the assistant. For actual replay, provide the Phase 2-4 local pipeline adapter and a clock file:

```powershell
node simulator/src/cli.ts advance --state scratch/phase5/replay --pipeline-adapter PATH_TO_LOCAL_ADAPTER --clock-file scratch/phase5/replay-clock.txt --to 2026-09-15T02:00:00Z --step-minutes 10
```

The adapter exports environment="local", poll(options), briefing(at), recap(at) and health(). poll receives only clock and suppression flags: seeding, notifications, proposals, prep and search. It never receives the plan, answer key or authored artifacts. health returns pending_backlog and optionally gemma_ok. The clock file and the adapter must refer to the same local container clock. These pipeline jobs are not present in the Phase 1 base; fixture callbacks only verify the contract.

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

Seeding suppresses notifications, proposals, prep and searches. Upload the real pipeline's journal, ledger and routing outputs together under the Phase 6 brief. The simulator does not upload cloud state. Live refuses an unseeded history and never uses a replay clock. The deployed assistant's cron owns job execution. Keep the laptop awake for simulator delivery and Gemma inference.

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

The comparison joins Message-ID hashes and reports missing processing, triage confusion, label/stage/deadline differences, final statuses, invitation links, duplicate proposals and unapproved sends. Its canary scan covers the supplied journal/actions only; it is not the Phase 2 cloud-payload/transcript scan. Alert timing and briefing content need actual Phase 4 evidence and are reported as unmeasured until that integration exists.

Reset requires --confirm-reset. Real reset is restricted to recorded scenario messages/events and needs the same target confirmations. It may fail when the simulator token lacks Gmail modify scope; the current insert-only grant is intentionally not broadened. It does not silently remove pipeline journals or bucket state: a full assistant reset belongs to an authorized local adapter/Phase 6 state operation. Local file reset clears the fixture state and delivery receipts; saved authored content remains available for replay.

## Benchmark

The model adapter module exports adapters: an array of {name,tasks,infer}, with tasks T1, T2 and/or T3. infer(task,{subject,body,from,at}) returns {value,model,tokens_in?,tokens_out?,billed_usd?,confidence?}. model is the actual responding identity. T1 returns triage; T2 returns label, stage and supported deadline fields; T3 returns company, role and applied_date. The adapter must use Phase 2 clients and their timeouts. It receives no truth labels or corpus index.

```powershell
node simulator/src/cli.ts benchmark --model-adapter PATH_TO_PHASE2_ADAPTER --split dev --output scratch/phase5/benchmark-dev.json --execute --confirm-scored
node simulator/src/cli.ts benchmark --model-adapter PATH_TO_PHASE2_ADAPTER --split test --output evidence/routing/benchmark-test.json --execute --confirm-scored
```

Tune only on development data. Freeze prompts, structural signals and Jev threshold before the test run. Output reservation is exclusive: a scored result is not silently overwritten. Interrupted results retain their completed rows. Fixture adapters require --fixture and cannot produce real scored evidence. The runner reports latency, tokens, actual billed cost when supplied, class recall, extraction fields and Jev probability bins. List-price equivalents require current provider prices; no estimates or fabricated scores are inserted. Reported agent-turn latency and the Gemma hardware capture remain separate attended measurements.

## Checks and phase gate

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
```

The gate distinguishes local fixture evidence from actual account delivery and real scored results. A missing Phase 2 adapter leaves the full gate BLOCKED even when local checks pass. P5-6 real pipeline integration and P5-7 scoring must be completed when Phases 2-4 are available.
