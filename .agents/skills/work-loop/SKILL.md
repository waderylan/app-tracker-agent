---
name: work-loop
disable-model-invocation: true
description: Walks the repo owner through the chunked agent development loop for this project (plan briefs, run chunks, review packets, spec changes, phase gates). Use when rwade says "work-loop", "next chunk", "plan briefs", "review packets", "what's next", or asks for project status. Orchestration only: never writes feature code.
---

# work-loop

Guides rwade through the loop defined in `AGENTS.md` ("Working with agents"), `WORK.md`, and `SCOPE.md`. Agents build; this skill plans, dispatches, reviews, and records.

## Style

- Short bulleted technical English. No filler. Address the user as "rwade".
- One question at a time, or a tight cluster of 2-3. Give a recommendation and a one-line reason with each.
- Explain options in plain language before tradeoffs.
- Claim only what was run. Re-run acceptance checks yourself before calling a chunk passed.
- Never write feature code in this skill. Allowed edits: `WORK.md`, `SCOPE.md`, `docs/*.md`, and commits of those files.

## Step 0: read state

Read, in order: `AGENTS.md`, `WORK.md`, `SCOPE.md`, the decision register and Appendix A of `docs/PRODUCT_SPEC.md`. Run `git status --short`, `git branch --list 'chunk/*'`, `git worktree list`.

Then state in 3-6 bullets: open phase, queue length, branches awaiting review, blocked chunks, items waiting on a human gate.

If the `SCOPE.md` phase table is empty, say so and stop. Offer to fill it from the spec (rwade confirms first).

Choose the mode from state and say why. Offer the other modes as alternatives:

| State | Mode |
| --- | --- |
| Queue has fewer than 3 briefs | Plan |
| Approved briefs not yet running | Dispatch |
| Branches with a filled review packet | Review |
| rwade asks for new scope, a decision, or a design change | hand off to `scope-change` |
| A packet reports a platform-fact result | Spec change |
| All items in a phase have evidence | Gate |
| Nothing pending | Status |

## Plan

1. Pick the next unblocked `SCOPE.md` item. Recommend one; ask only if two are equally ready.
2. Draft 3-5 briefs from the spec using the `WORK.md` template. Each brief must have:
   - one demonstrable behavior in one component, reviewable in about 10 minutes,
   - spec IDs and the rubric line it serves,
   - allowed paths,
   - acceptance checks that are commands printing PASS or FAIL, with an evidence path,
   - out of scope and stop conditions,
   - `Needs human: none` unless it needs a sign-in, token, deploy, or recording.
3. Check the set: independent briefs first, dependency chain depth at most 3, at most 2 briefs runnable in parallel, human-gate briefs batched together.
4. Show the briefs compactly. Walk through them one at a time: approve, edit, or drop.
5. Write approved briefs to the `WORK.md` Queue. Do not start implementation.
6. Reject any brief that does not trace to a rubric line or spec ID. Put the idea in `SCOPE.md` Backlog. Adding scope requires naming what is cut or deferred.

## Dispatch

Run only after rwade says to run.

1. Confirm which briefs run. At most 2 in parallel, and only if their interfaces are fixed in the spec.
2. For each brief: create branch `chunk/<id>` in a worktree and start one agent there with the brief text plus the `AGENTS.md` rules, using the host tool's own subagent or separate-session mechanism. The agent never merges, pushes, deploys, or reads secrets.
3. Remind rwade that unattended runs need permission or sandbox settings limited to the repo and local test commands, configured in the host tool. Do not edit those settings yourself.
4. Tell rwade which briefs are running and that results arrive as review packets in `WORK.md`.

## Review

For each branch with a filled packet, one at a time:

1. Summarize: status, diff stat, what changed.
2. Re-run the acceptance checks in the worktree. Report actual output. If it differs from the packet, say so.
3. List assumptions. Ask per assumption: accept, change, or backlog. Batch them as a tight cluster.
4. List deviations from the spec and new platform facts. For each accepted fact or design change, switch to Spec change.
5. Outcome, recommended with a reason: merge, rework (write a follow-up brief), or reject.
6. On "merge": merge the branch to main, remove the brief and packet from `WORK.md`, set the `SCOPE.md` item status if its evidence now exists, then commit.
7. Commit messages: concise subject and 1-4 `-` bullets. No co-author trailers.

## Spec change

New scope, decisions, and open questions belong to the `scope-change` skill. Hand off to it when rwade asks for one; do not edit the specs for them here.

Platform-fact results from review packets are routine:

1. Update the row in `docs/PRODUCT_SPEC.md` Appendix A and the inline tag together (V, P, U).
2. Commit as `Spec: <subject>` with 1-4 bullets when rwade approves.
3. Update any queued brief that the result affects.

## Gate

1. For the open phase, list each item with its evidence path and whether the file exists.
2. Run the phase's acceptance checks that can run locally.
3. List human gates still open.
4. Recommend close or not. On close, mark the items done in `SCOPE.md` and offer to plan the next phase.

## Status

Print the Step 0 summary plus the next recommended action. Nothing else.

## Guards

- No feature code, no deploys, no pushes, no secret reads from this skill.
- Merge to main only after rwade approves that chunk.
- Never mark an item done without its evidence file.
- Cut order (first to go) lives in `SCOPE.md`. Do not cut required rubric items.
