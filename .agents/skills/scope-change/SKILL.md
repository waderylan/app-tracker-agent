---
name: scope-change
description: Adds scope, decisions, open questions, platform facts, or persona/simulator changes to this project's docs, in the right file, only when the owner asks. Use when rwade says "scope-change", "add a feature", "new decision", "I want to change X", "add this to the plan", or "park this idea". Edits docs only; never writes feature code and never adds anything on its own initiative.
---

# scope-change

The specs and `SCOPE.md` can still grow. This skill is the only sanctioned way they grow. It understands where each kind of information lives and puts it there once.

## Style

- Short bulleted technical English. No filler. Address the user as "rwade".
- One question at a time, or a tight cluster of 2-3, each with a recommendation and a one-line reason. Explain options in plain language before tradeoffs.
- Use only what rwade said. Anything you would have to invent becomes an open question, never a decision.

## Start

Run only on rwade's request. If invoked without one, say so and stop.

Read: `AGENTS.md` (Sources of truth, Focus), `SCOPE.md` (Rules, Cut order, Backlog), `docs/PRODUCT_SPEC.md` (section 0 index, section 13, the end of Appendix A), and the header of `docs/SIMULATOR_SPEC.md` and `docs/PERSONA.md` when relevant.

## Classify the request

State in one line which kinds apply. A request can be several.

| Kind | Goes to |
| --- | --- |
| Product decision or behavior | The `docs/PRODUCT_SPEC.md` section that owns the topic. Then one index row in section 0.2 with the next L number, status locked. |
| Simulator decision | The `docs/SIMULATOR_SPEC.md` section that owns it, plus an index row in `docs/PRODUCT_SPEC.md` section 0.2 pointing there. |
| Persona change | `docs/PERSONA.md` only. |
| New scope item | A row in the right `SCOPE.md` phase table: next ID in the phase, rubric line, spec reference, evidence path, status `not started`, attended yes or no. |
| New open question | `docs/PRODUCT_SPEC.md` section 13, next number. |
| New platform fact | A row in `docs/PRODUCT_SPEC.md` Appendix A, next F number, with a V, P, or U tag; add the inline tag in the section that uses it. |
| Idea not wanted yet | `SCOPE.md` Backlog, one line. |

## Scope rules

- A scope item must trace to a rubric line or a spec ID. If it does not, it goes to Backlog.
- Adding scope requires naming what it replaces. Ask: which Cut order entry or existing item does this displace or defer? If rwade names none, offer Backlog instead.
- Check whether the item belongs in the minimum slice. It does not unless it is required for a rubric line; otherwise place it in Cut order and say where.
- A decision rwade makes is locked (L). This skill never creates assumed (A) rows.
- To replace a locked decision, rwade must say so. Mark the old row vetoed with the new ID and edit the owning section; do not delete history from the index.

## Plan the edit

Before editing, show a short plan:

- the files and sections to change, and the exact rows to add;
- the IDs you will use (find the highest existing L, F, open-question number, and phase item number first);
- conflicts found by searching the docs for the topic: statements that now disagree, duplicated facts, queued briefs in `WORK.md` that the change affects;
- open questions the change creates.

Get rwade's go-ahead for the plan, then edit.

## Edit

- Write each fact in the one file that owns it. Other files get a pointer, not a copy.
- Keep docs style: state the fact; no filler, importance claims, or rationale unless the decision cannot be understood without it.
- Update the status line date in `docs/PRODUCT_SPEC.md`.
- Search again for the old and new statements to confirm there are no leftover contradictions or duplicates.
- Update affected briefs in the `WORK.md` queue, or tell rwade which ones are now stale.

## Report

- IDs added, files and sections touched, conflicts resolved, new open questions, and anything still inconsistent.
- Do not commit unless rwade asks. If asked, use a `Spec:` subject with 1-4 bullets.

## Guards

- Docs only. No feature code, no evidence files, no deploys.
- Never add scope, decisions, or spec text on your own initiative or on an agent's suggestion. Agent suggestions stay as Backlog lines in review packets until rwade asks for them.
- Do not renumber existing IDs.
