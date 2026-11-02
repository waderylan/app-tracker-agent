# Phase 2 pipeline

Phase 2 runs locally. It does not register cron jobs or change the deployed Phase 1 instance.

`router/clients.ts` exports native Ollama and NIM clients. Supply NIM credentials in memory from the environment. NIM retries its configured backup only on HTTP 404. Responses must identify the responding model and pass the requested schema. Transport errors expose status categories, never provider bodies.

`router/router.ts` appends validated routing decisions through a supplied callback. Unknown-mail triage and non-job summaries use Gemma only. Cloud clients require a source-bound redacted job input from `redact`; maps stay in memory.

The local flag at `$STATE/simulate-429` contains `jev`, `nim`, or both, one per line. Listed providers return simulated 429 without network calls. Removing the file restores normal routing. `node tests/check.ts router` exercises both flags, local fallback and flag removal; its JSONL evidence is `evidence/routing/ratelimit-sim.jsonl`. These are fixture calls, not live model qualification.

`canaryGuard` scans outgoing cloud payloads and reports only `{email_id, hit}`. A hit blocks the request. `scanSqliteFiles(files, canaries)` opens transcript databases read-only and returns counts without text. `node tests/check.ts canary-scan` checks zero-hit fixture payloads and SQLite transcripts, plus deliberately contaminated negative controls. It does not claim a deployed transcript scan.

`createFixtureSources(messages, events)` provides `MailSource.list(since)`, `get(id)`, and `CalendarSource.list(start,end)`/`create(event)` in memory. `Mail` uses `id`, `messageId`, `threadId`, `from`, `subject`, `receivedAt`, `body`, optional `inReplyTo` and `references`. `CalendarEvent` uses `id`, `title`, `description`, `start`, `end`, optional `allDay`/`transparent`. Timestamps are UTC strings. Bodies exist only in source fixtures and process memory.

`createGogSources({run:gogExecutor({account,client:'pipeline'}),calendarId})` uses message-level search, follows page tokens, and fetches raw messages into memory. The executor runs `--readonly --gmail-no-send` and accepts only message search/get and calendar event listing. Calendar creation is refused; approved external writes belong to Phase 3. The fixture source permits in-memory creation for approval-path tests.

`node pipeline/phase2.ts sources <ignored-env-file>` runs a live read-only probe using `TEST_GMAIL` and `TEST_CALENDAR_ID`. Evidence `evidence/checks/sources-live.json` contains booleans/counts only. It verifies calendar listing; an empty result does not verify a live event's normalization. Fixture tests cover MIME, threading headers, pagination and all-day dates across daylight saving.
