# ARCHITECTURE.md

The Project Service and the Notification & Audit Service are independent, layered services
under `src/`, each following `model → repository → service → controller/route`. They never
share repositories or models directly; the only coupling point is the `POST /audit`
internal endpoint (called by Project Service after successful mutations) and
`projectServiceClient` (used by the Audit Service to resolve team membership for
notifications) — both explicit, documented integration contracts, not shared DB access.

**Data flow:** An inbound HTTP request hits `requireAuth` middleware (JWT verified,
`{userId, organisationId}` attached to `req.auth`) → thin controller (validates input via
zod, no business logic) → service layer (enforces tenant ownership checks, orchestrates
before/after state) → repository (Prisma, every query scoped by `organisationId`) → on
Project Service mutations, the service layer also calls out to `POST /audit`, which itself
runs through the same layered pipeline in the Audit Service, persisting an immutable
`AuditEntry` and creating `Notification` rows for resolved team members.

This layering suits a multi-tenant B2B SaaS because tenant isolation is enforced
redundantly at every layer (repository query scoping, service ownership checks, controller
self/org checks) rather than relying on a single gate that could be bypassed by a future
change. Keeping audit/notification as a separate service — rather than embedding audit
logic inside Project Service — lets us enforce append-only immutability as an architectural
property (no update/delete method exists anywhere in that service) instead of a convention
that could be violated by a careless future edit inside a shared module.

**Key trade-off:** notification dispatch is synchronous with audit write (simpler,
easier to test/reason about) rather than queued/async (more resilient, but out of scope
this sprint) — see `PR_DESCRIPTION.md` for the full risk discussion.

# CHANGELOG

1. chore(standards): add copilot-instructions.md and tech stack declaration in README

   Establishes multi-tenant B2B SaaS architecture, security, and testing
   standards for all Copilot-assisted development this sprint.

2. fix(projects)!: remediate contractor-generated Project Service

   Rewrites project.service.js and project.model.js (originally raw pg
   string-concatenated queries with no tenant isolation) into a layered
   model/repository/service/controller architecture using Prisma ORM,
   zod validation, typed errors, structured logging, and organisationId
   scoping on every query. See REVIEW.md for full findings.

3. feat(notifications): add SPEC.md and scaffold Notification & Audit Service

   Adds data models, API contracts, and integration points for the new
   service, then implements audit.* and notification.* across all layers
   with immutability enforced by omission (no update/delete methods on
   AuditRepository/AuditService).

4. test(notifications,projects): add unit, immutability, and integration tests

   Covers notification dispatch on state change, audit entry creation,
   immutability enforcement, date-range and event-type filtering,
   cross-org access denial, and one integration test per endpoint.

5. docs: add impact analysis, prompt log, PR description, tool strategy, and architecture docs

   Documents the MILESTONE_REOPENED/IP-capture change request impact
   analysis, the full Copilot prompt chain with post-generation
   corrections, PR summary with AI disclosure and peer review
   simulation, tool strategy reflection, and system architecture.