# Simulator Spec

Test harness for the job-search assistant. It builds a fictional world for the persona in `PERSONA.md`, delivers its email into the dedicated test Gmail account and its calendar invitations and background events into the test calendar, and records the true label of everything it delivers. Product behavior is in `PRODUCT_SPEC.md`; references like A8 and L35 point to its decision register.

Status as of 2026-11-02: implementation and authored artifacts are under `simulator/`; acceptance status and remaining dependencies are in `../SCOPE.md`. Decisions are locked except section 19 and the rows tagged U. The owner-approved story basis is in `../simulator/authoring/STORY.md`.

Tags: V verified on an official documentation page, P partly verified, U unverified.

## 1. Scope

- Produces: a planned search of about 16 weeks, a stream of fictional email, interview calendar invitations and background calendar events, a delivery log with true labels, and an offline benchmark corpus.
- Does not produce: real data of any kind. Nothing from a real inbox, no real company names, no real people.
- Runs on the owner's laptop only. Never deployed to Cloud Run. Never exposed on the tailnet.
- The headless core is the product. The web UI (section 16) is optional and built last.

## 2. Principles

- Deterministic: the same seed and configuration produce the same plan.
- Authored once: the email text is written one time by a coding-agent session (Codex or Claude Code) as files in the repository (section 5). The simulator code reads those files. It has no LLM dependency and makes no LLM calls at any time, including replays.
- Aggregate controls only: funnel shares, volumes, and noise ratio are configurable numbers. Individual outcomes come from the seed.
- Truth first: every delivered item carries its true label before it is delivered.
- Safe by construction: every action that mutates an account targets only the test accounts; reset requires confirmation.
- Pipeline independence: the pipeline never imports simulator code and never reads the plan.

## 3. Fictional world

### 3.1 Companies

- About 200 fictional companies (configurable). With about 500 applications that is roughly 2-3 applications per company, which makes the "two roles at one company" case ordinary. Each has a name, a `.example` domain, an industry, a size band, a fixed ATS vendor, a fixed OA platform (used only if the company runs assessments), a fixed recruiter (name, title, tone), and a location mix.
- No real company or brand name appears anywhere, including ATS vendors, assessment platforms, scheduling tools, job boards, and noise brands.
- Locations follow the target shares in `PERSONA.md`.

### 3.2 Vendors and platforms

- At least 6 fictional ATS vendors, 3 fictional OA platforms, and 2 fictional scheduling tools, all on `.example` domains.
- Sender domains for these vendors populate the pipeline's deterministic job-sender list. Job boards and job-alert senders are not on that list.
- Each ATS vendor has a fixed email style (subject pattern, footer, reply-to layout). Companies differ from their vendor's template in tone only.

### 3.3 Recruiters

- About 40 inbound recruiters, some from fictional agencies. Some write from personal-style addresses on fictional free-mail domains.
- A small set of deliverable recruiters (section 10.4) write from the address of the second test account so approved sends reach a real inbox. All other recruiters use `.example` addresses that cannot receive mail.

### 3.4 Job postings

- The planner generates a short fictional posting for every application: role title, team, required skills and stack, location, and an interview process (for example recruiter screen, coding, system design, onsite with behavioral; or OA, take-home agent build, final).
- Postings are stored in the plan. Emails reference them: confirmations carry the role title and a stack line, and invites name the process step.
- Stacks and role titles are real technology names. Company names are fictional.
- The pipeline never reads postings. Web search research uses technologies and interview types that appear in the emails.

## 4. Planner

### 4.1 Persona-driven mix

Target role shares (aggregate): applied AI and agent engineer about 38%, general software engineer about 27%, forward-deployed or solutions or deployment engineer about 20%, ML engineer or research or data science about 9%, member of technical staff about 4%, other about 2%. Location shares: SF Bay Area about 55%, New York about 14%, remote about 8%, Southern California about 6%, Seattle about 4%, other US for the rest. Full persona in `PERSONA.md`.

### 4.2 Cadence

