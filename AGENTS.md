# AGENTS.md

## Portfolio documentation

- Grading is complete. `README.md` describes the product: its purpose, audience, capabilities, examples, and demo. Keep architecture diagrams, stack lists, benchmarks, implementation details, setup commands, and course requirements in supporting documentation.
- `AGENTS.md` owns development setup, environment configuration, run commands, and verification procedures. Keep executable setup and test instructions out of the portfolio README.
- `COURSEWORK.md` preserves the previous course README, grading maps, and historical setup/deployment recipes. Original assignment documents remain in their existing paths.
- Keep the archived README content and recorded evidence intact. Link to it when moving grading-oriented material out of the portfolio README.
- The portfolio documentation rules here supersede older instructions below that require grading maps or full deployment recipes in `README.md`.

CSCI 599 Assignment 3: personal assistant with hybrid LLM routing. Read `docs/assignment/Assignment_3_Description.md`, `docs/PRODUCT_SPEC.md`, and `SCOPE.md` before changing anything.

## Structure

```
SCOPE.md            rubric line -> deliverable -> evidence -> status
WORK.md             briefs and review packets for the current phase
README.md           product description, examples, and demo
PROCESS_LOG.md      Rylan Wade's own reflection; leave as template
docs/               DEPLOYMENT.md, PRODUCT_SPEC.md, SIMULATOR_SPEC.md, PERSONA.md, PHASE0_FINDINGS.md, ACCOUNTS.md
docs/assignment/    assignment text, local Gemma and video documents with scripts, deployment reference
deploy/             Dockerfile, startup, gcloud, Tailscale, .env.example inputs
workspace/          SOUL.md, USER.md, memory files (synthetic data only)
skills/             agent skills
pipeline/           poll, briefing, recap jobs, core logic, shared adapters
plugin/             OpenClaw plugin: agent tools, commands, approval gate
router/             model clients, routing policy, routing log
simulator/          test-data simulator, authoring guide, authored email files (laptop only)
security/           AUDIT.md, attack definitions
reports/            performance comparison
evidence/           48h-run, routing, persistence, isolation, demo, checks
tests/              tests
scratch/            gitignored; one-off scripts and output
```

## Rules

- Code: cleanest possible. Smallest design that works. No dead code, speculative abstraction, unused options, or comments that restate the code.
- Docs: state the fact. No filler, no importance or novelty claims, no rationale unless a decision cannot be understood without it.
- Scope: build only what `SCOPE.md` lists. Do not add features, directories, or dependencies outside it. Put ideas under Backlog in `SCOPE.md` and ask.
- Put one-off scripts and run output in `scratch/`. Keep evidence in its `evidence/` folder, replaced rather than accumulated.
- Keep secrets out of the repo. Placeholders only in `.env.example`. Check `docs/ACCOUNTS.md` for what exists and what a brief may need from the owner.
- Claim only what was run and inspected.
- Tests: write a test only when it checks behavior that could break and matters. Do not add tests to raise the count of passing tests. Skip tests of trivial code, restated constants, and getters. Report what a check proves, not how many tests passed.

## Sources of truth

- Each fact lives in one file. Other files point to it and do not restate it.
- Assignment text: `docs/assignment/`. Product behavior and decisions: `docs/PRODUCT_SPEC.md`. Current deployed state and operating procedures: `docs/DEPLOYMENT.md`. Simulator: `docs/SIMULATOR_SPEC.md`. Persona: `docs/PERSONA.md`. Phase 0 results, changed spec claims, and mistakes to avoid: `docs/PHASE0_FINDINGS.md`. Accounts, keys and private connection details: `docs/ACCOUNTS.md` (local and git-ignored; absent from worktrees). Plan and status: `SCOPE.md`. Current work: `WORK.md`. Process rules: this file.
- Platform-fact status (V, P, U) is authoritative in `docs/PRODUCT_SPEC.md` Appendix A. When a status changes, update Appendix A and the inline tag together.
- A change to behavior goes to the owning spec first. If you find the same fact in two places, report it and remove the copy.

## Deployment

- Read [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) before interacting with or changing the deployed instance. It is the authoritative handoff for the running configuration, access, verification, restart and deployment procedures.
- Use its current-phase description when operating the instance. `PRODUCT_SPEC.md` also describes behavior planned for later phases.
- Future phase branches inherit the implementation recorded in that document; verify branch ancestry before creating the next worktree.
- Check live state with the documented read-only commands before making changes. Evidence files prove a named run; they do not establish present health.
- After a verified deployment change, update `docs/DEPLOYMENT.md` with the check time, running image and changed operating details. Keep credentials in the ignored account registry and secret stores. Other docs link to the deployment document instead of copying its operating instructions.
- Google sign-in: the test account's Gmail and Calendar sign-in ends 7 days after consent (the OAuth app is in Testing status). Keep every sign-in under 4 days old through grading: run `node deploy/local/renew-google.ts age` before any deployment, live check, preflight, recording or submission step, and renew with `node deploy/local/renew-google.ts pipeline` and `simulator` when it exits 1. The consent click needs the owner. The procedure is in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#google-sign-in).

