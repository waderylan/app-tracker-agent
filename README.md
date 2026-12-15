# App Tracker Agent

App Tracker Agent organizes a job search around recruiting email, application history, and upcoming commitments. It tracks progress across companies and roles, prepares daily briefings, and brings interviews, deadlines, and pending replies to the applicant's attention through Telegram and web chat.

Recruiting messages contain both status updates and work that needs a response. An acknowledgement changes the application record; an interview invitation introduces scheduling and preparation; a follow-up request creates a deadline. The assistant connects those messages to the application and records what changed.

## Application tracking

Application records include the company, role, status history, interview stage, stated deadlines, and interview times. Recruiting messages update those records as the search progresses. Application summaries bring together the status changes and upcoming commitments for an opportunity.

The assistant supports questions about a particular company's progress, upcoming interviews, and follow-ups due. Saved preferences provide context for later conversations and briefings.

## Briefings and alerts

- **Morning briefing:** the day's calendar, available time, job updates, and approaching deadlines.
- **Evening recap:** actions taken, items awaiting approval, and early commitments or deadlines for the following day.
- **Interview alerts:** meeting reminders, scheduling conflicts, and preparation notes with cited research about the relevant role or technology.
- **Application alerts:** new offers or rejections, requests requiring attention, and approaching deadlines.
- **Reply drafts:** proposed recruiting responses and follow-ups prepared for review.

These updates provide a regular review of the search alongside alerts for individual developments. They are available in Telegram and the web chat's Alerts session.

## Interview workflow

An interview invitation illustrates how the product combines tracking and preparation. The assistant identifies the application, records the interview stage and time, checks the calendar for conflicts, and prepares an alert. Relevant preparation notes can accompany the reminder, and a proposed calendar event remains available for approval.

A scheduling change updates the information associated with the application. The applicant can review the opportunity through chat, request a summary, and inspect any reply draft before deciding whether to send it.

## Approval and email privacy

Sending an email or creating a calendar event requires explicit approval from the account owner. Drafts and proposals remain pending until that decision is made. Scheduled briefings and alerts do not authorize external actions.

The assistant's email tools are limited to job-related messages. Non-job email is processed locally and can contribute a brief summary to the morning briefing, but its contents are unavailable through the chat agent's email-reading tools and are not sent to cloud models.

## Standalone tracker

The [job-tracker skill](https://clawhub.ai/waderylan/skills/job-tracker) is available separately for recruiting emails supplied by a person or another skill. It records application progress and reports funnel statistics, time in stage, upcoming interviews, deadlines, and follow-ups.

The demo uses a fictional job seeker and synthetic emails. The hosted demo is offline.

---

Built by Rylan Wade. [Developer notes](AGENTS.md).
