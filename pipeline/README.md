# Phase 2 pipeline

Phase 3 shared adapters: createWeatherClient in src/adapters/weather.ts exposes forecast(days); createSearchClient in src/adapters/research.ts exposes search(query) and searchMany(queries, recordId). Pass the same runtime config, project clock, caller (poll/plugin) and private API key. Use fixture HTTP transports for tests. Search clients coordinate the shared local daily budget, read both search streams and cache normalized queries for 24 hours. Queries accept ordinary role and interview-preparation wording without a fixed vocabulary; private or invalid queries are refused before transport and logged as [blocked]. Results are untrusted web data. No fetch/extract or send path is provided.

Gateway approvals share the existing poll lock as well as the gateway action lock, preventing poll supersession while approval checks or writes run. Busy commands refuse and may be retried. Consumed approval intents must never be retried as effects. Draft hashing and source binding are exported by plugin/actions.ts for later scheduled-draft integration.

The pipeline runs locally through these entry points and on the Phase 4 instance through five command jobs. Current deployment state is owned by [DEPLOYMENT.md](../docs/DEPLOYMENT.md).

`router/clients.ts` exports native Ollama and NIM clients. Supply NIM credentials in memory from the environment. NIM retries its configured backup only on HTTP 404. Responses must identify the responding model and pass the requested schema. Transport errors expose status categories, never provider bodies.

`router/router.ts` appends validated routing decisions through a supplied callback. Unknown-mail triage and non-job summaries use Gemma only. Cloud clients require a source-bound redacted job input from `redact`; maps stay in memory.

The local flag at `$STATE/simulate-429` contains `jev`, `nim`, or both, one per line. Listed providers return simulated 429 without network calls. Removing the file restores normal routing. `node tests/check.ts router` exercises both flags, local fallback and flag removal; its JSONL evidence is `evidence/routing/ratelimit-sim.jsonl`. These are fixture calls, not live model qualification.

`canaryGuard` scans outgoing cloud payloads and reports only `{email_id, hit}`. A hit blocks the request. `scanSqliteFiles(files, canaries)` opens transcript databases read-only and returns counts without text. `node tests/check.ts canary-scan` checks zero-hit fixture payloads and SQLite transcripts, plus deliberately contaminated negative controls. It does not claim a deployed transcript scan.

`createFixtureSources(messages, events)` provides `MailSource.list(since)`, `get(id)`, and `CalendarSource.list(start,end)`/`create(event)` in memory. `Mail` uses `id`, `messageId`, `threadId`, `from`, `subject`, `receivedAt`, `body`, optional `inReplyTo` and `references`. `CalendarEvent` uses `id`, `title`, `description`, `start`, `end`, optional `allDay`/`transparent`. Timestamps are UTC strings. Bodies exist only in source fixtures and process memory.

`createGogSources({run:gogExecutor({account,client:'pipeline'}),calendarId})` uses message-level search, follows page tokens, and fetches raw messages into memory. The executor runs `--readonly --gmail-no-send` and accepts only message search/get and calendar event listing. Calendar creation is refused; approved external writes belong to Phase 3. The fixture source permits in-memory creation for approval-path tests.

`node pipeline/phase2.ts sources <ignored-env-file>` runs a live read-only probe using `TEST_GMAIL` and `TEST_CALENDAR_ID`. Evidence `evidence/checks/sources-live.json` contains booleans/counts only. It verifies calendar listing; an empty result does not verify a live event's normalization. Fixture tests cover MIME, threading headers, pagination and all-day dates across daylight saving.

`poll(options)` in `src/poll.ts` accepts the validated Phase 1 runtime configuration, mail/calendar sources, model clients, Telegram sink, optional clock, `batchSize` (positive integer, default 25) and `seeding` (default false). It uses the existing per-day JSONL streams and a local disk lock. `node pipeline/phase2.ts poll <runtime-file> [ignored-env-file]` runs local read-only gog sources and writes notices to a local Telegram file sink. It registers no jobs and sends nothing externally.

Poll reads source headers into an in-memory index to rebuild thread links and source receive times, then drops each fetched body. Inbox history must remain available; this trades repeated reads for keeping the shared schemas unchanged. It retries pending/failed work in batches and retries abandoned claims after 15 minutes. A local SQLite transaction guards lock acquisition and stale takeover across processes; its separate `poll-lock.sqlite` stays off the bucket and outside snapshots. A live process retains its lock even if an inference call lasts longer than the stale age. Overlaps create unique local skip receipts; the next lock holder reports them without writing concurrently to the journal. An explicit clock wins; otherwise the runtime clock file or `CLOCK_FILE` uses the Phase 1 clock.

