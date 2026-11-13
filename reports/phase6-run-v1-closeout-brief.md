# Version-one closeout and independent review brief

- Owner: Rylan Wade. Requested overnight on November 12-13, 2026.
- Scheduled reporting event: **Friday November 13, 2026, 03:00 Pacific / 11:00 UTC**.
- Output: [phase6-run-v1-summary.md](phase6-run-v1-summary.md), the consolidated run summary and next-project handoff.
- Independent review occurs before any further failure repairs. This task is observation, export and reporting only.

## Execution boundaries

- Keep the existing run start/end record and frozen deployed image. Read actual completion from `evidence/48h-run/v1-window.json`; do not backdate completion, reset the clock, reseed or claim uninterrupted PASS from elapsed time.
- Leave the cloud assistant, Gemma, simulator, approval controls and existing run-task definitions running unchanged. No deployment, model/context/keep-alive change, failure fix, account write, extra restart, push or merge.
- Keep `PROCESS_LOG.md` for the owner to write. Do not fill it in.
- Export the exact observed window across **all** touched Pacific dates, including November 11, 12 and 13. The rolling two-day monitor display is not authoritative for whole-window processing counts.
- Retain original failures and incomplete checks. Distinguish late recovery, passing later checks, manual recovery, platform-managed boots and laptop unavailability.
- Never export credentials, authentication profiles or raw SQLite databases. Stream-check snapshot database hashes if available; preserve sanitized manifests/checksum receipts. Record redactions and collection errors without secret values.
- The independent agent gets a fresh noninteractive session, a sanitized local source/evidence snapshot and this owner context. It must check primary evidence before relying on prior report labels. It may identify defects and propose a repair order; it must not implement repairs.
- If collection, authentication or the independent CLI is unavailable, retain a factual fallback summary, record the exact missing dependency and leave the audit incomplete. No blind retry or invented completion.

## Required independent report

- Actual UTC/Pacific bounds, elapsed hours, source/digest, branch and relevant commit history. State whole-window coverage and grading qualification separately.
- Every observed failure/incident, UTC timestamps, affected behavior, cause established versus unknown, recovery and whether the original acceptance check passed.
- Email plan versus real delivery/processing: all 23 live IDs, late deliveries, classifications, dedupe/linking/status correctness against authored truth, and any source gaps. Do not equate correct labels with correct linking or 189 unique applications.
- Poll and scheduling coverage by hour; briefings, recaps and alerts with real Telegram receipts; missed/late jobs and repeat suppression.
- Every boot/stop/start/restart, verified snapshot restoration, saved memory/configuration, approvals and duplicate protections. Reconcile managed boots with the native lifecycle/audit rather than subtracting counts alone.
- Privacy/security/routing evidence and its date/environment limits. Reuse prior valid P6-4/P6-5/approved-write evidence without claiming those checks were repeated inside v1.
- Tonight's browser findings: real chat UI versus optional pipeline visualizer; cold/warm latency; historical 111 reply; unrequested stats date filter; UTC/Pacific cohort difference; all-time 189 versus 178 categorized records; funnel/history-visit semantics.
- Remaining confirmed repairs, suspected defects needing reproduction, operational setup, unavailable identities/services and submission work. Give evidence paths and rubric/spec relevance; no unrelated cleanup or speculative feature list.
- Owner's next plan: Friday November 13 20:00 Pacific to Sunday November 15 20:00 Pacific for a new run; Monday November 16 recording; Tuesday November 17 submission. Preserve these as owner planning instructions, not a claim that the next run is scheduled or admitted.
- A final copyable prompt for the next agent: read instructions/specs/evidence, review independent findings first, then implement only supported repairs, validate/deploy as required, prepare a fresh dated scenario and preflight before the next frozen run. Include owner-attended dependencies and no-push/no-merge boundaries.

## Capability and scheduling evidence

- `evidence/checks/phase6-run-v1-closeout-cli-check.json`: installed CLI/auth/read-only capability test, once executed.
- `evidence/checks/phase6-run-v1-closeout-schedule.json`: actual registered one-shot trigger/actions/settings and early-invocation guard, once verified.
- `evidence/checks/phase6-run-v1-closeout-result.json`: actual finalization result; not present until execution.
- `evidence/48h-run/v1-final-manifest.json` and `v1-final-reconciliation.json`: bounded collection provenance and whole-window reconciliation, once exported.