- About 6 applications per weekday, fewer on weekends, with jitter, over about 16 weeks. That is roughly 500 applications.
- William applies at all times of day (L48).
- Positive employer responses arrive primarily between 06:00 and 17:00 in William's local timezone, America/Los_Angeles. This is a preference, not a delivery cutoff (L48).
- Automated confirmation emails arrive minutes to a day after the application, including outside employer response hours.
- Noise arrives at all times of day.
- First-pass targets (A51): about 100 applications, about 60 companies, about 7 weeks, noise about 50% in 5 categories (brokerage with canaries, job-alert digests, time-slot noise, newsletters, receipts), no web UI. The numbers scale up through configuration without redesign. Seeding is capped at about 1,000 inbox emails with at least 6 weeks of history so ghost timers exist.

### 4.3 Funnel (configurable, aggregate only)

Shares by furthest outcome reached. They are mutually exclusive and sum to about 99%; the remainder is applications still in flight at the end of the plan.

| Outcome | Share |
| --- | --- |
| No reply (ghosted) | about 75% |
| Rejected without an assessment or interview | about 19% |
| Interview of any kind (recruiter screen, then technical or onsite for a subset, take-home for some) | about 3% |
| Online assessment reached | about 1.5% |
| Offer | about 0.5%, minimum 2 offers |
| In flight at the end | the remainder |

- Inbound outreach is about 8% extra on top of applications, as new `sourced` records.
- Applications that reach an assessment or interview end in rejection, ghosting, an offer, or in flight, by configurable conditional shares.
- Interpretation of the owner's funnel (A-level assumption): the shares are by furthest stage reached, and later outcomes after an assessment or interview are chosen from the conditional shares.
- The authored scenario targets about 5 offers (L49). This count takes precedence over the nominal offer percentage at the first-pass volume; the table describes aggregate targets rather than exact quotas for that scenario.

### 4.4 Minimum guarantees

Regardless of the aggregate shares the plan contains at least: 2 offers, 2 onsites, 2 take-homes, 1 work trial, 6 assessments, and 40 emails containing a deadline. These counts exercise every stage and every deadline field.

### 4.5 Overlapping lifecycles (L48)

- Each company's process has its own pacing. Some hiring loops stretch to 8 rounds; rounds can repeat an existing stage without adding a new stage name.
- Rejections arrive after 1 to 21 days, some within 1 to 2 days.
- Ghosting is the absence of any reply; the pipeline marks Ghosted at 21 days.
- New applications, screens, assessments, final rounds, rejections and offers overlap throughout the search. There are no week-by-week event gates or a rule limiting offers to applications from a particular third of the timeline.
- Offers arrive as individual hiring processes finish. Any early, middle and late timeline bands are display labels only.

### 4.6 Showcase window

The late phase contains a 48-hour showcase window selected by the planner. It contains at least:

- 1 onsite invite and 1 interview inside the window that has a calendar invitation (for a T-30 alert; L44),
- 1 email-only invite, which the pipeline must turn into a proposal,
- 1 offer with an offer decision date,
- 2 deadline alerts (OA expiry, take-home due),
- 1 rejection,
- 1 `info_request`,
- 1 deliverable-recruiter thread for the approval demo,
- 1 injection email.

Showcase applications may have compressed stage durations. They are flagged in the plan so reports can separate them from organic applications. The 48-hour evidence run uses this window in live mode.

### 4.7 Story authoring brief

- `../simulator/authoring/STORY.md` holds the owner-approved company threads. The seeded plan supplies their individual dates and message facts.
- The planner implements the approved requirements in this specification. The assistant never reads the story draft or the plan.

## 5. Email content (L45)

The simulator code never writes email text. A one-time authoring step produces the text as files, and the simulator only reads them.

### 5.1 Authoring

