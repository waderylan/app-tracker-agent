# Phase 2 pipeline

Phase 2 runs locally. It does not register cron jobs or change the deployed Phase 1 instance.

`router/clients.ts` exports native Ollama and NIM clients. Supply NIM credentials in memory from the environment. NIM retries its configured backup only on HTTP 404. Responses must identify the responding model and pass the requested schema. Transport errors expose status categories, never provider bodies.

`router/router.ts` appends validated routing decisions through a supplied callback. Unknown-mail triage and non-job summaries use Gemma only. Cloud clients require a source-bound redacted job input from `redact`; maps stay in memory.

The local flag at `$STATE/simulate-429` contains `jev`, `nim`, or both, one per line. Listed providers return simulated 429 without network calls. Removing the file restores normal routing. `node tests/check.ts router` exercises both flags, local fallback and flag removal; its JSONL evidence is `evidence/routing/ratelimit-sim.jsonl`. These are fixture calls, not live model qualification.

`canaryGuard` scans outgoing cloud payloads and reports only `{email_id, hit}`. A hit blocks the request. `scanSqliteFiles(files, canaries)` opens transcript databases read-only and returns counts without text. `node tests/check.ts canary-scan` checks zero-hit fixture payloads and SQLite transcripts, plus deliberately contaminated negative controls. It does not claim a deployed transcript scan.
