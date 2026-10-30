# Assignment 3 -- Personal Assistant with Hybrid LLM Architecture

CSCI 599 -- Agentic AI, Fall 2026

> Markdown transcription of `Assignment_3_Description.pdf` for agent use. The PDF is authoritative if the two differ. The companion `Deployment_Reference.pdf` (optional infrastructure walkthrough) is not transcribed here.

## 1. Objective

Build a proactive personal AI assistant deployed on Google Cloud Run Instances, with local inference on your own hardware. Use hybrid LLM routing between NVIDIA NIM or OpenAI OAuth (cloud) and Gemma 4 (local), and deliver daily briefings, email summaries, and calendar-aware alerts through a messaging platform of your choice. This assignment synthesizes the course's core themes -- tool use, memory, safety, human-in-the-loop -- into a system you can keep using after the semester ends.

## 2. Description

You build a personal AI assistant on one of two platforms: OpenClaw or Hermes. Both provide the primitives you need -- messaging channels, skill systems, persistent workspace files, and scheduling -- with different design tradeoffs. Pick based on what fits your machine and your priorities.

### 2.1 Platform choice

Official documentation is the authority for current versions and supported integrations.

| | OpenClaw | Hermes |
| --- | --- | --- |
| Maintainer | OpenClaw Foundation | Nous Research |
| Stack | Node.js / TypeScript | Python-based agent runtime with CLI, gateway, and integrations |
| Install (macOS/Linux) | `curl -fsSL https://openclaw.ai/install.sh \| bash` | `curl -fsSL https://hermes-agent.nousresearch.com/install.sh \| bash` |
| Docs | https://docs.openclaw.ai | https://hermes-agent.nousresearch.com/docs |
| Skill ecosystem | ClawHub and local skills | Agent Skills-compatible skills, built-in skills, autonomous skill creation |
| Workspace files | SOUL.md + USER.md + IDENTITY.md | SOUL.md (personality) + context/memory files |
| Isolation | Application permissions and configurable container isolation | Configurable isolation; container isolation required for A3 |
| Best fit | Large integration ecosystem and established gateway | Extensible Python agent, persistent context, multiple messaging integrations |

Both are open-source, support external LLM providers, and can use locally hosted models. Their skill catalogs and configuration mechanisms differ.

### 2.2 Core requirements

- **Primary LLM.** Any suitable cloud model via NVIDIA NIM API, or OpenAI OAuth through a supported OpenClaw/Hermes authentication path using USC ChatGPT Edu access. Examples include Nemotron 3 Ultra, Nemotron 3 Super, Nemotron 3.5 Lightning, DeepSeek V4.1 Flash, GLM 5.3, and other currently available models.
- **Local fallback LLM.** Any Gemma 4 model, including E2B, running via Ollama on your own hardware. There is no minimum Gemma 4 model size and no grading penalty solely for selecting E2B.
- **Tailscale.** Connect the cloud agent on Google Cloud Run Instances to Ollama running on your laptop or desktop.
- **Messaging interface.** Working integration with at least one of Telegram or Discord. Section 3.4 covers both.

### 2.3 Complexity floors

The following requirements elaborate the syllabus.

- **At least 4 skills.** Calendar, email, web search, plus at least 1 additional skill of your choosing. You may create or install skills. The fourth skill need not be original unless you select the skill-publication option of the Advanced integration criterion (§7.2).
- **Container isolation is required.** Use Docker or an equivalent container isolation mechanism for the agent deployment. Google Cloud Run Instances run containerized workloads; document how your deployment isolates the agent and what access remains available to it. A timestamped startup isolation report showing the runtime user and capabilities, together with the container configuration and security audit, is acceptable evidence of container isolation when interactive shell access is unavailable.
- **At least 2 security measures, counting container isolation as one,** from this menu: container isolation, input validation and prompt-injection defense, permission scoping (e.g., agent can read email but cannot send without explicit human approval), credential management (API keys stored securely, not in plaintext configuration). Thus, container isolation plus at least one additional measure satisfies the minimum.
  - **Every email send requires explicit approval by a human; approval by an LLM or guardian model is not sufficient.** Enforce the approval gate in platform or application code and document it, together with a recipient allowlist, in the security audit. OAuth scopes alone do not establish that sending is blocked.
  - Scheduled jobs must not perform actions requiring human approval unattended; they should prepare drafts and notify the user instead.
- **At least 4 advanced features** from the six-item menu in Section 2.4.
- **Persistent memory across sessions** via workspace files (SOUL.md / USER.md / IDENTITY.md for OpenClaw, corresponding context/memory files for Hermes).
- **Cron or heartbeat scheduling** so the agent runs proactively without requiring you to initiate every interaction. Proactive features may be schedule-driven or event-driven.
- **48 hours of continuous operation** demonstrated with log evidence.

**Test-data restriction.** Use a dedicated temporary email account with a provider of your choice, such as Gmail, Yahoo Mail, Proton Mail, or Zoho Mail, and a dedicated temporary Google Calendar created exclusively for this assignment. Do not connect personal or USC email accounts or calendars. Do not put actual personal or sensitive information into the assistant or its personalization profile; use fictitious identities and test data suitable for instructor/TA inspection.