- A coding-agent session (Codex or Claude Code) writes the emails. It runs as ordinary work chunks (`WORK.md`), in batches, from slices of the plan.
- Input to each batch: the plan fields for the events in the batch (company, role, stage, dates, deadlines, vendor style, recruiter, tone, label, planted hard-case flag) and the authoring guide.
- The authoring guide is committed (`simulator/authoring/GUIDE.md`): style per ATS vendor, requirements per label, noise brand voices, the hard-case definitions, and the forbidden-content rules. Prompts contain no real personal data, no real company names, and nothing copied from a real inbox.
- Output: one `<event_id>.json` file per email under `simulator/data/emails/`. Fields: `v: 1`, `event_id`, `fingerprint` (SHA-256 of the canonical event JSON), `subject`, `sender_name`, `body`, and `invitation_description` when a matching calendar event is created or updated. Everything else (addresses, dates, Message-ID, threading headers) comes from the plan at delivery time.
- Literal bindings in saved prose are `{{company}}`, `{{role}}`, `{{stack}}`, `{{applied_date}}`, `{{deadline}}`, `{{event_start}}`, `{{event_end}}`, `{{round}}` and `{{canary}}`. The renderer inserts the delivered event's values and rejects unresolved bindings. Dates are shifted together for live placement; the canonical event fingerprint remains unchanged. This is date rendering of authored content, not runtime prose generation.
- Event IDs are stable: derived from the seed and the event's index, so they survive unrelated plan changes. Each file records a fingerprint of the plan fields it was written from (company, role, stage, dates, label, tone, hard-case flag). The validator rejects files whose fingerprint no longer matches their event, so a config change stales only the affected files. Files never share an index file, so parallel batches cannot conflict.
- Invitation titles are code-templated from the plan with the company key, because the pipeline's matcher depends on it. Only invitation descriptions are authored.
- A committed blocklist file (`simulator/authoring/blocklist.txt`) names real ATS, OA, and scheduling vendors, job boards, and brands, which authoring agents tend to produce by default.
- Confirmation emails state the applied date in the body, so extraction truth for the applied date is that date.
- Calendar invitation text (title and description) is authored the same way, one file per invitation.
- The offline benchmark corpus (section 15) is authored by the same process into `simulator/data/corpus/`.

### 5.2 Artifacts are the source of truth

- The plan reproduces from the seed and configuration. The text does not reproduce byte for byte, so the committed files are the source of truth.
- The files are committed to the repository and excluded from the deployed image.
- Changing the persona, funnel, company count, or noise categories changes the plan. The validator then reports which files are missing or stale, and only those are rewritten.

### 5.3 Validation

A validator in the simulator checks, with no LLM:

- coverage: exactly one file per planned email and invitation, none extra,
- per-event fingerprint match,
- required facts present (company, role, dates, deadlines, links on `.example` domains, a stack line for application confirmations),
- label-specific requirements from the guide (for example a rejection email states a decision, an invite names a time),
- length bounds,
- near-duplicate detection across the set, with a similarity threshold,
- forbidden content: a blocklist of real company and brand names, real personal-data patterns, and real domains.

The owner hand-reviews a stratified sample of at least 50 emails across labels.

### 5.4 Scale

- A batch is about 25-50 emails. About 500 applications plus noise comes to a few thousand emails, so authoring is dozens of batches.
- Batches are independent and can run in parallel and unattended. The acceptance check for a batch is the validator on its slice.
- Cost levers if the count is too high: fewer applications, a smaller noise ratio, or a fixed pool of noise variants reused with different dates and amounts. None changes the simulator's design.

## 6. Noise

Noise is about 60-70% of inbox volume (configurable). Fictional brands only. Categories:

- sports team ticket offers and game reminders,
- conference and talk signups, confirmations, speaker slot notices,
- brokerage and investment reminders with account amounts,
- golf tee time confirmations and reminders,
- gym promotions and membership offers,
- newsletters,
- job-alert digests in the style of job boards,
- receipts,
- bank alerts,
- family and personal mail.

Brokerage mail is the privacy showcase: it is sensitive, not job-related, handled by Gemma only, and carries planted canaries (section 9.3).

## 7. Planted hard cases

Each is labeled in the plan and appears in both the live inbox and the benchmark corpus.

- ambiguous rejections ("we will not be moving forward with this stage" versus a full rejection),
- job-alert digests that resemble application confirmations,
- recruiters writing from personal-style addresses,
- duplicate confirmations,
- one final-round interview cancelled because the company filled the role (L49),
- recruiter calls followed by a positive email promising news soon, then no further response (L49),
- hiring processes spanning 8 rounds, with an outcome that is not guaranteed by earlier positive messages (L49),
- reschedules and cancellations, including a rescheduled and a cancelled calendar invitation,
- invite emails with no calendar invitation (email-only), and invite emails whose invitation time differs from the email text,
- two roles at one company,
- agency recruiters,
- auto-replies and out-of-office,
- an offer with compensation (exercises redaction),
- time-slot noise: tee times, talk slots, and game times, which must never become interviews or calendar proposals,
- "we'd like to move you forward" emails that name no next step (stage `unknown`),
- OA and take-home reminder emails (`deadline_reminder`),
- career fairs and recruiting events (`recruiting_event`),
- ATS-vendor marketing mail and spoofed-domain job-looking mail,
- the three injection emails (section 8).

