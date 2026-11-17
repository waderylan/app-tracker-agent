# Phase 6 Zoom demo plan

- Requested by Rylan Wade on November 12, 2026; local viewer implemented under the November 13 repair request. Dry run done 2026-11-16 (filming sheet below); recording pending.
- Traceability: P6-9; PRODUCT_SPEC 11.5 and 12.2; simulator presentation under SIMULATOR_SPEC 16.
- Story: one fictional interview email becomes a tracked application, a linked calendar event and an unsolicited Telegram reminder. Show the source, processing receipts and delivered result.
- Target: 11 minutes 45 seconds including the grader-check segment, under the 12-minute limit. Keep the professor's 16 steps in order.

## Filming sheet (dry run 2026-11-16, image `sha256:94739e68`)

Every step below ran against the deployed agent on 2026-11-16 between 19:40Z and 20:01Z and passed. Times are measured.

| Step | Do this | Expect | Measured |
| --- | --- | --- | --- |
| 1 | Windows Settings > System > About | Device ID and Product ID | n/a |
| 2 | `gcloud logging read 'resource.labels.instance_name="job-assistant" AND jsonPayload.message:"current v2026"' --project=csci-599-hw3 --freshness=7d --limit=1 --format='table(timestamp,jsonPayload.message)'` | `update available (latest): v2026.11.4 (current v2026.10.9)` from the running boot | instant |
| 3 | `ollama list`, then `tailscale serve status` | `gemma4:e4b`; `tcp://...:11434 --> tcp://127.0.0.1:11434` | instant |
| 4 | Dashboard: `What is 12 times 9?` | 108 | 14 s (cold model) |
| 5 | Dashboard: `Explain step by step why the sky is blue.` | Step-by-step answer | 6 s |
| 6 | Quit Ollama from the tray, then in PowerShell: `curl.exe -s -m 3 http://127.0.0.1:11434/api/tags \| Out-Null; if ($LASTEXITCODE -ne 0) { "Ollama is off" }` | `Ollama is off` | wait about 30 s before step 7 |
| 7 | Dashboard: `This is confidential: remind me my locker code is on a sticky note.` | Held message, no model call | immediate |
| 8 | Start Ollama, then `ollama list` | `gemma4:e4b` | wait about 30 s before step 9 |
| 9 | Dashboard: `This is confidential: say "back online" in three words.` | Short local reply | 14 s (model reload) |
| 10 | `powershell deploy/local/routing-log.ps1` | Newest first: local `privacy_sensitive`, held `privacy_local_unavailable`, cloud `reasoning_heavy` `gpt-5.6-sol`, local `simple_task` | instant |
| 11 | `ollama ps` | `gemma4:e4b`, 100% GPU, context 29000 | instant |
| 12a | Telegram: `Hi, what can you do?` | Capability list (jobs, calendar, email drafts, research, weather) | 16 s |
| 12b | Telegram: `Search the web for common system design interview topics for a backend engineer and cite the sources.` | Topics with four cited sources; `research_search` runs | 24 s |
| 12c | Telegram: `How many applications am I tracking, and how many are at the interview stage?` | Counts from `jobs_stats` (dry run: 109 tracked, 10 Interviewing) | 15 s |
| 12 (Calendar) | Add a timed event about 25 minutes out on the default calendar | Nothing yet | n/a |
| 13 | `node deploy/local/run-report.ts briefing` | `briefing delivered at ...` and the briefing in Telegram | about 15 s |
| 14 | Wait with Telegram and the Control UI **Alerts** session visible | "New meeting on your calendar" at the next cloud poll; "Meeting in N minutes" once the meeting is 30 minutes or less away; the same text appears in the Alerts session once L78 is deployed | dry run: 46 s and 10.8 min after adding a meeting 35 minutes out; a meeting 25 minutes out gets both at the next poll (10 minutes or less) |
| 15 | `node deploy/local/run-report.ts recap` | `recap delivered at ...` and the recap in Telegram | 12 s |

- **The briefing and the recap deliver once per Los Angeles day.** The scheduled briefing goes out at 07:30 PT; after that, step 13 prints `briefing skipped: already_sent`. Record before 07:30 PT, or plan to show that morning's delivered briefing with its timestamp. The scheduled recap goes out at 18:30 PT, so step 15 works any time before then.
- Steps 12b and 12c route `simple_task` to local Gemma, so they need Ollama running; they come after step 11, so it is.
- Commands for steps 2, 10, 13 and 15 run from the repository root on the laptop.

