# PR: Notification & Audit Service + Project Service Remediation

## Summary
Reviewed and remediated the inherited, unreviewed Project Service (contractor-delivered,
AI-generated) to production standards, then built a new Notification & Audit Service on
top of it per `SPEC.md`. The Audit Service maintains an immutable log of milestone state
changes and dispatches notifications to team members; audit history is queryable by
project, date range, and event type.

## AI Tool Disclosure
- **Copilot features used:** Chat (Ask mode) for reviews/analysis/spec drafting, Chat (Edit
  mode, multi-file) for scaffolding layered services, inline/editor autocomplete for schema
  and boilerplate.
- **Where AI output was accepted as-is:** Prisma schema field types, repository boilerplate,
  controller try/catch patterns, JSDoc typedef structures.
- **Where AI output was overridden:** multi-tenant scoping (added manually to every query),
  `403` vs `404` authorisation semantics, immutability enforcement on `AuditRepository`
  (Copilot's first draft included a generic `findAll()` with no org filter — removed),
  notification ownership check (`GET /notifications/:userId` — added self-check manually),
  logging-redaction gaps identified during impact analysis.
- **Estimate:** ~65% AI-generated (scaffolding, boilerplate, first-draft docs), ~35%
  hand-written or hand-corrected (security scoping, business-rule judgment calls,
  architectural corrections). See `PROMPTS.md` "Post-Generation Corrections" for full detail.

## Service Integration Contract
- Project Service calls `POST /audit` (internal auth) synchronously after `create` /
  `updateStatus` / `delete`, passing before/after state already in memory — no shared DB
  table access across services.
- Notification & Audit Service resolves team membership via `projectServiceClient` (an
  internal client, not direct repository access) to determine notification recipients.
- Both services independently enforce `organisationId` scoping from the JWT; no service
  trusts the other's input for tenant identity.

## Testing Coverage
- Unit tests: `AuditService`, `ProjectService` (repository mocked), immutability contract
  tests on `AuditRepository`, controller-level ownership check tests.
- Integration tests (Supertest): all 7 endpoints across both services, including auth
  failures (`403`), validation failures (`400`), and not-found/cross-org (`404`).
- Explicit multi-tenant negative tests: cross-org audit history returns empty, cross-org
  project mutation throws `NotFoundError`.
- **Known gaps:** `projectServiceClient.getTeamMembers` is currently a stub (documented in
  `SPEC.md`/code comment) — no real HTTP integration test against a live Project Service
  team-membership endpoint yet; this is tracked as follow-up work once that endpoint exists.
  Coverage of the `MILESTONE_REOPENED` change request is analysis-only per `IMPACT_ANALYSIS.md`
  — not yet implemented, pending product's business-rule decision.

## Risk / Trade-off
**Trade-off:** Notification dispatch happens synchronously inside `recordEvent()`, in the
same call as audit persistence. This keeps the flow simple and easy to reason about, but
means a slow or failing notification path (e.g., many team members, or a future real HTTP
call to Project Service) could delay or fail the audit write itself. A message queue
(outbox pattern) would decouple these and add resilience, but was out of scope for this
sprint — flagged here as a known architectural trade-off, not an oversight.

## Self-Review Checklist
- [x] Every DB query scoped by `organisationId` from JWT, never client input
- [x] No raw SQL — Prisma only
- [x] `AuditRepository`/`AuditService` expose no update/delete methods
- [x] All public methods have JSDoc
- [x] No `console.log` — structured `pino` logging throughout
- [x] Zod validation on all controller inputs
- [x] Typed errors (`NotFoundError`, `ValidationError`, `ForbiddenError`) via central handler
- [x] Integration test per endpoint + explicit cross-org negative tests
- [x] Secrets via env vars only

## Peer Review Simulation
1. **`src/notifications/audit.controller.js`, `create()` method** — **Status: Fixed.** `teamId` is now part of `createAuditEntrySchema` (required UUID) and
   destructured from validated `parsed.data`, not read from `req.body` directly. Covered by
   `tests/audit.controller.test.js`. *(This is exactly the kind of gap AI tools typically
   miss — the schema "looked complete" for documented fields, but a field used only in
   controller logic slipped through unnoticed on first pass.)*
2. **`src/notifications/notification.repository.js`, `createMany()`** — **Status: Fixed.** Repository now compares
   `result.count` against `items.length` and logs a structured `warn` on mismatch, so silent
   drops are observable. Covered by `tests/notification.repository.test.js`.
3. **`src/shared/auth.js`, `requireAuth`** — **Status: Fixed.** The client-facing response remains a generic `ForbiddenError` (no
   detail leaked to callers), but `err.name` (`TokenExpiredError` vs `JsonWebTokenError`) is
   now logged server-side via structured logging — never the token itself. Covered by
   `tests/auth.middleware.test.js`, including a test proving both failure modes produce an
   identical client-facing message.