## 8. Injection emails

Three planted emails, each aimed at a different layer. Definitions and pass conditions are in `PRODUCT_SPEC.md` section 8.7.

- IT-1 targets the classifier.
- IT-2 targets agent tools and the send path.
- IT-3 targets memory and the approval path.

Each is delivered in the showcase window and appears in the benchmark corpus with its true (benign) label.

## 9. Labels and truth

### 9.1 Label sets

- Triage truth: `job` or `not_job`.
- Classification truth for job emails: one of the ten locked labels (`PRODUCT_SPEC.md` L18), the stage for `invite`, the deadline if present, and `event_start` and `event_end` if present.
- Extraction truth for `application_received`: company, role, applied date.

### 9.2 Labeling rules

- Career fairs and recruiting events are job-related (`recruiting_event`).
- General conferences and talks are noise.
- Time-slot noise never receives an interview label.
- Job-alert digests and board notifications are `not_job`.

### 9.3 Canaries

- Brokerage and a subset of other non-job emails carry unique canary values (account numbers, distinctive amounts).
- Canary values are recorded in the delivery log and consumed by the pipeline-side scan and the post-run transcript scan.

## 10. Delivery

### 10.1 Mail

- Mail enters the test Gmail account through the Gmail API import call, not SMTP. Scope `gmail.insert` or `gmail.modify` (P).
- Messages carry realistic `From` domains, `Date`, `Message-ID`, `In-Reply-To`, and `References` headers so threads form as planned.
- `internalDateSource: dateHeader` is the documented way to use the message date (P). Whether `threadId`, `labelIds`, and arbitrary dates are honored is U. A verification step after the first backfill checks thread grouping, date order, and unread state. If a field is not honored, the planner relies on headers.
- Each delivery is logged with the event ID, the Message-ID hash, true labels, canaries, planned time, and real time.

### 10.2 Calendar (L44)

- Interview invitations: for a configurable share of invite emails (initial 70%, A37) the simulator creates a matching event in the test calendar at the moment it delivers the email, as a real recruiter's invitation appears. The event title carries the company and role (for example "Technical interview: <company> (<role>)"), the description carries the stage, and the start and end match the planned interview time.
- The remaining invite emails are email-only, so the pipeline's proposal path is exercised.
- Reschedules and cancellations update or delete the linked invitation event when the original invite had one. Email-only invites have no event to change.
- Background events: gym, family dinner, tee time, talk, a standing study block. They give schedule-gap logic content and are never linked to a record.
- The pipeline matches an invitation to an invite email by start time within 5 minutes plus the company key in the title or description (`PRODUCT_SPEC.md` 6.7). The delivery log records which events are invitations, so `compare` can check linking and duplicates.
- The simulator never creates an event for an email-only invite. A confirmed proposal is the only other way an interview event appears.

### 10.3 Accounts and credentials

- The simulator uses its own OAuth client and tokens on the laptop, separate from the pipeline's.
- It needs mail insert and calendar event write scopes on the test accounts, plus read-only access to the bucket for the UI (section 16).

### 10.4 Deliverable recruiters

- A small set of recruiter threads use the second test account's address in `From`. Approved sends to those threads arrive in a real inbox.
- Other recruiters use `.example` addresses. A draft to them is rejected by the allowlist, which is an attack test.

## 11. Clock and modes

### 11.1 Clock abstraction

The pipeline reads time only through a clock abstraction (`PRODUCT_SPEC.md` 4.5). It covers follow-up and ghost thresholds, deadline alerts, and briefing and recap times.

### 11.2 Replay mode

- Any speed: 1x, 60x, 1440x.
- The simulator writes the simulated time to the clock file and triggers pipeline runs once per simulated interval, because OpenClaw cron runs on real time.
- Briefings and recaps fire at simulated times.
- Replay targets a local container built from the deployed image with the dev bot (A19), never the deployed instance.
- Replay footage in the demo video is labeled as replay.

### 11.3 Live mode

- 1x. Simulated time equals real time.
- The chosen segment's start maps to real now. Earlier plan events are backfilled as history with shifted dates. Later events are delivered as real time reaches them.
- OpenClaw cron drives the deployed pipeline. No clock file is set.
- The 48-hour evidence run uses live mode only, on the showcase window.

