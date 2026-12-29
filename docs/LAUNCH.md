# Before the LinkedIn post

Goal: a site that holds, tells what the post brought, and reads well for a first visit from a phone.

| Step | Where |
| --- | --- |
| Visits without cookies, sign-ups by source, funnel | `services/traffic_service.py`, `lib/api/site.ts`, Admin page |
| "Give feedback" on every page | `components/feedback/`, table `feedback`, Admin page + e-mail (10 a day at most) |
| Load | see below |
| Daily spending limit for Claude | `services/ai_budget.py`, `AI_DAILY_BUDGET_USD` (0.5 dollar by default, can be set on Render) |
| New user journey on a phone, in French | wording, results table, Google button hidden in apps' browsers, UTC dates |
| Learners who passed | `frontend/lib/public/stories.ts`: real people only, with their agreement and own words |

## Load (2026-12-29)

Bench: the API held to 0.1 CPU and 512 MB (Render free), Postgres 90 ms away, a fake Claude answering
in 8 s. 80 people sign up within 2 minutes, each reviews 10 words and 40 % ask for a correction.

| | Before | After |
| --- | --- | --- |
| Failed requests | 194 | 2 |
| People who reached the end | 47 of 80 | 80 of 80 |

What was wrong: 10 database connections, each kept while Claude was writing; a connection test
before every request; `/srs/stats` loading every word of the version to count them. What is left is
the processor of the free plan, and the distance between the API (Frankfurt) and the database
(Virginia): moving the database to Frankfurt would make every page faster.