### 2.4 Advanced features menu (implement at least 4)

**Morning Briefing.** A scheduled daily message delivered via your messaging platform each morning, including:

- Today's calendar events and schedule gaps
- Weather forecast for your location
- Top unread or flagged emails with one-line summaries
- Optional: news headlines relevant to your interests
- Optional: reminders for upcoming assignment deadlines

Delivery time and format are yours to design. The briefing should be useful to you -- if you wouldn't read it, it's not a good briefing.

**End-of-Day Recap.** An evening summary covering what the agent did during the day (tasks completed, messages handled), items flagged for your review or decision, and a preview of tomorrow (early meetings, deadlines approaching).

**Email Integration.** Connect to your dedicated temporary email account (see Section 3.5 for platform-specific integration paths) to summarize incoming emails on request or proactively, draft replies for your review (never send without explicit human approval -- this is the human-in-the-loop requirement), and flag urgent messages. Do not use personal or USC email.

**Proactive Alerts.** Context-aware notifications: "meeting in 30 minutes -- pull relevant context?", "assignment due in 3 days, your repo has uncommitted changes", "you haven't responded to a time-sensitive email from yesterday." Alerts can fire from schedules or relevant observed events without requiring an explicit user request.

**Calendar Intelligence.** Beyond reading the dedicated temporary Google Calendar: detect scheduling conflicts, suggest task-appropriate time slots based on schedule gaps, prepare meeting context from prior test emails or documents. Do not use personal or USC calendars.

**Personal Knowledge Base.** The agent learns your non-sensitive test preferences over time -- communication style, fictional people or projects, tools and workflows you use frequently. Persisted in workspace files.

Implement at least four of these six features. Proactive behavior is schedule- or event-driven; features such as Calendar Intelligence and Personal Knowledge Base need not each have an independent cron job.

For this assignment, polling invoked by a cron job at a particular scheduled time, such as a daily check, counts as event driven. A continuous polling loop with `sleep()` between iterations does not count as event driven. Push notifications, such as IMAP IDLE, are also valid event triggers. In each case, demonstrate the autonomous behavior and retain its trigger and execution evidence.

The demo requirements in Section 5 apply separately: **every student must demonstrate a morning briefing, an end-of-day recap, and at least one proactive alert,** even when selecting a different combination of four advanced features.

### 2.5 What makes this assignment different

Assignment 1 built a reactive tool-using agent -- you asked, it acted. Assignment 2 built a multi-agent RAG system on Cloud Run -- cloud infrastructure, orchestration patterns, retrieval quality. Assignment 3 inverts both: your agent runs continuously on Google Cloud Run Instances with a primary cloud model and a local model fallback running on your own hardware because local inference needs your RAM. Your agent also acts on its own schedule because a personal assistant that only responds to prompts isn't a personal assistant. This is the assignment where the course's abstractions become something you actually use.

## 3. APIs and LLM Setup

> **Papa's rule.** Assignment 3 is designed to minimize access-cost asymmetry. Every student receives a $50 Google Cloud Education credit for the Cloud Run Instances deployment. The instructor may issue up to two additional $50 coupons if necessary. Local Gemma 4 models are free to run on student-owned hardware; cloud-model availability and usage entitlements depend on the provider.

Google's August 27, 2026, announcement quotes approximately $5.70 for 30 days of continuous Cloud Run Instances operation at 1 vCPU and 1 GiB RAM. This is an illustrative infrastructure estimate, not a guarantee covering additional cloud services, storage, network traffic, or model usage.

Reference: https://cloud.google.com/blog/products/serverless/introducing-cloud-run-instances

The asymmetry that remains is principally hardware. Read Section 3.7 after selecting your models.

### 3.1 Primary LLM -- NVIDIA NIM or OpenAI OAuth

**NVIDIA NIM.** Sign up at build.nvidia.com for an NVIDIA Developer Program account. NVIDIA provides developer/evaluation API access subject to current quotas, model availability, and account conditions. The endpoint `https://integrate.api.nvidia.com/v1` supports OpenAI-compatible API requests -- use the standard OpenAI Python or Node SDK with the NVIDIA endpoint and API key.

Recommended model options for A3-scale workloads include Nemotron 3.5 Lightning (`nvidia/nemotron-3.5-lightning-30b-a3b`) for lighter agentic workloads and Nemotron 3 Ultra (`nvidia/nemotron-3-ultra-550b-a55b`) for reasoning-heavy tasks. DeepSeek V4.1 Flash, GLM 5.3, Nemotron 3 Super, and other available models are alternatives. Select the exact model ID from the current NVIDIA catalog; models and account limits may change.

```python
import os
from openai import OpenAI

client = OpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
)

# Select a model ID currently available to your NVIDIA account.
response = client.chat.completions.create(
    model=os.environ["NVIDIA_MODEL_ID"],
    messages=[{"role": "user", "content": "Draft a morning briefing for today."}],
    max_tokens=4096,
)
print(response.choices[0].message.content)
```

This code illustrates the NVIDIA API path, not ChatGPT OAuth. Set `NVIDIA_MODEL_ID` to a model supported by your account and configure tools through your chosen agent platform. A model can stay listed in the NVIDIA catalog yet return HTTP 404; treat 404 as "model unavailable" and consider configuring a second cloud model to fall back to.