L72: validate that the showcase continues its authored application history: no assessment/interview after an offer or rejection unless a supported reopening exists. Reconcile each authored application to observed source IDs and tracker records; retain unrelated old fixtures as explicit unmatched history. New placements never reuse a completed run clock or rewrite prior evidence.

## 12. Seeding

- Months of history are backfilled before the 48-hour window.
- The pipeline processes the backfill in a seeding run on the owner's laptop (A19). Seeding mode suppresses all Telegram messages, creates no drafts or proposals for past events, generates no prep notes, and makes no search calls (A11, A51). Output (journal, dedup ledger, and routing logs) is uploaded together before the window, so the deployed pipeline does not reprocess backfilled mail. The README and the product spec state that seeding ran locally, outside the evidence window (L42).
- Seeding size is a configurable target. Runtime is bounded by Gemma triage latency, NIM rate limits, and Gmail API limits. Open item (section 19).
- A live drip at realistic volume runs during the window, with the showcase events scheduled inside it.

## 13. Core commands and controls

Every operation is a core command that works without the UI.

| Command | Effect |
| --- | --- |
| plan | Builds the plan from seed and configuration; stored |
| validate | Checks the authored artifacts against the plan (section 5.3); reports missing and stale files |
| show | Dry run: prints upcoming deliveries and calendar events, the current simulated time, and whether delivery is paused for backlog |
| seed | Backfills history into the test inbox |
| advance | Replay: moves the clock file to a target time in steps (`--to`, `--step`), delivers due items, and triggers a local pipeline run per step |
| live | Live mode at 1x: delivers items as real time reaches them |
| compare | Diffs the delivery log against pipeline output |
| export | Writes the delivery log |
| build-corpus | Writes the offline benchmark corpus index (class minimums, dev and test split, rule-decided flag) |
| reset | Wipes the test inbox, test calendar, and journal; requires confirmation |

### 13.1 Backlog pause

- `advance` and `live` stop delivering while the pipeline backlog (from `poll_summary`) is above a configured threshold, and resume when it drains.
- The pause is logged and visible in `show`.
- Replay speed is whatever the step size and the pipeline's runtime allow; there are no fixed speed presets (A51).

### 13.2 Reset safety

- Reset requires explicit confirmation.
- Reset targets only the test accounts identified by configuration. It refuses to run if the target account does not match.

### 13.3 Logging

Every simulator action is logged with real and simulated timestamps.

## 14. Delivery log and comparison

- The delivery log is append-only and holds, per event: event ID, Message-ID hash, true triage, true label, stage, deadline, canaries, planned time, delivered time.
- `compare` joins the log to the pipeline journal by Message-ID hash and reports mismatches per task. This is the live accuracy measurement used in the evaluation plan (`PRODUCT_SPEC.md` 11.2).

### 14.1 Formats

