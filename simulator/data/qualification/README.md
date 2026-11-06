# Qualification corpus

- Event facts and expected answers come from the original corpus plan and index. The 231 development messages retain their original text. All 561 test messages have fresh wording.
- Three separate authors receive event facts, the story and the authoring guide. They do not read development messages, model prompts, predictions or evaluation reports. Each authors 17 messages per class.
- The independent reviewer receives only randomized, rendered test subjects and bodies. The reviewer derives labels and stages without the answer key. Review decisions and validation are saved before model inference.
- The original corpus remains unchanged at `simulator/data/corpus/`. Its reused development/test wording remains unsuitable for independent held-out qualification.
- The family audit detects repeated normalized bodies and long sentences. It does not detect every semantic similarity. These emails reuse scenario facts and remain a synthetic component benchmark.
- Some inherited calendar titles name a different employer from the event. Authored prose uses the event's employer and role. Calendar titles are not model inputs in this component benchmark; this corpus is never delivered to an inbox or calendar.
- Final source, model settings, threshold, corpus hashes and results are recorded in [the closeout report](../../../reports/phase5-closeout.md). No final result guides changes to this frozen configuration.
