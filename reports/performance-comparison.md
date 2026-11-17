# Performance comparison

Cloud models: OpenAI `gpt-5.6-sol` through ChatGPT OAuth (agent chat) and NVIDIA NIM `nvidia/nemotron-3.5-lightning-30b-a3b` (pipeline). Local model: Gemma 4 `gemma4:e4b` through Ollama on the owner's laptop GPU, reached over Tailscale. Gemma runs with `think: false` and a 29,000-token context. NIM runs with thinking disabled. The routing design is in the [README](../README.md#architecture).

Three sources of measurement:

## Why two cloud models

The assignment names NVIDIA NIM or OpenAI OAuth as the cloud provider and requires the choice to be documented (Assignment Section 3.1). Each path uses the provider that fits how it calls models:

| Path | Cloud model | Reason |
| --- | --- | --- |
| Agent chat (Telegram, web chat) | OpenAI `gpt-5.6-sol`, ChatGPT Edu OAuth | The assignment's recommended platform. The OAuth sign-in lives inside OpenClaw, so it serves the agent's conversational turns and tool calls. Native fallback: Gemma. |
| Pipeline (poll, briefing, recap) | NVIDIA NIM `nemotron-3.5-lightning-30b-a3b`, API key | Pipeline jobs are separate processes that call models directly over HTTP; NIM's OpenAI-compatible API works with an API key from Secret Manager. Classification runs on NIM so job tracking continues with the laptop off (10 of 24 live emails were triaged by rule without Gemma) and avoids the seconds-long Tailscale round trip to Gemma. |


| Source | What it measures | Dates |
| --- | --- | --- |
| Component benchmark | Accuracy and per-call latency on 561 synthetic emails, same inputs for every model | Gemma Nov 5, NIM Nov 7 ([EVALUATION.md](../EVALUATION.md)) |
| Deployed agent checks | Chat turns through the deployed OpenClaw gateway, laptop Ollama toggled | Nov 9 and Nov 11 |
| 48-hour run | Production pipeline routing logs (`routing-{poll,briefing,recap}-*.jsonl` in the [export](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/bucket/)), 2026-11-14 04:25Z to 2026-11-16 04:25Z; the pipeline runs as an OpenClaw cron job every 10 minutes | [Run report](phase6-run-v2.md) |

## Task types and routing decisions

| Task type | Route | Deciding property | Fallback |
| --- | --- | --- | --- |
| Email triage (job or not) | Gemma; sender rules first | Privacy: content of unknown class never leaves the laptop | Queued until Gemma returns; never cloud |
| Non-job summary | Gemma only | Privacy: non-job mail | Queued |
| Job classification, deadline and event times | NIM | Laptop-independent availability; latency | Backup NIM model on HTTP 404; Gemma marks the record provisional on NIM failure |
| Field extraction (company, role, applied date) | Gemma | Accuracy at low complexity | NIM on a structural signal (long body, multiple roles, agency sender, reply chain) |
| Briefing/recap narrative, interview prep, follow-up drafts | NIM | Writing quality on redacted job data | Fixed template (narrative); feature skipped (prep) |
| Agent chat, simple (≤200 chars) | Gemma | Short, low-reasoning request | Cloud when Gemma is down |
| Agent chat, reasoning words or ≥8,000 chars | `gpt-5.6-sol` | Reasoning depth, context length | Gemma on provider failure (native OpenClaw fallback) |
| Agent chat, privacy words | Gemma | Privacy | Held, not sent to any model |

## Component accuracy (benchmark)

| Task | Gemma e4b | NIM Lightning | Route chosen |
| --- | --- | --- | --- |
| Triage, job/non-job | 157/157 | 143/157 | Gemma |
| Classification, application result | 507/510 (99.4%) | 479/510 (93.9%) | NIM |
| Interview stage | 49/51 | 48/51 | NIM |
| Deadline | 127/127 | 122/127 | NIM |
| Interview start / end | 92/95 / 92/95 | 91/95 / 91/95 | NIM |
| Extraction, all fields correct | 48/51 | 42/51 | Gemma |