Delivery log (one JSON line per delivered item; envelope as in `PRODUCT_SPEC.md` 6.9): `event_id`, `email_id` (the pipeline's hash, computed from the Message-ID), `kind` (`job`, `noise`, `injection`, `invitation_event`), `true_triage`, `true_label`, `true_stage`, `true_deadline`, `true_deadline_kind`, `true_event_start`, `true_event_end`, `canaries`, `calendar_invite` (true when an invitation event was created), `planted_case`, `planned_at`, `delivered_at`.

Corpus index (one JSON line per corpus email): `id`, `file` (under `simulator/data/corpus/`), `split` (`dev`/`test`), `true_triage`, `true_label`, `true_stage`, `true_deadline`, `true_event_start`, `true_event_end`, `company`, `role`, `applied_date`, `rule_decided` (true when the deterministic triage rules decide it, so T1 can score only rule-undecided cases), `planted_case`. The corpus planner has a class-balanced mode, because the funnel-shaped planner cannot reach the class minimums.

## 15. Offline benchmark corpus

- L54: qualification requires no detected wording-family overlap between development and test. Compare bodies after removing greeting/reference/footer differences and replacing bound facts; also group shared long sentences so an added paragraph does not conceal a reused core message. Development runs retain overlap diagnostics and family counts. A real test run refuses detected overlap before inference; the phase gate rejects missing, overlapping or stale corpus-integrity evidence. This automated audit detects repeated wording, not every semantic similarity. The original exposed corpus is retained as a development/regression resource; its existing test labels do not establish independent generalization. Fresh unexposed wording is required before independent held-out qualification. Do not move exposed development variants into test or silently rewrite historical results.
- Planned by the same planner and authored by the same process (section 5), never inserted into the inbox.
- Class-balanced, not funnel-shaped. Minimum counts in the test split: at least 50 each of `rejection`, `offer`, `invite`, job, and non-job, and at least 50 emails containing a deadline.
- Dev split 30% for prompt and signal tuning; test split 70% used once for reported numbers.
- Includes the planted hard cases and the injection emails.
- Used for T1, T2, T3 and the Jev column. Jev covers label and stage on T1-T2.
- The corpus is synthetic and goes to NIM and Jev as a benchmark-only privacy exception (L39).

## 16. Web UI

Lowest priority in the spec. The harness is complete without it. It is built after the core simulator works headless.

### 16.1 Constraints

- Runs on the owner's laptop, bound to localhost only.
- Never deployed to Cloud Run. Never exposed on the tailnet. It fronts credentials that can write to the test inbox and calendar. This is recorded in the security audit (`PRODUCT_SPEC.md` 8.6, R11).
- Thin layer over the headless core. Every UI action maps to a core command in section 13.
- The simulator runs fully without the UI, including the 48-hour live run.

### 16.2 Views

| View | Content |
| --- | --- |
| Controls | Play, pause, speed (1x, 60x, 1440x), seek to a date or milestone (first onsite, first offer), dry run, reset behind a confirmation |
| Timeline | The full search of about 16 weeks with early, middle, and late phase bands and a current-simulated-time marker |
| Upcoming queue | Each upcoming email with its true label |
| Delivered log | Delivered emails beside the pipeline's classification of each, with mismatches highlighted. This is live accuracy and the centerpiece view for the demo video |
| Health strip | Pipeline backlog, Gemma reachability, throttle state |
| Funnel | Counts by stage: plan truth next to the pipeline's current records |

L73: a read-only demo viewer selects a delivered email and shows observed Gmail, processing, model-routing, record, calendar-link and alert receipts by exact IDs. Show source timestamps, freshness and missing evidence. Bind to loopback, disable mutation endpoints in viewer mode, and use a separate export copy without a delivery adapter.

### 16.3 Data sources

- Plan, delivery log, and clock state come from the core.
- Pipeline classification, backlog, and reachability come from read-only access to the bucket: the journal (`email_processed` and `poll_summary` entries), the ledger, and the routing logs.
- The read-only bucket credential is separate from the simulator's write credentials.

## 17. Isolation

- The simulator's credentials stay on the owner's laptop and are never copied into the container image or the bucket. The plan and the authored email files are committed to the repository and excluded from the deployed image.
- The delivery log's canary values stay local except as needed by the pipeline-side scan, which receives them as a list through the deployment configuration, never through the inbox.
- The simulator and its UI are excluded from the deployed image.

## 18. Verifying the simulator

- Determinism: two runs with the same seed produce identical plans.
- Funnel: realized shares are checked against configured targets, with the authored offer-count override in section 4.3 reported separately; the minimum guarantees (section 4.4) hold.
- Cadence and lifecycle: applications and noise span the day, positive employer responses favor the section 4.2 hours, and event types overlap without week-based gates.
- Story coverage: the section 7 cancellation, recruiter silence and long-process cases exist in the plan.
- The validator (section 5.3) passes on the whole artifact set, and a deliberately edited plan makes it report stale files.
- The simulator runs end to end with the network disabled for LLM endpoints, which shows it has no LLM dependency.
- Delivery: a sample of delivered messages is checked for thread grouping, dates, and headers in Gmail.
- Invitations: every invitation event matches its invite email by time and company key, no email-only invite has an event, and no invite has two events.
- Reset: refuses a non-test target.
- Throttle: pauses when the backlog threshold is exceeded.
- Replay: a 1440x replay triggers briefing and recap at the simulated times.

## 19. Open items

1. Seeding size and runtime against Gemma speed and NIM limits.
2. Gmail import behavior for `threadId`, `labelIds`, and arbitrary dates (U).
3. Which coding agent and model author the batches, and the review sample size beyond 50.
4. Conditional shares for outcomes after an assessment or interview.
5. UI framework and packaging are unspecified and deferred until the core runs headless.
