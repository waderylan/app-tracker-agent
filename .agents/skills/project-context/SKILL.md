---
name: project-context
description: Briefs an agent on this project from the repo docs - what it is, what is done, which grading items are done and not done, and what is next. Use at the start of a session, when rwade asks "where are we", "catch me up", "project context", or before planning or reviewing work. Read-only.
---

# project-context

Thin pointer skill. The facts live in the docs. Read them, then report. Do not restate from memory.

## Read, in order

1. `AGENTS.md`: structure and rules.
2. `docs/PRODUCT_SPEC.md`: section 1 (overview), section 0 (decision register: A = assumed, L = locked), section 13 (open questions), Appendix A (platform facts tagged V, P, U).
3. `docs/SIMULATOR_SPEC.md` and `docs/PERSONA.md`: only if the question touches test data.
4. `docs/assignment/Assignment_3_Description.md`: sections 5 (deliverables) and 7 (rubric) when grading is in question.
5. `SCOPE.md`: rubric table, phase table, human gates, cut order, backlog.
6. `WORK.md`: queue and review packets.
7. `git log --oneline -20`, `git branch --list 'chunk/*'`, `git status --short`.

## Report

Keep it short, bulleted, no filler. Sections in this order:

1. **Project:** 4-6 bullets from `docs/PRODUCT_SPEC.md` section 1. What it does, where it runs, which models, the approval gate, the simulator.
2. **Done:** items with status done in `SCOPE.md`, merged chunks from `git log`, and docs that exist. Say "nothing built yet" when that is true.
3. **Grading items:** one table from the `SCOPE.md` rubric rows: line, weight, status, evidence present or missing (check that the evidence path exists). Add the assignment's required deliverables that have no row yet.
4. **Decisions:** assumed decisions (A-list) still awaiting the owner, open questions in section 13, and U facts in Appendix A that block the open phase.
5. **Next:** the open phase, the first unblocked items, the queue in `WORK.md`, review packets waiting, and human gates the owner must schedule.
6. **Risks:** anything stale or contradictory you noticed between the docs and the repo.

## Guards

- Read-only. Edit nothing, run no builds, no deploys.
- Report only what the files and git show. If `SCOPE.md` is still a stub, say so.
- Point to the file and section for every claim so the owner can check it.
- For planning, running, or reviewing chunks, hand off to the `work-loop` skill.