## Changing scope

- The specs and `SCOPE.md` can still grow. They change only when the owner asks, through the `scope-change` skill.
- Agents do not add scope, decisions, or spec text on their own. Suggestions go to the review packet's Proposed Backlog items.

## Focus

- The work is the grading rubric in `SCOPE.md`. Every change serves a rubric line or a spec ID that the brief names.
- Do not suggest features, refactors, cleanups, or fixes outside the brief. Do not list things the owner could improve.
- Report: what the brief asked, whether its checks pass, and problems that block a rubric line. Name the line and the reason.
- Anything else goes in the review packet under Proposed Backlog items: one line each, at most 3. Otherwise stay quiet.
- Do not edit files outside the brief's allowed paths, docs included.

## Working with agents

- An agent is assigned one phase of `SCOPE.md` and completes it: every item that does not need the owner, in dependency order.
- Work on one branch, `phase/<n>`, in its own worktree. Commit after each item. Never merge, push, or touch main.
- At the start, write a brief in `WORK.md` for each item of the phase that has none, from its `SCOPE.md` row and spec references. A brief adds no scope. Stay inside each brief's allowed paths.
- Do not wait for answers. Pick the spec-consistent default, record it as an assumption in the item's review packet, and continue.
- Solve failures independently. There is no fixed retry limit. Diagnose each failure, use the evidence to change the implementation or approach, and rerun the relevant check. Do not repeat an unchanged failing attempt without a new reason to expect a different result.
- Investigate failed platform assumptions and resolve implementation problems within the assigned scope. Mark an item blocked only when progress requires unavailable access, an external change, or an owner decision; state the missing dependency and continue independent work.
- Items marked attended in `SCOPE.md` need the owner present. Prepare their scripts and list them in the final report. Run them only when the owner asks.
- Before asking the owner to do a step by hand, dry-run it without them.
- Run `gcloud` and related deployment commands when the owner authorizes the work, within the assigned project's resources and phase. The owner authorizes Phase 1 cloud setup and deployment. Carry that authorization across turns; do not ask again for each command.
- Read only credentials needed for authorized work. Keep secret values out of logs, chat, source files, and evidence. Open browser sign-in links when requested; the owner completes interactive authentication.
- No Git push or merge, real email sends, or inbox/calendar writes without explicit authorization for those actions. Network only to targets the brief declares or the authorized deployment needs.
- Acceptance is an executable check whose output is saved as evidence. Mark an item done only when its evidence exists.
- Design changes go to the spec first, with a decision register ID, then to code.
- Fill the review packet in `WORK.md` as each item finishes.
- The phase ends when every item is done, blocked, or attended. Then run the phase gate checks and report which gate files exist and print PASS.

## Development setup

### Local checks and deployment

Requires Node.js 22.18+ for local checks. No service credentials are needed for the router tests.

```powershell
git clone https://github.com/waderylan/app-tracker-agent.git
cd app-tracker-agent
npm ci --ignore-scripts
node tests/check.ts router
```

Running the full assistant requires a dedicated Google test account and OAuth client, Telegram bot, cloud model access, a laptop running Gemma through Ollama, Tailscale, and Google Cloud resources. Copy [deploy/.env.example](deploy/.env.example) into the ignored `deploy/.env` and follow the [deployment guide](docs/DEPLOYMENT.md). Exact platform and model versions belong to the recorded build; fresh deployments need compatible provider access.

### Install the standalone job-tracker skill

```bash
openclaw skills install @waderylan/job-tracker --version 1.0.3
```

### Recorded deployment status

the grading deployment was shut down and its Google Cloud project marked for deletion. The local Ollama and Tailscale installation was also removed. The repository preserves the code and evidence; there is no live hosted demo.

### Technical documentation

- [Product behavior and routing contracts](docs/PRODUCT_SPEC.md)
- [Setup, deployment, and operating procedures](docs/DEPLOYMENT.md)
- [Security audit and approval boundaries](security/AUDIT.md)
- [Synthetic email simulator](simulator/README.md)
- [Original course README, rubric map, and grading evidence](COURSEWORK.md)
- [Assignment requirements](docs/assignment/Assignment_3_Description.md)

Platform: [OpenClaw](https://docs.openclaw.ai); Google access: [gogcli](https://github.com/openclaw/gogcli); weather: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
