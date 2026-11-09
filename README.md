# Personal Assistant

## Platform

- OpenClaw 2026.10.9 in one Google Cloud Run Instance, Telegram interface, synthetic William Ryan persona.
- Local development requires Node >=22.18, npm and Docker. The digest-pinned container uses Node 24.22.1; dependencies are locked in package-lock.json.
- Assignment sources: [description](docs/assignment/Assignment_3_Description.md), [deployment reference](docs/assignment/Deployment_Reference.pdf), and [setup recommendations](docs/assignment/Assignment_3_Setup_Recommendations.pdf). The setup guide adds no requirements.
- Grader access and local Gemma video (due 2026-11-17): [local Gemma and grader access](docs/assignment/Assignment3_local_Gemma.pdf), [video instructions](docs/assignment/Assignment3_Video_Instructions.pdf) and [scripts](docs/assignment/Assignment3_local_Gemma_scripts/). Requirements are owned by [PRODUCT_SPEC.md L58](docs/PRODUCT_SPEC.md).

## Models

- Conversational agent: OpenAI OAuth through OpenClaw, with native Ollama fallback. Laptop and cloud have independent logins.
- Pipeline: NVIDIA NIM for redacted job work; laptop Gemma for private triage/summaries, extraction and provisional fallback. Jev stays disabled until its held-out gate passes.
- Exact deployed model IDs, authentication and network configuration live in [DEPLOYMENT.md](docs/DEPLOYMENT.md#model-and-network-configuration). Full Gemma tool-turn context and cold/warm latency remain P6-4 acceptance.

## Run locally

Install locked dependencies with `npm ci --ignore-scripts`. Account identities and secret locations are in the main checkout's ignored registry; never copy it into commits or build inputs. See [the pipeline guide](pipeline/README.md) for fixture and live entry points.

Phase 4 jobs and verification are in [pipeline/README.md](pipeline/README.md). The simulator's built-in `phase2` adapter runs the real poll, briefing and recap jobs against its local sinks and clock.

~~~powershell
node pipeline/phase4.ts verify
node simulator/integration.ts verify
docker build -f deploy/Dockerfile -t a3-phase4:local -t a3-phase1:local .
node pipeline/phase4.ts runtime
node pipeline/phase4.ts gate
~~~

The runtime check uses local Docker and port 18912, scripted models and recording sinks. It executes the pinned OpenClaw command jobs, runs the built-image CLI without network access and checks startup, snapshot and restore. Phase 3 local gate evidence is also required by the Phase 4 gate; the original classifier failure and its fixed follow-up remain documented separately.

Local live-account verification: [original failed time extraction](evidence/checks/phase4-live.txt), [fixed automatic linking, reminders, prep and reports](evidence/checks/phase4-live-fixed.json). Routing/time/injection regression: [frozen 50-email follow-up](reports/routing-eval-50-fixed.md).

## Deploy

The runtime validates its durable mount, repairs confirmed local-network failures and requests explicit native context/thinking. Deployed acceptance for these controls remains P6-3/P6-4; local checks do not establish cloud behavior.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the current instance, access, health and failure-log commands, restart procedure, and deployment workflow.

## Verify

Run from the repository root with Node 22.18 or newer:

~~~powershell
npm ci --ignore-scripts
node plugin/phase3.ts verify
node plugin/phase3.ts runtime
node simulator/integration.ts verify
node plugin/phase3.ts gate
~~~

Build/package check: `docker build -f deploy/Dockerfile -t a3-phase3:local .`, then `node plugin/phase3.ts container`. This checks the built image as UID 1000, imports production modules, inspects actual SDK registration and finds all five packaged skills. `node plugin/phase3.ts attended` dry-runs the two-account procedure using only recording sinks and saves its future live-check steps.

Phase 3 verify uses synthetic mail, scripted model responses and recording sinks. The runtime command requires local Docker and port 18912; it loads the actual entry in pinned OpenClaw, exercises a scripted agent tool loop, invokes registered commands with synthetic authenticated contexts and checks the effective inventory. No live model or Telegram calls occur. Raw container logs stay in scratch/.

The gate requires local verification and a source-matched [50-email follow-up](reports/routing-eval-50-fixed.md) resolving the original IT-1 failure. The [original evaluation](reports/routing-eval-50.md) remains unchanged. This development regression does not qualify unseen-email accuracy or the full held-out benchmark. See [the security audit](security/AUDIT.md) and [WORK.md](WORK.md) for boundaries and prepared attended checks. Current deployment state and live verification are in [DEPLOYMENT.md](docs/DEPLOYMENT.md).

Gate exit codes: 1 for missing/failed local evidence; 2 when local checks pass but full acceptance is blocked or requires review. The current fixed follow-up and local checks produce exit 0; missing or stale source-matched follow-up evidence produces exit 2.

Individual acceptance commands are in the P3 briefs in WORK.md. See [the local transcript](evidence/demo/local-tool-transcript.md).

## Attribution

Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Forecasts use Fahrenheit (°F) and a Los Angeles day cache. Source terms and free API limits are recorded in PRODUCT_SPEC.md 10.6.

## Remaining acceptance

[SCOPE.md](SCOPE.md) owns status. Phase 5 is complete by owner acceptance; [EVALUATION.md](EVALUATION.md) presents its results. Phase 6 attended checks, recovery rehearsal, preliminary soak, exact 48-hour window and final packaging remain open. [PRODUCT_SPEC.md section 12](docs/PRODUCT_SPEC.md#12-operational-requirements) defines admission, restart and export acceptance. Do not include operational backups in evidence or the submission: they retain the cloud OpenAI OAuth profile. PROCESS_LOG.md is completed by Rylan Wade.