- Gemma results for classification and time fields are replays of saved Nov 5 answers through the repaired application checks; NIM results are a fresh Nov 7 run. [Replay evidence](../evidence/routing/phase5-final-repairs-replay.json), [NIM run](../evidence/routing/benchmark-test-nim-2026-11-07-analysis.json).
- Triage and extraction: Gemma is both more accurate and private. The local route is correct on both properties.
- Classification: Gemma scores higher than NIM on this synthetic set. Both clear the 90% target. NIM keeps the route for two measured reasons. First, rule-triaged mail (10 of 24 live emails) reaches classification without the laptop, so NIM keeps tracking working when the laptop is off. Second, deployed Gemma calls over Tailscale cost seconds, not milliseconds (below). Gemma's 99.4% replay accuracy is the measured basis for using it as the provisional fallback (bar: 80%).
- Jev (`typesafe-ai/jev-1.14.0`) reaches 508/510 but stays disabled: its held-out qualification gate is not met.

## Response time

### Component calls (benchmark, median / p95 ms)

| Task | Gemma e4b | NIM Lightning |
| --- | --- | --- |
| Triage | 557 / 746 | 308 / 643 |
| Classification | 1,042 / 1,694 | 653 / 1,490 |
| Extraction | 1,064 / 1,127 | 729 / 1,084 |

Benchmark Gemma calls run on the laptop with no network hop.

### Production pipeline (48-hour run, median / p95 ms)

| Task | Route | Calls | Median / p95 ms | Tokens in / out |
| --- | --- | --- | --- | --- |
| Triage | rule | 10 | 0 / 0 | none |
| Triage | Gemma | 14 | 12,754 / 20,863 | 3,897 / 150 |
| Non-job summary | Gemma | 9 | 528 / 839 | 1,749 / 290 |
| Classification | NIM | 15 | 855 / 3,445 | 14,021 / 742 |
| Extraction | NIM, `complexity_signal` (agency sender) | 4 | 413 / 456 | 1,210 / 128 |
| Briefing job narrative | NIM | 4 | 634 / 1,339 | 1,134 / 269 |
| Prep notes | NIM | 1 | 5,769 | 2,390 / 529 |
| Prep queries | NIM, accepted | 1 | 468 | 394 / 17 |
| Prep queries | NIM, rejected by the query filter (logged `invalid_json`) | 640 | 453 / 975 | 260,474 / 16,810 |

- Deployed Gemma triage includes model load and the Tailscale relay (48–53 ms round trip per packet through the Los Angeles DERP relay). The first call after idle reloads the model.
- All four extraction calls carried the `agency_sender` structural signal, so the router sent them to NIM by rule (`property: complexity_signal`); production had no Gemma extraction calls in the window.
- During the run, content-rule rejections were logged under outcome `invalid_json` with no named signal. The post-run analysis traced all 640 to the interview-prep query filter. The filter was relaxed (L76) and deployed after the run, the four affected sources now produce notes ([repair results](phase6-run-v2-prep-repair.md)), and every rejection now logs a named `reject:<reason>` signal (L77).
- No NIM-to-Gemma fallback and no provisional record occurred during the window: NIM answered every classification.

### Agent chat turns (deployed gateway)

| Request | Route | Model | Duration |
| --- | --- | --- | --- |
| "What is 12 times 9?" | local, `simple_task` | gemma4:e4b | 14.1 s |
| "Explain step by step why the sky is blue." | cloud, `reasoning_heavy` | gpt-5.6-sol | 6.4 s |
| Private request, Ollama off | held, `privacy_local_unavailable` | none | no model call |
| Private request, Ollama restarted | local, `privacy_sensitive` | gemma4:e4b | 14.4 s (includes model reload) |
| Tool turn `jobs_list` (2026-11-09) | local | gemma4:e4b | cold 13.1 s, warm 5.7 s |
| Tool turn `weather_forecast` (2026-11-09) | local | gemma4:e4b | cold 13.8 s, warm 4.4 s |
| Cloud reasoning turns during the 48-hour run (15, health and preflight checks) | cloud | gpt-5.6-sol | median 4.1 s, p95 5.4 s |
| Forced primary HTTP 429 | fallback to local | gemma4:e4b | completed; 5,234 prompt tokens |