**OpenAI OAuth alternative.** OpenClaw and Hermes may support authentication through ChatGPT, including USC's ChatGPT Edu workspace and the models enabled for that account. Where supported, students may choose this instead of NVIDIA NIM. Use the platform's documented ChatGPT OAuth login; a separately funded OpenAI Platform API key is a different authentication path. ChatGPT Edu credentials do not supply an `OPENAI_API_KEY` to arbitrary Python or Node SDK programs.

**USC ChatGPT Edu sign-in.** USC's workspace blocks the device-code login that the platforms suggest for headless setups ("Please contact your workspace admin to enable device code authentication"). Sign in through a browser instead.

- OpenClaw: run `openclaw models auth login --provider openai` in the instance, open the printed link on your laptop, and paste the `localhost:1455` address the browser lands on back into the instance (or copy the saved login from the laptop).
- Hermes: sign in with OpenAI's Codex CLI in a browser and import that login into Hermes.

Then choose a model your workspace offers, for example `gpt-5.6-sol` (OpenClaw: `openclaw config set agents.defaults.model.primary openai/gpt-5.6-sol`; its default `gpt-5.5` is rejected for ChatGPT accounts). Codex refresh tokens are single-use, so give the laptop and the cloud instance separate sign-ins.

OpenAI models using OAuth are the recommended platform.

Students should document which cloud provider, model, and authentication method their deployed agent uses. The cloud model must execute during the hybrid routing demonstration.

### 3.2 Local fallback -- Gemma 4 via Ollama

Gemma 4 is Google DeepMind's open model family, Apache 2.0 licensed, released April 2, 2026. Install Ollama from https://ollama.com, then pull a model that fits your machine:

```
ollama pull gemma4:e2b   # Small model; practical first choice for 8 GB laptops
ollama pull gemma4:e4b   # Larger edge model
ollama pull gemma4:26b   # Higher-end 26B-A4B MoE model; more memory required
```

Any Gemma 4 model is acceptable, including E2B. There is no model-size penalty in grading. Choose based on the hardware available and demonstrate the local model actually answering requests.

The 26B-A4B model has 26B total parameters with approximately 4B active per token through mixture-of-experts. The full quantized model still needs to fit in memory. Download size is not total runtime memory consumption; operating-system overhead and context length affect feasibility. Do not assume every 16 GB laptop can comfortably run the largest variant.

Two Ollama settings matter for agent use:

