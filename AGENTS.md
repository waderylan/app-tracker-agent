# AGENTS.md

CSCI 599 Assignment 3: personal assistant with hybrid LLM routing. Read `docs/assignment/Assignment_3_Description.md` and `SCOPE.md` before changing anything.

## Structure

```
SCOPE.md            rubric line -> deliverable -> evidence -> status
README.md           setup, deployment, verification
PROCESS_LOG.md      Rylan Wade's own reflection; leave as template
docs/assignment/    spec and deployment reference
deploy/             Dockerfile, startup, gcloud, Tailscale, .env.example inputs
workspace/          SOUL.md, USER.md, memory files (synthetic data only)
skills/             agent skills
router/             hybrid routing logic
security/           AUDIT.md, approval gate, attack tests
reports/            performance comparison
evidence/           48h-run, routing, persistence, isolation, demo
tests/              tests
scratch/            gitignored; one-off scripts and output
```

## Rules

- Code: cleanest possible. Smallest design that works. No dead code, speculative abstraction, unused options, or comments that restate the code.
- Docs: state the fact. No filler, no importance or novelty claims, no rationale unless a decision cannot be understood without it.
- Scope: build only what `SCOPE.md` lists. Do not add features, directories, or dependencies outside it. Put ideas under Backlog in `SCOPE.md` and ask.
- Put one-off scripts and run output in `scratch/`. Keep evidence in its `evidence/` folder, replaced rather than accumulated.
- Keep secrets out of the repo. Placeholders only in `.env.example`.
- Claim only what was run and inspected.
