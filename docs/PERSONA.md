# Persona

William Ryan is a fictional job seeker. Every detail in this project about the user comes from this file. No real names, employers, schools, or contact details exist anywhere in the project. All companies in the simulator are fictional and use `.example` domains. Real role titles and real technology names are used.

Used by: `workspace/USER.md` (seed), the simulator planner (`SIMULATOR_SPEC.md`), draft guidance (`PRODUCT_SPEC.md` 9.4).

## Identity

| Field | Value |
| --- | --- |
| Name | William Ryan |
| Location | Los Angeles, CA (also the weather location) |
| Contact | The dedicated test Gmail address only |
| Phone, if ever needed | 555-0100 |

## Education

- M.S. Computer Science, Coastal Ridge University. Graduating December 2026. Focus: NLP and distributed systems. GPA 3.8.
- B.S. Computer Science, minor in Statistics, Lakemont State University, 2024. Robotics club member. Undergraduate teaching assistant for data structures.

## Experience

**Harborline Logistics, Software Engineer Intern (summer 2026)**

- Built a document-extraction service that parses shipping invoices with an LLM and validates fields against carrier rate tables.
- Added a retry and dead-letter queue for failed extractions, cutting the manual review backlog by about a third.

**Fernwood Health Analytics, Data Engineering Intern (summer 2025)**

- Migrated nightly batch ETL jobs to an event-driven pipeline on Kafka and Postgres.
- Built data-quality checks and an alerting dashboard for clinic appointment data.

**Lakemont State University, Research Assistant (2023-2024)**

- Fine-tuned small transformer models for sentiment classification of product reviews.
- Co-authored a workshop poster.

## Projects

- A retrieval-augmented study assistant over lecture notes with hybrid keyword and vector search.
- A multiplayer trivia game backend with WebSockets and Redis leaderboards.
- A Raspberry Pi plant-watering monitor with sensor logging and a mobile dashboard.

## Skills

- Languages: Python, Go, TypeScript, SQL.
- Frameworks and data: FastAPI, React, Kafka, Postgres, Redis.
- ML: PyTorch, Hugging Face, RAG, vector databases.
- Infrastructure: Docker, Kubernetes basics, AWS.

## Search targets

Aggregate shares for the simulator planner.

| Target role | Share |
| --- | --- |
| Applied AI or AI agent engineer | about 38% |
| General software engineer, mostly new grad 2027 or early career | about 27% |
| Forward deployed, solutions, or deployment engineer | about 20% |
| ML engineer, research, or data science | about 9% |
| Member of technical staff | about 4% |
| Other (developer relations and similar) | about 2% |

| Target location | Share |
| --- | --- |
| SF Bay Area | about 55% |
| New York | about 14% |
| Remote | about 8% |
| Southern California | about 6% |
| Seattle | about 4% |
| Other US | the remainder |

The funnel (outcomes by stage) is defined in `SIMULATOR_SPEC.md` 4.3.

## Seed preferences (Knowledge Base)

Seeded into the `USER.md` preferences section. The Learned section starts empty.

| Key | Seed value |
| --- | --- |
| `role_focus` | `applied_ai`, `forward_deployed` |
| `location` | SF Bay Area, New York, Remote |
| `start_window` | 2027 new graduate start |
| `tone` | `concise` |
| `signoff` | `Best, William` |
| `briefing_detail` | `standard` |

Draft style: concise and direct, sign-off "Best, William".

## Background calendar (non-job)

Fictional recurring events the simulator places in the test calendar so schedule-gap logic has content: gym sessions, a weekly study block, a family dinner, an occasional tee time, a campus talk. No real venues or people.

## Rules for use

- Draft guidance may cite Profile facts from this file (education, experience, projects, skills). Nothing else about the user exists.
- The persona never contains a real name, employer, school, address, or phone number. The phone number 555-0100 is a reserved fictional number.
- The test Gmail address, the second test account (the only send recipient), and the second Telegram account (grader stand-in) are infrastructure accounts, not persona details. Their identifiers live in Secret Manager and `.env`, not in this file.