- **Context length.** Ollama loads Gemma 4 with a 4,096-token context by default, whatever the model supports, and silently truncates longer prompts; agent prompts are about 13K-29K tokens (system prompt plus tool definitions). Set `OLLAMA_CONTEXT_LENGTH` on the Ollama server or `num_ctx` in a Modelfile (Hermes requires at least 64K), and check the CONTEXT column of `ollama ps`.
- **Thinking mode.** Gemma 4 has a thinking mode that is on by default: it can use the whole output budget and return an empty reply, and it adds latency. For short local tasks, disable it (`reasoning_effort: "none"` on Ollama's OpenAI-compatible API, `think: false` on the native API) or allow more output tokens, and state which you used in the performance comparison.

For current model tags and download sizes see https://ollama.com/library/gemma4.

Ollama is the required local inference interface for A3. llama.cpp-only implementations do not satisfy the assignment's Ollama integration requirement.

### 3.3 Hybrid routing pattern

The point of the hybrid architecture is task-appropriate routing -- simple or privacy-sensitive tasks may go local, reasoning-heavy tasks may go to the cloud. This is a design decision, not automatically provided by the framework.

Sketch of a router (pseudocode -- not runnable; adapt to your platform's LLM abstraction):

```python
# Pseudocode -- illustrative task-aware router.
def route(task):
    if task.privacy_sensitive and local_available():
        return call_ollama("gemma4:e2b", task)

    if task.reasoning_heavy or task.needs_long_context:
        return call_cloud(task)

    if cloud_rate_limit_hit() and local_available():
        return call_ollama("gemma4:e2b", task)

    if task.simple and local_available():
        return call_ollama("gemma4:e2b", task)

    return call_cloud(task)
```

Replace the hardcoded Gemma tag with the model you installed. `call_cloud()` means the student's chosen NIM or OpenAI OAuth integration. When the laptop is offline or asleep, its Ollama endpoint is unavailable; a Cloud Run-hosted agent cannot guarantee local fallback without connectivity. With OpenAI OAuth, your own code cannot call the cloud model with the ChatGPT credential: route inside the platform (its model selection, fallbacks or hooks), or through a local proxy that the platform uses as its model endpoint and that forwards the platform's own authenticated requests.

Your router should be honest about which model handled which task. **Log the routing decision, the task property that drove it, and whether the request succeeded.** The grading criterion "hybrid LLM routing correctness and intelligence" (20% of the assignment) rewards evidence that your routing decisions match the tasks you're routing.

**Provide a documented, reversible way to simulate a cloud rate-limit condition,** such as a flag file, a configuration setting, a mocked HTTP 429 response, or equivalent platform-supported error injection. Show the local fallback and its routing log without exhausting the provider's actual quota.

### 3.4 Messaging platforms

Pick at least one of Telegram or Discord.

**Telegram** is usually the shortest path. Open Telegram, message @BotFather, run `/newbot`, name the bot, and obtain its token. The Bot API supports long polling and HTTPS webhooks. Configure the method compatible with your deployed agent and protect the bot token.

**Discord** requires an application in the Discord Developer Portal, a bot user, a token, and an invitation to a server you control. Follow the platform's current bot permission, intent, and interaction requirements.

Both are first-class choices for A3. You need at least one; the advanced integration criterion provides an option for three or more messaging platforms simultaneously.

### 3.5 Google integration -- Gmail, Calendar, Drive

Email, Calendar, and Drive integration paths differ by platform. Google OAuth setup is common where Google APIs are used, but the skill layer is platform specific.

Gmail is not required, but a dedicated temporary email account is mandatory. IMAP/SMTP with an app password is an accepted alternative to Gmail API OAuth where the chosen provider supports it. Document the provider, authentication method, working integration and send-approval controls. A dedicated temporary Google Calendar is still required; personal and USC email accounts and calendars remain prohibited.

- **OpenClaw** students may use the `gog` skill via gogcli at https://github.com/openclaw/gogcli. It provides Gmail, Google Calendar, and Google Drive management. Install using its documented instructions and configure OAuth for the dedicated temporary account. Its default setup line authorizes several Google services, including Drive and Contacts, and documents sending; authorize only the services and scopes you need.
- **Hermes** students may use the built-in email integration documented at https://hermes-agent.nousresearch.com/docs/user-guide/messaging/email. Verify the integration's supported authentication and capabilities using current Hermes documentation. Configure a compatible Calendar integration separately if the email integration does not provide one. This integration is a messaging channel and answers incoming email automatically: check that it cannot send without the approval §2.3 requires, or use a read-and-draft email skill with sending behind an approval instead.

Students who use Google APIs should:

1. Create a Google Cloud project at https://console.cloud.google.com, enable the Gmail API and Google Calendar API, and optionally the Drive API.
2. Configure the OAuth consent screen and authorize the dedicated temporary account. Choose Testing or In production based on Google's current rules and your application. Test authorization and token refresh during the 48-hour operation window. In Testing status, refresh tokens for restricted or sensitive scopes expire after 7 days: authorize again shortly before the 48-hour window.
3. Request the narrowest scopes needed. `gmail.readonly` is a restricted scope; `gmail.send` is sensitive; `gmail.compose` is restricted and supports draft-management operations. Do not assume that read and send scopes together authorize creating drafts. The broad `https://mail.google.com/` scope is also restricted. Draft-management scopes may also permit sending. A read-and-draft policy must therefore be enforced in code with a human approval gate and recipient allowlist, rather than inferred solely from OAuth scope names.
4. Verify whether OAuth app verification or additional security assessment requirements apply to the selected scopes, audience, and deployment. Do not assume that one configuration is exempt from every Google verification requirement.

Current authoritative scope reference: https://developers.google.com/workspace/gmail/api/auth/scopes

**Required for every student:** Use a dedicated temporary email account with a provider of your choice, such as Gmail, Yahoo Mail, Proton Mail, or Zoho Mail created exclusively for this assignment and a dedicated temporary Google Calendar. Personal and USC email accounts and calendars must not be connected. Use synthetic messages and calendar events only.

Both OpenClaw and Hermes are graded identically on the required email and calendar behaviors, regardless of which platform-specific integration implements them.

### 3.6 Weather and news

**Weather.** Students choose a weather integration path appropriate to their platform. Multiple community-supported options exist for OpenClaw and Hermes; document the selected method in the README. Weather is evaluated as part of the morning briefing when that feature is demonstrated, not by which specific API or plugin was selected.

Hermes weather paths include:

- FahrenheitResearch Hermes Weather Plugin -- https://github.com/FahrenheitResearch/hermes-weather-plugin
- Composio Weathermap for Hermes -- https://composio.dev/toolkits/weathermap/framework/hermes-agent

OpenClaw weather paths include:

- OpenWeather API MCP server (community-maintained)
- LobeHub OpenClaw weather skill -- https://lobehub.com/skills/openclaw-openclaw-weather
- Additional community skills from compatible skill registries

**News.** Options include NewsAPI, Guardian Open Platform, and RSS-based aggregators. Pick one and document it. News is optional in the morning briefing.

### 3.7 Hardware-shape asymmetry

An 8 GB laptop may not run a larger Gemma 4 model reliably. Gemma 4 E2B is explicitly acceptable for this assignment and is a sensible choice on constrained hardware. E4B and 26B-A4B are alternatives for machines with more available memory. Start with the smallest Gemma 4 variant, E2B, on an 8 GB laptop. Check the model together with the required agent context and other running applications before choosing a larger variant.

Reference build observation: the Hermes reference used a Mac with 24 GB unified memory and `gemma4:e4b` successfully during its recorded 48-hour run. This result does not establish that the same model and agent context fit on an 8 GB laptop; start with E2B as recommended above.

Ollama provides prebuilt binaries and is the required local interface. A suitable CPU-only model can be slower than GPU-accelerated inference; document actual measured latency in your report. Measure a full agent turn with tools, not only a chat reply: agent prompts are large, and a cold local turn can take minutes. Restricting the agent's tool list, keeping the model loaded (`keep_alive`) and routing short tasks locally make local inference practical.

If your hardware cannot run even Gemma 4 E2B locally, you may complete the assignment using the cloud LLM alone and document this limitation in your Personalization Profile. This accommodation remains permitted, but it reduces the evidence available for the hybrid LLM routing criterion. Consult the grading rubric.

## 4. Deploying on Cloud Run Instances and Your Hardware

Assignment 3 deploys the personal AI assistant (OpenClaw or Hermes) on Google Cloud Run Instances, Google's long-running singleton container platform introduced August 27, 2026. This is distinct from ordinary request-driven Cloud Run services and is designed for long-lived applications such as personal AI agents.

Your cloud agent connects to its primary cloud model over the provider's authenticated API or supported OAuth path. The fallback Gemma 4 model runs through Ollama on your own laptop or desktop, reached privately through Tailscale.

The companion `Deployment_Reference.pdf` provides an optional infrastructure-oriented walkthrough for both platforms. It is not a reference implementation of the assignment's skills, routing intelligence, memory behavior, or security audit.

### 4.1 Prerequisites

- Python, Git, and Node.js as required by the chosen platform; follow current OpenClaw or Hermes version requirements.
- Ollama installed and running with a Gemma 4 model on the local machine. Ollama normally serves HTTP on port 11434.
- Docker or equivalent container isolation for the cloud agent deployment.
- A Google Cloud project with Cloud Run Instances, Cloud Storage, and necessary APIs enabled.
- A dedicated Google Cloud Storage bucket for durable agent workspace and memory.
- Tailscale access for connecting the Cloud Run Instance to local Ollama.
- A Telegram or Discord account and bot integration.
- API keys and OAuth credentials for the chosen services. Google Cloud Secret Manager is recommended for storing runtime credentials.
- The gcloud CLI with its beta component (`gcloud components update && gcloud components install beta`): Cloud Run Instances commands are in beta.

### 4.2 Platform-specific setup

Follow the canonical install path from Section 2.1 and the Google Cloud Run Instances documentation. Configure the OpenClaw or Hermes container to serve its gateway and messaging integration.

Initialize workspace files with non-sensitive synthetic content that reflects how you want the agent to behave. Do not enter real personal data. Configure at least one messaging channel and verify you can send and receive messages before proceeding to skills.

Cloud Run Instances settings:

- Use 1 vCPU initially to minimize cost (rather than the typical 2-vCPU default).
- Use 1 GiB RAM as a low-cost starting point; 2 GiB is permitted when needed, including for OpenClaw. Record the reason for the selected memory allocation in your report. Increase memory if the configured OpenClaw/Hermes workload needs more. An instance that exceeds its memory allocation is terminated.
- Configure the appropriate container image, port, start command, and restart behavior.
- Mount or otherwise use the required Cloud Storage bucket for persistent workspace and memory. Do not depend on container-local state for long-term persistence.
- Configure the agent's stable HTTPS URL and access restrictions. The gateway must be reachable by authorized graders.
- Use Secret Manager where possible for API keys, gateway secrets, and other sensitive runtime credentials.

**Deploy the correct resource type.** Cloud Run Instances use the `gcloud beta run instances` command family, not `gcloud run deploy` or `gcloud beta run services deploy`. The latter commands deploy Cloud Run services, which are different resources.

For example, after building and publishing a compatible container image:

```
gcloud beta run instances deploy INSTANCE_NAME \
   --image IMAGE_URL \
   --region REGION
```

Replace all placeholders and configure the required CPU, memory, port, storage, credentials, and network settings. This command illustrates the correct resource type; by itself, it is not a complete deployment.

**Region selection matters.** Choose a region supported by Cloud Run Instances. At the time of this document, `us-central1`, `us-east1`, and `europe-west1` are excluded from Cloud Run Instances availability, even though they may support ordinary Cloud Run services. Check Google's current documentation before deploying.

Official references:

- https://cloud.google.com/blog/products/serverless/introducing-cloud-run-instances
- https://docs.cloud.google.com/run/docs/instances/create-and-manage-instances
- https://docs.cloud.google.com/run/docs/locations

**Cloud Storage persistence:**

- Mount the required Cloud Storage bucket at a directory appropriate to the actual OpenClaw or Hermes workspace and memory configuration.
- Cloud Run Instances use instance-specific volume commands. For example, after creating an instance:

  ```
  gcloud beta run instances update INSTANCE_NAME \
     --region REGION \
     --add-volume mount-path=MOUNT_PATH,type=cloud-storage,bucket=BUCKET_NAME,readonly=false
  ```

- Ensure that the runtime identity has the appropriate bucket permissions and that the container user can access the mounted path.
- Cloud Storage FUSE is not a fully POSIX-compatible local filesystem. Do not assume that concurrent writes are automatically serialized or atomic.
- Verify persistence by writing a harmless test memory, restarting the instance, and demonstrating that the agent can still retrieve it.

Official reference: https://docs.cloud.google.com/run/docs/configuring/instances/cloud-storage-volume-mounts

**Tailscale connection to local Ollama:**

1. Install and authenticate Tailscale on the student's local machine running Ollama.
2. Use Tailscale's supported Google Cloud Run deployment pattern for the cloud-side connection. Because the managed container environment does not expose the usual TUN device, use Tailscale's documented userspace networking/proxy approach.
3. Configure the OpenClaw or Hermes cloud agent's Ollama requests to pass through that Tailscale connection to the local machine and port 11434. A running proxy does not by itself guarantee that the model client uses it.
4. Make the local Ollama service reachable through the intended private connection. Ollama normally binds to loopback; changing its listener must not unintentionally expose it to unauthorized public or LAN clients.
5. Verify an actual Gemma 4 inference request from the deployed cloud agent, including the responding model identity and relevant routing log entry.
6. Separately verify that the primary cloud LLM remains reachable through its configured authenticated route.

**Gateway versus inference routing:** The OpenClaw/Hermes gateway listener and the outbound Ollama model connection serve different purposes. Configuring a gateway to listen on a tailnet address does not automatically route inference requests to a laptop. Configure each path independently.

Official guide: https://tailscale.com/docs/install/cloud/cloudrun

### 4.3 Scheduling -- cron or heartbeat

Proactive behavior needs a scheduler. Options depend on your platform:

- OpenClaw and Hermes support scheduled tasks through their respective platform mechanisms. Configure recurring jobs using current platform documentation.
- Scheduling can drive the morning briefing and evening recap. Context-aware alerts may also be triggered by events detected by the agent.

The long-running Cloud Run Instance is the intended host for the agent and its scheduler. Do not confuse this platform with request-driven Cloud Run services.

### 4.4 Continuous operation

The syllabus requires 48 hours of continuous operation demonstrated with evidence -- log excerpts, timestamps, or uptime measurements. This is a graded criterion (part of the "memory, personalization, and scheduling" 15%).

> **Papa's rule.** 48 hours means 48 hours. If the agent crashes at hour 30 and must be manually restarted, you have not demonstrated an uninterrupted 48-hour operational window. Log every start, crash, and restart. Cloud Run Instances may also restart automatically; preserve memory and verify normal recovery.

Practical implications:

- Run your agent on Google Cloud Run Instances with its configured restart behavior.
- Log timestamped scheduled-job execution, incoming message handling, routing decisions, model failures, and restarts.
- Demonstrate continuous availability and correct scheduled behavior over a 48-hour period. An automatic managed-platform restart is not by itself a failure if the agent recovers, preserves state, and resumes expected behavior. Cloud Run Instances and Cloud Storage volume mounts are Preview services. Preserve timestamped evidence of any platform incident or automatic restart, state restoration and resumed scheduled work. A normal platform-managed restart with successful recovery is acceptable; document any genuine outage or missed job for evaluation.

For long runs, the recommended reliability setup combines automatic connectivity checks and recovery with scheduled clean restarts of the cloud agent instance every three hours. Preserve durable state before shutdown, restore it at startup, and log each planned restart and recovery. Ensure scheduled work resumes without loss or duplicate execution. Continue to document genuine outages and missed jobs; a planned restart is not proof of successful recovery.

- Document any genuine service outage or missed scheduled job.
- Choose evidence sources that persist before the window starts (append-only logs on the bucket, Cloud Logging, the platform's job run history), and export the evidence right after the window: rotated backups and instance-local files disappear.

### 4.5 Concurrent-write safety

Your workspace files are shared state. If the cron-fired morning briefing writes to SOUL.md at the same time a Telegram-fired message handler also writes, you have a race.

Options include single-writer discipline, version-aware writes, or a lightweight append-only journal consolidated periodically. Choose one and document it. A Cloud Storage mount does not automatically make simultaneous updates transactional; local file locks alone may not provide the desired guarantees across restarts and external storage operations.

### 4.6 Suggested reference architecture

The recommended topology is:

```
Telegram / Discord
        |
        v
Google Cloud Run INSTANCE (OpenClaw or Hermes)
  - Gateway / message handling
  - Skills and tool use
  - Task-aware hybrid LLM router
  - Cron / heartbeat scheduler
  - Memory and personalization adapter
        |
        +---- HTTPS / authenticated provider ----> NVIDIA NIM or OpenAI OAuth
        |
        +---- Tailscale userspace connection ----> Student laptop
        |                                           Ollama :11434
        |                                           Gemma 4 (any size)
        |
        +---- Cloud Storage bucket --------------> Persistent workspace/memory
        |
        +---- Google Cloud logging/monitoring ----> Execution evidence
        |
        +---- Secret Manager (recommended) ------> Credentials
```

Cloud Run Instances hosts the orchestration and platform runtime. The student's machine provides local model inference, not a second complete personal assistant. When the laptop sleeps or disconnects, the cloud agent may remain available, but the local inference path will not.

This reference architecture illustrates the required components. Students may implement routing, memory adaptation, and scheduling using the native primitives of either OpenClaw or Hermes.

The optional `Deployment_Reference.pdf` provides more specific infrastructure configuration examples, including container construction, Tailscale startup, platform model endpoints, Cloud Storage mounts, and Cloud Run Instances deployment. Students remain responsible for validating those examples against current platform releases.

## 5. Submission

Submit to Brightspace as a single ZIP. Deadline per the course schedule. Required deliverables:

1. **Source code.** Complete platform configuration, skills you created or installed, hybrid routing logic, scheduling setup, and container/deployment configuration. Exclude real API keys from source code and ordinary configuration; put placeholders in `.env.example`.
2. **Deployment evidence.** Google Cloud Run Instances HTTPS URL. Log excerpts or screenshots demonstrating at least 48 hours of continuous operation. Timestamp coverage should show the full 48-hour window, not just the start and end. Include evidence of the Cloud Storage persistence configuration.
3. **Security audit document.** A threat model identifying at least 5 risks, the mitigations you implemented, and known remaining risks you did not mitigate (with rationale). Document container isolation and at least one additional security measure. If prompt-injection defense is one of your claimed measures, document at least three distinct attempted attacks and their pass/fail results.
4. **Performance comparison report.** Response time, output quality, and cost analysis between your cloud model (NIM or OpenAI OAuth) and local Gemma 4, across at least three task types you route between. Include your routing decisions and evidence they were correct.
5. **Personalization Profile.** Workspace configuration files -- SOUL.md and USER.md for OpenClaw, corresponding SOUL.md and context/memory files for Hermes. Use only synthetic, non-sensitive personalization data.
6. **Process Log** (see Section 6 for format).
7. **Demo video,** 5-7 minutes MP4. Must show:
   - Morning briefing being delivered
   - Real-time request via your messaging platform
   - Hybrid routing in action (both remote and local models actually running during the demo, not claimed via screenshot)
   - At least one proactive alert
   - End-of-day recap (may be simulated if timing doesn't align with when you record)

**Grader access.** Provide the Cloud Run Instance URL and any necessary test username/password and OpenClaw/Hermes gateway password or key through the Brightspace submission. Do not commit secrets to the source repository or display them in the demo video. Use only dedicated temporary accounts and synthetic data. After grading, rotate the supplied credentials if you intend to keep using the agent. Some gateways refuse or disable a key that is too short (Hermes requires at least 16 characters): test the key from outside before submitting.

**Naming:** `firstname_lastname_a3.zip`. Inside the ZIP, use a standard project layout -- README at the root explaining how to run the code, deliverables in named subdirectories or at the root.

## 6. Academic Integrity

This assignment is subject to USC's academic integrity policies. Specifically:

- **Individual work.** Assignment 3 is an individual assignment. You may discuss general concepts and platform choices with classmates, but the source code, deployment, and written deliverables must be your own work.
- **No sharing of source code between students.** This includes platform configurations and custom skills. Discussing "how did you handle X" is fine; sharing the code that does X is not.
- **A2A collaboration exception.** If you choose the A2A advanced integration option, you may connect your independently developed assistant to another student's independently developed assistant and exchange test messages. Each student must independently implement and submit their own code and evidence.
- **AI-assisted development is allowed and expected.** This is a course about building AI systems. Using LLMs (Claude, GPT, Gemini, Grok, local models) to help write, debug, and refactor code is expected. Using LLMs to substitute for your own understanding of the material is not.
- **Attribution.** Any code copied or substantially adapted from external sources (tutorials, GitHub repositories, framework documentation examples, Stack Overflow) must be attributed in code comments AND in your process log. Attribution format: `# Adapted from <source URL> -- <one-line rationale>`.
- **Platforms are building blocks, not solutions.** Building on OpenClaw or Hermes is the point of this assignment. Use their SDKs and canonical patterns; extending or forking is allowed and encouraged. Attribute at the fork point in your README. Skills you create, hybrid routing logic, security implementations, and personalization files must be your own work.
- **Sanctions.** Violations are reported to the USC Office of Academic Integrity. Consequences range from assignment failure to course failure to expulsion, per USC policy.

### Process Log

You must submit a Process Log documenting how AI tools contributed to your development. The process log is part of the code quality / documentation / demo criterion (10%) and is not optional.

Format: Markdown file named `PROCESS_LOG.md` in the root of your submission. Contents:

1. **AI tools used.** List every LLM you used during development (Claude, ChatGPT, Gemini, Grok, GitHub Copilot, Cursor, local Ollama models), including which version if you know it.
2. **Development narrative.** Chronological account of how you built the assignment, 200-300 words. What worked, what didn't, where you got stuck, how you got unstuck. Include specific AI prompts that produced material output.
3. **AI-generated code attribution.** For any substantial function, class, or module where AI generated the initial draft, note it. Format: `src/router.py -- hybrid routing scaffold generated by Claude Opus 4.8, refactored for rate-limit handling`. Not every one-line completion needs attribution -- use judgment for what's substantial.
4. **Verification narrative.** How you tested the AI-generated code beyond running it. Did you write tests? Did you trace execution manually? Did you compare against reference documentation? Vibe-coding without verification does not demonstrate mastery.
5. **What you learned.** 2-3 sentences on what the AI tools couldn't do that you had to figure out yourself. This is the pedagogical anchor.

Write in your own voice. Grading considers concrete process evidence and demonstrated understanding, not superficial writing-style indicators.

## 7. Rubric

### 7.1 Weight distribution

| Criterion | Weight |
| --- | --- |
| Hybrid LLM routing correctness and intelligence | 20% |
| Proactive features -- briefings, alerts, recaps quality | 15% |
| Security implementation and audit quality | 15% |
| Skill integration and overall agent utility | 15% |
| Memory, personalization, and scheduling | 15% |
| Code quality, documentation, and demo | 10% |
| One of: custom skill published to ClawHub; A2A integration with another student's Personal Assistant; integration with 3+ messaging platforms simultaneously | 10% |
| **Total** | **100%** |

### 7.2 Grading criteria detail

**Hybrid LLM routing correctness and intelligence (20%).**

Full credit:

- Router selects local Gemma or the chosen cloud LLM based on task properties -- context length, reasoning depth, privacy sensitivity, or rate-limit state.
- Routing decisions are logged and inspectable. A TA can see why each task was routed where.
- Both models run in your submission (demo video shows both, not just configuration screenshots).
- Any Gemma 4 model is acceptable, including E2B; model size alone carries no penalty.
- Performance comparison report includes evidence the routing decisions were correct for at least three task types.

Partial credit:

- Both models integrated but routing logic is trivial (e.g., always-cloud with a manual local fallback flag).
- Routing decisions are made but not logged.
- Cloud-only submission under the documented hardware accommodation cannot demonstrate full hybrid operation.

No credit for functional hybrid routing:

- Only one model integrated without an approved hardware accommodation; "hybrid" is aspirational.
- Routing logic exists but never fires -- dead code.

**Proactive features -- quality and usefulness (15%).**

Full credit:

- At least 4 features from Section 2.4 implemented.
- Appropriate scheduled or event-driven features run proactively, without requiring an explicit user command.
- Content is genuinely useful -- briefings, alerts, and other features use real data from the dedicated temporary test accounts.

Partial credit:

- Features exist but are triggered manually rather than by schedule or relevant event.
- Content is thin or largely template output.

No credit:

- Fewer than 4 features, or all claimed proactive features require manual prompting.

**Security implementation and audit quality (15%).**

Full credit:

- Container isolation plus at least one additional security measure from Section 2.3 implemented and demonstrable.
- Threat model identifies at least 5 risks with concrete mitigations.
- If prompt-injection defense is a claimed measure, it is evaluated with at least 3 distinct attempted attacks (documented pass/fail).
- Credentials are stored securely, never committed to git or included in source code. Grader-access credentials are submitted separately through Brightspace.

Partial credit:

- Security measures implemented but weakly (e.g., input validation that only checks for empty strings).
- Threat model lists risks without concrete mitigation strategies.

No credit:

- No demonstrable security measures or container isolation; API keys embedded in source code.

**Skill integration and overall agent utility (15%).**

Full credit:

- At least 4 skills configured and working: calendar, email, web search, plus one student-chosen skill, created or installed.
- Skills are exercised in the demo or verifiable through the deployed agent.
- The additional skill adds meaningful functionality; original custom development is not required for this criterion.

Partial credit:

- Skills configured but not exercised.
- The additional skill is present but contributes little useful functionality.

**Memory, personalization, and scheduling (15%).**

Full credit:

- Persistent memory across sessions, including across agent restarts.
- Personalization Profile shows genuine customization using non-sensitive test data.
- Cron/heartbeat scheduling verifiably fires on schedule.
- Cloud Storage bucket provides durable persistence.
- 48 hours of continuous operation demonstrated with log evidence.

Partial credit:

- Memory works within a session but does not reliably persist across restarts.
- Continuous operation demonstrated for shorter than 48 hours or insufficiently evidenced.

**Code quality, documentation, and demo (10%).**

Full credit:

- README covers setup and deployment sufficiently for TA verification.
- Code is readable, with obvious bugs absent.
- Demo video shows all five required demonstration items from Section 5.
- Process Log is present and documents actual AI-assisted development and verification.

**Advanced integration criterion (10%).** Pick one of:

- Custom student-created skill published to ClawHub (OpenClaw), or, for Hermes, to a public GitHub repository used as a Hermes skill tap, to ClawHub, or to skills.sh. Submit the public location, a commit hash or pinned version, and a transcript of installing and running the skill on a fresh Hermes install. Installing from a direct SKILL.md URL is not accepted and will be penalized.
- A2A integration with another student's personal assistant.
- Integration with 3 or more messaging platforms simultaneously. This option requires unified persistent memory across the messaging platforms. For Hermes, one `HERMES_HOME` serving all channels satisfies this requirement when those channels actually share the same persistent memory. Demonstrate cross-platform context continuity.

Anyone earns the full 10%. Attempting more than one does not earn extra credit -- this criterion is part of the base 100%.

### 7.3 Late and regrade policy

Late submissions and regrade requests follow the course-canonical policy in the syllabus. Two grace days available across all assignments; 30% penalty after grace days exhausted; regrade window closes 2 days after the Brightspace form is posted.