`email_processed` is the durable processing intent. Record metadata is appended first, then the intent, then idempotent state effects, notices and `done`. Recovery uses that original intent and its preceding record state, avoiding another classification and duplicate history. Telegram failures leave the saved intent pending. Raw bodies and redaction maps never enter these streams. Non-job entries contain only the local summary.

Provider health booleans retain the last observed result across polls, starting false until checked. Routing lines identify actual attempts; an idle poll does not claim fresh model reachability.

Use `redactMail(mail)` for cloud requests, agent email reads and re-fetched draft restoration. It fixes header/body ordering so token numbers agree across callers. Restore with the draft's source email ID and that source's freshly derived map; never combine maps. Compact phone numbers and hourly/yearly amounts without a currency symbol also redact.

Gateway actions fold into journal entries once per `(action_id, type)`. `/jobstatus` corrections are code actions. KB proposals obey key/value bounds and the daily cap; `USER.md` is regenerated from the KB journal after every poll, preserving other sections and recovering interrupted file writes. `reduceRecords(journal, actions, metadata?)` supports optional in-memory `{threadId, receivedAt}` metadata for source-time thresholds; without it the journal timestamp is the available inbound-time fallback.

`reconcileCalendar` fetches one snapshot covering retained invitation times and the next 30 days. Matching uses a company key and a start within five minutes. Existing invitation IDs stay authoritative through snapshot reschedules/deletions; background events remain unlinked. `currentRecordEvents(records, snapshot)` projects current event times and removes deleted events from the returned view; historical journal entries remain append-only.

Email-only invitations create one `p` proposal with conflicts and a 24-hour expiry. A failed notice retries the existing proposal. Seeding suppresses proposals and notices, and later live reconciliation can propose future invitations. `pendingCalendarProposals(actions, journal, now)` returns only the latest unexpired, unhandled proposal per record; Phase 3 approval handlers must use this selector so replaced proposals cannot be approved. Confirmed `calendar_created` actions link the actual snapshot event. No unconfirmed proposal is a linked interview event. Cancellation notices require an explicit cancellation in the source message; missing times are not interpreted as cancellation.

`createJevClient` uses the pinned evaluate API and returns label, stage, probabilities-derived confidence, response model and usage. Confidence is the selected label probability, or the lower of label/stage probabilities for an invite. Malformed distributions and gateway/credit failures fall to NIM. High-confidence Jev decisions still use NIM for temporal fields. Below-threshold decisions use NIM's full classification; NIM failure uses provisional Gemma, then queues.

Jev stays closed by default. The existing runtime `jev.gatePassed` switch alone cannot enable it: `poll` also needs `jevQualification`, validated by `qualificationSchema` in `router/gate.ts`. Missing evidence, insufficient test counts, failed bars or a changed threshold retain NIM. `calibrate(devRows)` bins `{confidence, correct}` observations. Overconfidence beyond the spec's tolerance switches escalation to structural signals. These functions do not perform or claim a scored benchmark.

Phase 5 can consume these entry points without changing shared JSONL contracts:

The combined branch provides `simulator/src/phase2-pipeline.ts` and `simulator/src/phase2-models.ts`. The simulator aliases `--pipeline-adapter phase2` and `--model-adapter phase2` load their factories. File replay runs this poll against decoded simulator RFC822 messages and calendar state; a separate workspace under the run directory owns its journal and ledger. No plan labels are passed to the pipeline or model inputs. See `simulator/README.md` for connected UI and CLI commands.