Sources: [four-request routing](../evidence/routing/agent-routing-live.json), [tool-turn latency](../evidence/routing/agent-latency.json), [failover record](../evidence/routing/failover-record.json), [48-hour chat routing log](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/logging/routing.jsonl) (scheduled health and preflight checks). Durations are the router's agent-turn time; they exclude Telegram and browser transport. The first four rows are the 2026-11-16T19:41Z run in [agent-routing-live.json](../evidence/routing/agent-routing-live.json). The same four requests on 2026-11-11T04:27Z measured 2.7 s (`simple_task`), 6.3 s (`reasoning_heavy`) and 10.2 s (`privacy_sensitive` after reload); that run is the earlier version of the same file at commit `1ab3a77`.

## Output quality

- Live 48-hour run: 24/24 live emails processed; triage 24/24 correct (15 job, 9 non-job); label 15/15, stage 2/2, deadline 6/6. [Live accuracy](../evidence/48h-run/v2/exports/2026-11-16T04-25-45.223Z/live-accuracy.json).
- Agent chat: the four routed requests complete with the expected route and `ok` result; the held request makes no model call. All four Gemma tool-turn runs call the expected tool and succeed.
- Gemma triage recall stays at 100% for job mail in both the benchmark and the live run, the property the privacy design depends on.
- NIM's measured weakness is "request for information" (27/51, read as general job updates). These records still enter tracking; only the label differs.

## Cost

| Item | Basis | 48-hour usage | Cost to student |
| --- | --- | --- | --- |
| OpenAI `gpt-5.6-sol` | ChatGPT Edu OAuth; no per-token billing | 15 cloud chat turns plus startup probes | $0 to the student |
| NVIDIA NIM | Free developer endpoint | 665 calls; 279,623 input / 18,495 output tokens (24 calls and 18,755 / 1,668 tokens excluding rejected prep queries) | $0 (free developer endpoint; no invoice) |
| Gemma 4 e4b | Owner hardware | 23 calls; 5,646 / 440 tokens | $0 marginal |
| Tavily search | Free tier | 2 searches, 0 credits charged | $0 |
| Jev | Disabled in production | none | $0; benchmark list-price equivalent $0.047 |
| Cloud Run Instance | 2 vCPU, 2 GiB, continuous (4 GiB from 2026-11-17) | 48 hours | Estimate about $0.76 (scaled from the assignment's $5.70 per 30 days at 1 vCPU / 1 GiB) |

- NIM invoice-based billing was not measured. Cloud Run cost is an estimate.
- 2 GiB was the minimum: an earlier fault test recorded an out-of-memory termination while a full agent CLI and a poll ran together. After the run the allocation was raised to 4 GiB so the instance runs through grading without restarts: at 2 GiB the gateway held 1.44 GB after 9.7 hours, and 9 minutes after the 4 GiB boot it held 1.62 GB ([deployment record](../docs/DEPLOYMENT.md#current-deployment)).

## Conclusions

- Privacy routing holds in production: every triage and non-job summary ran on Gemma or sender rules; no undecided or non-job content reached NIM. Outgoing NIM/Jev payloads pass a canary scan that blocks on a hit (L77).
- Local is correct for triage and extraction on accuracy and privacy. Short and private chat turns also run locally: warm Gemma turns measured 2.7 s (2026-11-11) and 4.4 to 5.7 s with a tool call (2026-11-09), against a 4.1 s median for the cloud model; the 2026-11-16 refresh measured 14.1 s and 14.4 s.
- Cloud is correct for reasoning chat and redacted job writing. Classification goes to NIM for laptop independence and latency rather than accuracy; the benchmark shows Gemma is the more accurate classifier on synthetic mail, and Gemma serves as its fallback.
- The main local-path cost is cold load over Tailscale (10 to 21 s). Keeping the model resident (`keep_alive`) and routing only short tasks locally keeps warm turns under 6 s.
