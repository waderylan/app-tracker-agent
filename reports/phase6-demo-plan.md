# Demo video script

Follows `docs/assignment/Assignment3_local_Gemma.pdf` Part 4 (16 steps, **12 minutes max**) and `Assignment3_Video_Instructions.pdf`. Traceability: P6-9.

Run every command from the repository root on the laptop.

| Steps | Where |
| --- | --- |
| 4, 5, 7, 9 (agent prompts) | Chrome, OpenClaw dashboard at `https://a3-agent.<tailnet>.ts.net/`, **main chat** (not the Alerts session) |
| 12, 13, 14, 15 (results) | Telegram desktop app, bot chat |
| 2, 3, 6, 8, 10, 11, 13, 15 (commands) | PowerShell at the repository root |

---

## Before recording

- [ ] Record **before 07:30 PT**. The briefing sends once per day, so after the 07:30 scheduled send, step 13 prints `briefing skipped: already_sent`.
- [ ] `node deploy/local/renew-google.ts age` passes (renew if it exits 1).
- [ ] Laptop plugged in and awake. Ollama running. Tailscale connected.
- [ ] Opened the deployed dashboard in Chrome in the last day and it answered.
- [ ] Open off-screen first: dashboard tab, Telegram **desktop** app, and one PowerShell terminal at the repo root with large text.
- [ ] Nothing secret on screen: no `.env`, tokens or share links. Close personal tabs and notifications.
- [ ] No cloud restarts or redeploys until recording ends.
- [ ] Start a USC Zoom meeting: **Record > Record on this computer > Record without audio**, then **Share Screen > Desktop 1**.
- [ ] **Right before pressing Record:** add a timed event on the test account's default calendar starting **25 minutes from now**. Its alert arrives in Telegram within the first 10 minutes of recording.

---

## Step 1: Device ID

Windows **Settings > System > About**. Show **Device ID** and **Product ID**.

## Step 2: OpenClaw version

```powershell
gcloud logging read 'resource.labels.instance_name="job-assistant" AND jsonPayload.message:\"webchat connected\"' --project=csci-599-hw3 --freshness=1d --limit=1 --format='table(timestamp,jsonPayload.message)'
```

Expect: `webchat connected ... webchat v2026.10.9 build=2026.10.9-...`. The running gateway writes this line when the dashboard connects, so it appears once the dashboard tab is open. Keep the `\"` escapes: PowerShell 5 drops plain inner quotes.

## Step 3: Local Gemma

```powershell
ollama list
```

Expect: `gemma4:e4b`

```powershell
tailscale serve status
```

Expect: `tcp://...:11434 --> tcp://127.0.0.1:11434`

## Step 4: Request 1 (local)

Dashboard:

```text
What is 12 times 9?
```

Expect: **108**. First reply can take up to about 45 s. If an "Exec approval needed" box appears, click **Allow once**.

## Step 5: Request 2 (cloud)

Dashboard:

```text
Explain step by step why the sky is blue.
```

Expect: a step-by-step answer. Wait for the full reply.

## Step 6: Turn Ollama off

System tray > Ollama icon > **Quit Ollama**. Then:

```powershell
curl.exe -s -m 3 http://127.0.0.1:11434/api/tags | Out-Null; if ($LASTEXITCODE -ne 0) { "Ollama is off" }
```

Expect: `Ollama is off`. **Wait about 30 s.**

## Step 7: Request 3 (private, Ollama off)

Dashboard:

```text
This is confidential: remind me my locker code is on a sticky note.
```

Expect: a **held** message (the task is not processed and not sent to any model). This is the README policy.

## Step 8: Turn Ollama back on

Start the Ollama app. Then:

```powershell
ollama list
```

Expect: `gemma4:e4b`. **Wait about 30 s.**

## Step 9: Request 4 (private, Ollama on)

Dashboard:

```text
This is confidential: say "back online" in three words.
```

Expect: a short reply. Can take up to about 45 s while the model reloads.

## Step 10: Routing log

```powershell
powershell deploy/local/routing-log.ps1
```

Expect, newest first:

| Request | Route | Rule | Model | ok |
| --- | --- | --- | --- | --- |
| 4 | local | `privacy_sensitive` | gemma4:e4b | True |
| 3 | held | `privacy_local_unavailable` | none | False (expected) |
| 2 | cloud | `reasoning_heavy` | gpt-5.6-sol | True |
| 1 | local | `simple_task` | gemma4:e4b | True |

Point at the four rows. The times match the requests above.

## Step 11: Gemma loaded

```powershell
ollama ps
```

Expect: `gemma4:e4b` loaded.

## Step 12: Messaging app

Telegram desktop, to the bot:

```text
Hi, what can you do?
```

Expect: a capability list.

## Step 13: Morning briefing delivered

```powershell
node deploy/local/run-report.ts briefing
```

Expect: `briefing delivered at ...` in the terminal, then the briefing arriving in Telegram (calendar, weather, email).

## Step 14: Proactive alert

Show Telegram: **"New meeting on your calendar"** and **"Meeting in N minutes"** for the event added before recording. You did not ask for these. If they have not arrived yet, wait (the system polls every 10 minutes).

## Step 15: End-of-day recap

```powershell
node deploy/local/run-report.ts recap
```

Expect: `recap delivered at ...`, then the recap arriving in Telegram.

## Step 16: Stop

Zoom **Stop recording**, then **End Meeting**. Wait for the conversion.

---

## After recording

- [ ] The MP4 (in `Documents/Zoom`) is under 12:00 and shows every step.
- [ ] Rename it `Assignment3-CSCI599-<USCusername>.mp4` and upload to Brightspace, Assignment #3.
- [ ] Copy it, keeping its name, to `evidence/demo/`.
- [ ] In the Brightspace **Comments** box: Tailscale share link, agent URL, test email account and password, test calendar account and password. Never put these in the repo or the video.
- [ ] Delete the test calendar event.