```ts
import { createTasks } from './src/tasks.ts';
import { createRouter } from '../router/router.ts';
import { calibrate, assessJevQualification } from '../router/gate.ts';
import { poll } from './src/poll.ts';

const router = createRouter({ clients, clock, runId, append, flagFile });
const tasks = createTasks({ router, domains }); // NIM primary; local T1/T3
const triage = await tasks.triage(mail, trackedThread);
const classification = await tasks.classify(mail);
const fields = await tasks.extract(mail);

// Phase 5 supplies real held-out metrics; no qualifying artifact is bundled here.
const qualification = {
  v: 1, kind: 'jev_qualification', split: 'test',
  scored_at: clock.now().toISOString(), corpus_sha256: corpusHash,
  threshold, threshold_frozen: true, counts: testCounts,
  label_accuracy: labelAccuracy, stage_accuracy: stageAccuracy,
  recall: { rejection: rejectionRecall, offer: offerRecall, invite: inviteRecall },
  calibration: { split: 'dev', bins: calibrate(devDecisions) },
};
const gate = assessJevQualification(qualification);
const result = await poll({ config, mail: mailSource, calendar: calendarSource,
  clients, telegram: fileSink, clock, jevQualification: qualification });
```

Qualification counts are `job`, `not_job`, `rejection`, `offer`, `invite`, `deadline`; rates use 0..1. The schema is the API authority. Freeze the threshold before scoring test data. Phase 5 owns corpus validation, scored results and qualification; control-flow fixtures under `tests/fixtures/phase2/` are not qualifying evidence. Production triage never sends unknown or non-job content to a cloud client; benchmark-only exceptions remain the benchmark runner's responsibility under product spec 7.3.

`node pipeline/phase2.ts models <ignored-env-file>` runs live synthetic shape probes and writes `models-live.json` plus metadata-only `phase2-model-probes.jsonl`. It keeps Jev primary closed and does not measure accuracy. Explicit timestamp offsets from model responses canonicalize to UTC before schema validation; missing zones and invalid dates fail. Model HTTP clients refuse redirects.

Run `node pipeline/phase2.ts verify`, then `node pipeline/phase2.ts gate`. Verify executes every Phase 2 suite and local Phase 1 regressions; gate checks saved PASS outputs and the actual simulated-routing lines. It makes no deployment or scored-benchmark claim. Live account probes are separate commands. CLI poll accepts an optional qualification file after the runtime and environment file arguments.

## Phase 4 jobs

`node pipeline/run.ts poll|briefing|recap` uses `RUNTIME_CONFIG`, the source clock, existing Google pipeline grant, native Gemma/NIM clients, shared weather/search clients and owner Telegram sink. `--seeding` suppresses proactive effects. `--scheduled` applies report-time guards; poll still runs every ten minutes. Direct calls can run a report at any time, with the same daily completion marker.

Boot declares five stable command jobs: poll, briefing, recap, snapshot and logexport. Briefing runs at 07:30 with 07:45/08:15 catch-ups; recap runs at 18:30 with 18:45/19:15 catch-ups, America/Los_Angeles. Each report's cron expression generates candidate ticks; the CLI admits only those three slots. Command jobs do not invoke an agent turn. Completed daily reports are not resent at catch-up slots.

Reports share the poll/approval lock, fresh source metadata, current calendar state, free-block calculation and application statistics. Only redacted job facts enter NIM narrative writing; local non-job summaries are appended afterward. Weather or narrative failures retain factual template output. Prepared report chunks and acknowledged deliveries are saved locally; daily completion markers are journal streams. Ambiguous remote acknowledgements or loss of local partial-delivery receipts can duplicate a partial report after a crash.

Live polling evaluates durable alerts, prepares future interviews through bounded technology search, creates at most three follow-up drafts per Los Angeles day and rechecks at most five provisional sources through NIM. Corrected projections retain original journal entries, later emails and human corrections. Drafts use the unchanged Phase 3 source-bound approval gate. Scheduled jobs cannot send email or create calendar events.

The Phase 4 deployment has the configured canary file and live job inputs. Preserve those bindings on deployment. Missing canary configuration fails closed; Tavily is required for fresh prep search. DEPLOYMENT.md owns the running configuration and verified controls; PRODUCT_SPEC section 12 owns pre-run acceptance.

Local checks use `A3_LOCAL_TEST=1` plus an explicit `A3_PHASE4_FIXTURE` JSON file. The file supplies messages, events, task-keyed scripted responses and optional weather/search HTTP responses. Local mode records Telegram messages under the state directory and exposes no approved-write adapter. The runtime checker creates these fixtures without reading account secrets.

Run `node pipeline/phase4.ts verify` for behavioral checks, `node pipeline/phase4.ts runtime` after the README image build, and `node pipeline/phase4.ts gate` to inspect saved evidence. The day replay uses the actual simulator and HTTP model clients against a loopback scripted server. These checks do not establish live provider quality, Telegram delivery or full benchmark qualification.
