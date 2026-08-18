# TaskBridge API

Multi-service backend for TaskBridge's project collaboration platform.

## Tech Stack
- **Runtime:** Node.js 20.x, Express 4.x
- **Language:** JavaScript (CommonJS)
- **Database:** PostgreSQL 15
- **ORM:** Prisma (remediated services) — inherited Project Service originally used raw `pg` driver
- **Testing:** Jest + Supertest
- **Auth:** JWT (per-request org/tenant context)

## Services
- `src/projects/` — Project Service (contractor-built, reviewed & remediated — see `REVIEW.md`)
- `src/notifications/` — Notification & Audit Service (new, see `SPEC.md`)

## Docs
- [.github/copilot-instructions.md](.github/copilot-instructions.md) — Copilot standards
- `SPEC.md` — Notification & Audit Service spec
- `REVIEW.md` — Project Service code review
- `IMPACT_ANALYSIS.md` — Scope change analysis
- `PROMPTS.md` — Prompt engineering log
- `PR_DESCRIPTION.md` — PR summary & disclosures
- `TOOL_STRATEGY.md` — Copilot usage strategy
- `ARCHITECTURE.md` — System architecture