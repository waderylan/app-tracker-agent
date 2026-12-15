# App Tracker Agent

A proactive job-search assistant that turns recruiting email into application records, interview alerts, daily briefings, and replies awaiting approval.

Built on OpenClaw, the project adds a custom TypeScript plugin, a scheduled email-processing pipeline, task-based local/cloud model routing, and restart-safe state. Telegram and web chat provide the conversational interface. The bundled job seeker and benchmark emails are synthetic.

## What it does

- Screens incoming email locally and tracks recruiting messages by company, role, application status, deadline, and interview stage.
- Sends morning briefings, evening recaps, interview reminders, deadline alerts, and calendar-conflict notices.
- Drafts recruiting replies and proposes calendar events. Sending or creating an event requires the owner's authenticated Telegram approval command.
- Generates interview-preparation notes using bounded, cited web research.
- Remembers owner preferences and restores verified state after instance replacement.

## A recruiting-email workflow

1. A scheduled poll reads new email and applies sender rules or local Gemma screening.
2. Job-related content is redacted before cloud classification. Non-job text remains on the local model path and is unavailable to the chat agent's email tools.
3. The pipeline updates application history, identifies deadlines and interview times, and prepares alerts or drafts.
4. Telegram and the web chat's Alerts session receive the notification. The owner reviews any proposed external action before approving it.

Unknown email waits when the local screening model is offline. Existing cloud-routed chat and rule-triaged pipeline work can continue.

## Architecture

```mermaid
flowchart TD
    Owner[Telegram and OpenClaw web chat] --> Gateway[OpenClaw gateway and custom plugin]
    Gateway --> ChatRouter[Chat routing policy]
    ChatRouter --> Cloud[Cloud chat model]
    ChatRouter --> Local[Local Gemma via Ollama and Tailscale]
    Cron[Scheduled jobs] --> Pipeline[Poll, briefing, and recap pipeline]
    Pipeline --> Local
    Pipeline --> Redaction[Source-bound job-text redaction]
    Redaction --> NIM[NVIDIA classification and narrative]
    Pipeline <--> Google[Test Gmail and Calendar]
    Pipeline --> Notify[Telegram and web-chat Alerts]
    Gateway --> Approval[Authenticated owner approval]
    Approval --> Google
    Pipeline <--> State[Append-only journal and state snapshots]
```

**Stack:** TypeScript, Node.js, OpenClaw, Ollama/Gemma, NVIDIA NIM, OpenAI OAuth, Telegram, Gmail, Google Calendar, Tavily, Tailscale, Cloud Run Instances, Cloud Storage.

### Engineering decisions

- **Separate chat and pipeline routing.** Chat routes short or privacy-marked requests locally and reasoning-heavy work to the cloud. Pipeline routing follows each task's privacy, latency, and accuracy requirements.
- **Hold private work when local inference is unavailable.** A privacy-marked chat request is held rather than forwarded to a cloud fallback.
- **Keep approval outside the model.** Plugin code verifies channel, sender, recipient allowlist, and the pending action before writing to Gmail or Calendar.
- **Make recovery explicit.** Append-only files have one writer each. SQLite stays on local disk and uses verified backup snapshots for Cloud Storage persistence.
- **Restrict the tool surface.** The deployed gateway admits eleven project tools; a startup self-check rejects a different inventory.

The underlying OpenClaw platform is used unmodified. Project code lives in [plugin](plugin/), [pipeline](pipeline/), [router](router/), and [deploy](deploy/). Five project skills cover email, calendar, job tracking, web search, and weather.

## Recorded results

| Measurement | Result | Conditions |
| --- | --- | --- |
| NIM application-category accuracy | 479/510 (93.9%) | Synthetic emails; fresh benchmark calls plus application checks |
| Gemma application-category accuracy | 507/510 (99.4%) | Saved model answers replayed through repaired application checks |
| Scheduled polling | 287/288 nominal slots (99.7%) | 48-hour deployed run; one restart |
| Prompt-injection checks | Three attacks passed | Named deployed scenarios, not a universal security guarantee |

The 48-hour run delivered two briefings, two recaps (one manual), and five alerts. It received no job emails, so polling coverage does not establish email-processing accuracy. The benchmark set was used after repairs and is not a new blind test. Full conditions, failure cases, and traces are in [EVALUATION.md](EVALUATION.md), the [performance comparison](reports/performance-comparison.md), and the [48-hour report](reports/48-hour-run.md).

## Standalone job-tracker skill

The project also includes [a separately published ClawHub skill](https://clawhub.ai/waderylan/skills/job-tracker), with source in [clawhub/job-tracker](clawhub/job-tracker/). It records application history and reports funnel statistics, upcoming interviews, deadlines, and follow-ups from recruiting emails supplied by the user or another skill.

```bash
openclaw skills install @waderylan/job-tracker --version 1.0.3
```

This is the standalone tracking skill; the complete assistant additionally needs the plugin, pipeline, and service integrations.

## Local checks and deployment

Requires Node.js 22.18+ for local checks. No service credentials are needed for the router tests.

```powershell
git clone https://github.com/waderylan/app-tracker-agent.git
cd app-tracker-agent
npm ci --ignore-scripts
node tests/check.ts router
```

Running the full assistant requires a dedicated Google test account and OAuth client, Telegram bot, cloud model access, a laptop running Gemma through Ollama, Tailscale, and Google Cloud resources. Copy [deploy/.env.example](deploy/.env.example) into the ignored `deploy/.env` and follow the [deployment guide](docs/DEPLOYMENT.md). Exact platform and model versions belong to the recorded build; fresh deployments need compatible provider access.

**Deployment status:** the grading deployment was shut down and its Google Cloud project marked for deletion. The local Ollama and Tailscale installation was also removed. The repository preserves the code and evidence; there is no live hosted demo.

## Documentation

- [Product behavior and routing contracts](docs/PRODUCT_SPEC.md)
- [Setup, deployment, and operating procedures](docs/DEPLOYMENT.md)
- [Security audit and approval boundaries](security/AUDIT.md)
- [Synthetic email simulator](simulator/README.md)
- [Original course README, rubric map, and grading evidence](COURSEWORK.md)
- [Assignment requirements](docs/assignment/Assignment_3_Description.md)

Built by Rylan Wade for USC CSCI 599. Platform: [OpenClaw](https://docs.openclaw.ai); Google access: [gogcli](https://github.com/openclaw/gogcli); weather: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0).