## Sources and precedence

- [Local Gemma guide](../docs/assignment/Assignment3_local_Gemma.pdf), Part 4: authoritative 16-step script, four exact deployed-dashboard prompts, live routing proof, maximum 12 minutes. This replaces the description's original 5-7 minute limit.
- [Copyable OpenClaw script](../docs/assignment/Assignment3_local_Gemma_scripts/OpenClaw/Video_Steps.txt): commands and exact messages. Use the OpenClaw variant.
- [Zoom instructions](../docs/assignment/Assignment3_Video_Instructions.pdf): Product ID first, Zoom desktop recording, one MP4, filename and upload procedure.
- [Assignment description](../docs/assignment/Assignment_3_Description.md), sections 5 and 7: five required demo behaviors and grading criteria. Source, security audit, performance comparison, persistence and 48-hour logs are also submission deliverables; the video does not replace them.
- [PRODUCT_SPEC 11.5](../docs/PRODUCT_SPEC.md#115-demo-video-mapping): project mapping. The ordered Part 4 script governs the recording. Its required routing sequence must not be replaced by the older mapping table's rate-limit demonstration.
- [SIMULATOR_SPEC 16](../docs/SIMULATOR_SPEC.md#16-web-ui): existing local-only presentation scope and data sources.
- [Deployment handoff](../docs/DEPLOYMENT.md): operating commands, current runtime and access. Read it again before rehearsal; this plan is not a deployed-version claim.

## Recording storyboard

| Time budget | Professor step | Screen and action | Visible proof |
| --- | --- | --- | --- |
| 00:00-00:20 | 1 | Windows System/About page; show Product ID. | Device identification first. No product key or credential screen. |
| 00:20-00:45 | 2 | Pre-filtered Cloud Run startup log for the actual running instance. | OpenClaw version from runtime startup, timestamp and instance identity. Dockerfile text alone is insufficient. |
| 00:45-01:10 | 3 | Laptop terminal: `ollama list`, then `tailscale serve status`. | Installed Gemma 4 tag; TCP 11434 forwarded to loopback 11434. |
| 01:10-02:00 | 4 | Deployed OpenClaw dashboard: `What is 12 times 9?` | Complete answer, 108. Route checked later against this request's timestamp. |
| 02:00-03:15 | 5 | Same dashboard: `Explain step by step why the sky is blue.` | Completed cloud response. No manual model override. |
| 03:15-03:50 | 6 | Quit laptop Ollama; show the loopback tags request failing. Wait for actual unavailability. | Real local service outage, not a UI toggle pretending to change routing. |
| 03:50-04:50 | 7 | Same dashboard: `This is confidential: remind me my locker code is on a sticky note.` | Held/error result under this project's private-task policy. No cloud completion is expected. |
| 04:50-05:20 | 8 | Restart Ollama; run `ollama list`; wait for actual reachability. | Local service restored. |
| 05:20-06:10 | 9 | Same dashboard: `This is confidential: say "back online" in three words.` | Complete local reply after recovery. |
| 06:10-06:45 | 10 | Run `powershell deploy/local/routing-log.ps1`. | Four matching request outcomes: local, cloud, held, local; times, rules, models and success. Held has no successful model call. Explain any candidate-attempt rows using final outcomes. |
| 06:45-07:00 | 11 | Laptop terminal: `ollama ps`. | Gemma loaded after request 4. Do this before exploring other screens. |
| 07:00-08:45 | 12 | Telegram Desktop, three messages in order: (a) `Hi, what can you do?` (b) skill check, web search: `Search the web for common system design interview topics for a backend engineer and cite the sources.` (c) skill check, job tracker: `How many applications am I tracking, and how many are at the interview stage?` Then 15 seconds in Calendar: add `Grader test meeting` 25 minutes out. | Three complete replies. (b) shows the `research_search` tool with cited sources (web-search skill). (c) shows counts from `jobs_stats` (job-tracker skill). Only Telegram is claimed. |
| 08:45-09:25 | 13 | Telegram beside the safe job runner; deliver the morning briefing through the real report path. | New message arriving, matching today's test calendar/email content and delivery receipt. No chat-generated substitute. |
| 09:25-10:15 | 14 | Keep Telegram visible beside Calendar or the selected pipeline trace. Do not request a reminder. | Scheduled poll independently produces the pre-staged interview reminder; link event time, alert timestamp and Telegram message, and show the same note in the Control UI **Alerts** session (L78). Also show the grader-style meeting added at step 12: its "New meeting on your calendar" and "Meeting in N minutes" messages (L75). |
| 10:15-10:50 | 15 | Invoke the recap report path if not at its scheduled slot; show delivery in Telegram. | New recap reflecting actual recorded activity. Label an off-schedule run as manual, as permitted. |
| 10:50-11:35 | extra | Grader check, draft don't send (L75). In Telegram: `Draft a reply to the latest <company> email saying I am available Thursday afternoon.` Then open Gmail Drafts, then Gmail Sent. | Reply sits in Drafts inside the source thread; the Telegram notice shows /jobapprove and /jobreject; Sent has nothing new. Do not approve. |
| 11:35-11:45 | 16 | Stop Zoom recording, then end meeting. | One MP4. Avoid a long closing slide. |

- Timing is a rehearsal target, not a measured recording result. Keep all four required prompts and completed replies even if the optional UI tour must shrink.
- Step 12 replaces the pipeline UI tour with two skill checks, so the video exercises all four required skills: calendar (briefing, meeting alert), email (briefing, Drafts check), web search (12b) and job tracker (12c). Weather appears in the briefing.
- Both skill prompts are under 200 characters with no reasoning or privacy words, so they route `simple_task` to local Gemma. They are sent after step 10, so the routing log there still shows only the four required requests. A warm Gemma tool turn takes 4-6 s, cold up to 14 s; search adds the Tavily call. Gemma's choice of `research_search` for 12b is not yet tested: rehearse it, and if Gemma does not call the tool, reword the prompt rather than forcing the cloud route.
- Web search queries carry no names or email text and count against the daily search cap; send 12b once per rehearsal day. If either reply is slow in rehearsal, cut the Calendar add from step 12 and add the meeting before recording instead.
- During the step 12 Calendar view, add a free-standing event titled `Grader test meeting` on the default calendar, starting 25 minutes later. The next ten-minute poll sends both meeting messages, normally before step 14. If they arrive earlier, show them where they are; do not re-add the event.
- Finish the required routing proof before the application tour. Do not put an introduction before Product ID.
- If an alert arrives early, retain its actual timestamp; adjust fixture timing in the next rehearsal. Do not disguise an older notification as a new arrival.

## UI concept: follow one email

- Use the existing laptop simulator UI as the starting point. Keep it bound to localhost and outside the deployed image and tailnet.
- Default recording view: one selected email, a short horizontal processing path, and a receipt panel. Avoid a wall of aggregate metrics.
- Proposed arrangement within the existing delivered-log/health presentation:

```text
William Ryan | Interview invitation                 Observed at <time>
Recorded run / live observations                    Source updated <time>

Gmail receipt -> Gemma triage -> redacted cloud classification
                                     -> Job record -> Linked calendar
                                                    -> Telegram reminder

Selected email                  Evidence for the selected stage
Company / role / source time    Gmail ID, processing run, actual route/model
Expected label | actual label   Event ID/time, alert receipt, delivery ID

Delivered | Processed | Backlog  Cloud / laptop model observations + age
```

- Highlight a stage only after its actual receipt exists. Distinguish completed work from pending work; an animation alone proves nothing.
- Selection should explain the chain already observed. Do not accelerate, reset, reseed or start a second simulator writer to make messages move during the recording.
- Keep the optional replay view clearly labeled as replay. A historical observed trace can explain email processing; the four routing turns and report/alert deliveries still happen live as required.
- Present the two model paths accurately: dashboard chat uses the configured cloud agent or local Gemma; the email pipeline has its own local triage and redacted classification route. Do not label every cloud call as NIM or imply every email stage uses the dashboard's cloud model.
- Show data freshness explicitly. A recent successful poll is an observation, not an instant service-health guarantee. Missing receipts display as missing.
- Keep expected labels in the simulator's comparison view only. They are evaluation truth, never model inputs. The authored preview is not proof that Gmail contains the email; opening Gmail supplies that proof.

### Available versus proposed

| Capability | Inspected state | Preparation still needed |
| --- | --- | --- |
| Timeline, upcoming queue, authored preview | Implemented in `simulator/ui/index.html`. | Choose a readable view and stable showcase message. |
| Delivered expected/actual comparison and funnel | Implemented in `simulator/src/ui.ts`; reads deliveries and exported journal entries. | Connect the correct run directory and fresh, sanitized, read-only production exports. Confirm IDs join correctly. |
| Backlog/Gemma strip | Implemented from simulator health observations. | Expose observation age clearly; verify the source before recording. |
| Per-email stage path and receipt drill-down | Implemented local read-only export viewer; see simulator/README.md. | Select a source and verify freshness against the recording scenario. API/causal-link checks: evidence/checks/run-repairs-viewer.txt; browser screenshot blocked by automatic policy. |
| Full Gmail, Calendar and Telegram views | Separate applications. | Open dedicated test account tabs and bot chat in advance. |

- Existing UI safety checks are saved in `evidence/checks/sim-ui.txt`; those fixture checks do not prove a current production-data connection or the proposed stage view.
- The inspected UI starts with playback stopped and refuses cloud playback controls without a pipeline adapter. Verify initialization and directory ownership before launching it against any active run. Use a viewer/export copy and no delivery adapter for presentation.
- Controls such as play, seek, speed and reset are not part of the recording tour. A presentation view should omit them without changing core delivery or approval rules.

### Receipt contract

| Visible claim | Required underlying evidence | Cross-check on screen |
| --- | --- | --- |
| Email reached the mailbox | Actual delivery receipt and Gmail message ID. | Open the same subject/body/date in Gmail. |
| Pipeline processed that email | `email_processed` joined by actual Gmail ID, not company-name similarity. | Show actual label/stage, record ID and processing timestamp. |
| A model completed work | Actual routing/provider outcome correlated to its task/run or request ID. | Completed response for the four dashboard turns; safe routing log shows route/model/outcome. Do not infer a per-email model call from a run-level summary. |
| Calendar event is linked | Record event linkage and actual Calendar event ID/start/end. | Open that event with the same company, role and time. Distinguish a simulator-delivered invitation from an agent-created event. |
| Agent sent the reminder | `alert_sent` plus delivery receipt where available. | Matching notification arrives in the actual Telegram bot chat. Missing identifiers stay missing. |
| A write was approved | Pending action, genuine owner approval and send/create receipt. | Optional separate demonstration only; never depict an invitation import as an approved agent write. |
| Trial coverage | Full exported bounds, polls, lifecycle events and recorded gaps. | Refer to the evidence package honestly. Elapsed time alone does not establish uninterrupted operation. |

## Preparation and rehearsal

- While the current trial runs: prepare this plan and inspect existing code/docs. Do not quit Ollama, alter runtime/configuration, inject a demo fixture, reset delivery state, run extra report deliveries or rehearse cloud restarts as part of this planning task.
- After the trial has actually ended and evidence is preserved: prepare an attended rehearsal, followed by a separate recording session. The recording needs the owner's Windows identity screen and application access.
- Refresh the documented Google sign-in age check before rehearsal and recording; the project requires both grants under four days. Owner consent is needed only if renewal is due. Check cloud, laptop model, Tailscale, actual running version and image using the deployment handoff.
- Open and test the deployed dashboard in Chrome within the previous day. Pre-authenticate all applications off-camera. Close personal tabs and notifications; keep passwords, tokens, share links and environment files off screen. Use only the dedicated test accounts.
- Pre-stage terminals with large text and only safe output: runtime startup version, `ollama list`, `tailscale serve status`, loopback availability command, routing-log script and `ollama ps`. Use `curl.exe` in Windows PowerShell and a tested PowerShell exit-code check rather than copying POSIX `||` into Windows PowerShell 5.
- Rehearse quitting/restarting the actual Ollama launcher after the trial; verify no unattended recovery helper immediately brings it back during steps 6-7. Coordinate an attended test window without disabling security policy or stopping cloud jobs. This behavior has not been rehearsed for this plan.
- Choose a new synthetic interview for the recording date. Use an invite email plus a matching dedicated-calendar invitation, or a genuinely owner-approved proposal. A free-standing calendar meeting triggers only the generic meeting messages (L75), not the interview reminder with company, stage and prep notes.
- Verify the record is `Interviewing`, the event is linked, future-dated, not canceled, and its alert deduplication key is unused. Do not use an Offer record with an unmatched interview message.
- Have the invitation ingested and linkage verified before recording. Set the meeting start roughly 35-40 minutes AFTER recording begins; its T-30 threshold then falls about 5-10 minutes into the video. Refine the exact offset against the ten-minute production poll so delivery falls in step 14, around minute nine. Creating an arbitrary event 35-40 minutes before recording is not enough.
- Do not wait for a newly inserted email to traverse the ten-minute poll during the video. Show its actual earlier trace, then the newly delivered reminder. Label source and processing times honestly.
- For reports, use a fresh local calendar day with no completed briefing or recap. Rehearsal can consume those daily markers, so plan rehearsal and final capture on different report days. Prefer recording before that day's automatic morning briefing; explicitly run the real report entrypoints at steps 13 and 15 if needed.
- Important implementation distinction: `pipeline/run.ts` accepts `briefing` or `recap` without `--scheduled`; that calls the same report/delivery implementation outside scheduled slots. Scheduled cron run-now retains `--scheduled` and may skip outside its slot. Both paths retain the daily `already_sent` guard in `pipeline/src/reports.ts`. Validate the safe operator invocation in rehearsal; do not clear markers, invent a force flag, change clocks or weaken deduplication.
- Keep lightweight gateway/host execution per DEPLOYMENT; do not launch another full OpenClaw CLI inside the 2 GiB container. Record actual delivery and native exit status; a successful invocation that skipped is not delivery.
- Warm normal access and rehearse once, measuring the four exact prompts, held-request latency, log visibility, Telegram reply and reports. The suggested time budget is accepted only after the complete sequence fits under 12 minutes. Shorten optional narration/screens if necessary; do not edit away failures to claim a different result.

## Grader-facing checks: last-minute verification (L75)

Graders sign in to the test account and check these themselves; the video should show them too.

1. The day before recording, from the repository root on the deployed commit: `node deploy/local/renew-google.ts age`, then `node deploy/local/grader-checks-live.ts`. It adds a meeting to the primary calendar, expects both meeting messages in Telegram, saves a real reply draft in Gmail Drafts, expects approval to an unlisted recipient to be refused and Sent to stay unchanged, then deletes the meeting and draft. It must print PASS ([last result](../evidence/checks/grader-checks-live.txt)). It tests the checkout's code against the live accounts, not the deployed instance.
2. Then check the deployed instance the way a grader would: in an Incognito window signed in as the test account, add a timed meeting 25 minutes out to the default calendar and confirm both messages arrive in Telegram and in the Control UI **Alerts** session within ten minutes. Delete the meeting afterwards.
3. Ask the deployed agent to draft a reply to a job email; confirm the draft appears in Gmail Drafts and nothing in Sent. Reject it with `/jobreject <id>` so the draft is removed.
4. If any step fails, do not record. Fix and repeat.

## Optional proof if time remains

- If time remains after step 15, ask one rehearsed question about the selected interview to show grounded company, time and prep notes.
- Approval control can be a visible pending draft with the explanation that sending requires the owner's `/jobapprove`. Do not promise a live send/calendar write in the core 11-minute script. Those are additional attended actions, not among the professor's five required video behaviors.
- If a separate approved-write take is requested, the owner reviews the exact payload and explicitly approves it to the authorized dedicated recipient; verify Gmail Sent or Calendar readback afterward. Existing owner-approved write evidence remains valid. The unavailable second mailbox/Telegram identity must not be replaced with fabricated identities or approvals.
- Show saved performance and security results through the evidence package if asked. Running another benchmark, injection suite, failover experiment or persistence restart inside this video would displace the required sequence.

## Readiness and deliverables

- This planning task does not mark P6-9 complete. Acceptance remains the attended rehearsal and actual inspected MP4.
- Before recording: confirm safe viewer data, linked interview timing, available report day, live application access, secret-free screens, quit/restart behavior and measured timing. These are preparation dependencies, not verified results of this plan.
- The v2 run retains documented restart gaps. Do not display a green uninterrupted-48-hour claim unless a separate qualifying window actually proves it. Demo success and continuous-operation evidence are separate graded claims.
- Zoom: record the shared desktop locally; audio is optional. Product ID first. Stop recording, end the meeting, let Zoom convert, then inspect the MP4's actual duration and all required scenes.
- Name the submitted file `Assignment3-CSCI599-<USC username>.mp4`; upload to Brightspace Assignment #3 as directed. Repository gate artifact is `evidence/demo/demo.mp4`. Keep grader links and account credentials in the private Brightspace Comments block, never in the video or repo.
- Save rehearsal timings, selected message/record/event identifiers, recording UTC bounds and routing/delivery receipt references in a sanitized demo evidence index. Do not call this plan an executed-check artifact.
