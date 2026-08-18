# Code Review — Project Service (Contractor-Delivered, AI-Generated)

**Reviewed files:** `src/projects/project.model.js`, `src/projects/project.service.js`
**Generation prompt used by contractor:** *"Generate a Project model and a Project service with create, update status, get by team, and delete functions. Use a database."*
**Review method:** Manual line-by-line review + Copilot Chat (`/explain`, then targeted "review this for security issues in a multi-tenant SaaS context" prompts) to cross-check my own findings. Copilot correctly flagged SQL injection and missing error handling; I had to independently identify the multi-tenancy, architecture, and connection-management issues below — Copilot did not raise these unprompted.

## Issues Found

### 1. SQL Injection (Critical)
- **Where:** All four functions in `project.service.js` build queries via string interpolation (`\`...${name}...\``).
- **Impact:** Any client-controlled field (`name`, `status`, `teamId`, `id`) can inject arbitrary SQL. In a multi-tenant SaaS, this is catastrophic — an attacker could read/modify/delete data belonging to *other organisations* entirely, not just their own records.
- **Detected via:** Manual review (pattern is obvious); confirmed with Copilot Chat security review prompt.
- **Fix:** Use parameterized queries or, per our standards, an ORM (Prisma) with no raw string concatenation.

### 2. No Multi-Tenant Isolation (Critical)
- **Where:** `getProjectsByTeam`, `updateProjectStatus`, `deleteProject`.
- **Impact:** No `organisationId` is ever checked. Any authenticated user, from any organisation, can update or delete a project belonging to another organisation simply by guessing/enumerating IDs. This is a core B2B SaaS tenant-isolation failure.
- **Detected via:** Human judgment — Copilot did not flag this because the prompt never mentioned tenancy, so it had no reason to design for it.
- **Fix:** Every query must be scoped by `organisationId` derived from the authenticated JWT, never from client input.

### 3. Hardcoded Database Credentials (High)
- **Where:** `project.model.js` — `Pool` constructed with literal `user/password/host`.
- **Impact:** Credentials committed to source control; cannot vary per environment; violates basic secret-management practice.
- **Detected via:** Manual review.
- **Fix:** Read from environment variables / secret manager; never commit defaults.

### 4. No Input Validation (High)
- **Where:** All service functions accept raw arguments with no type/shape checks.
- **Impact:** Malformed input (wrong types, missing fields, oversized strings) reaches the database layer directly, compounding the SQL injection risk and causing unhandled exceptions.
- **Detected via:** Manual + Copilot confirmed.
- **Fix:** Validate with `zod` schemas at the controller boundary.

### 5. No Layered Architecture (High)
- **Where:** Entire module — model file holds both the ORM-less "model" and the DB connection pool; service file talks directly to the pool.
- **Impact:** No repository abstraction means every future consumer (e.g., the Notification & Audit Service) would have to import raw DB internals; impossible to unit test the service logic without a live DB; violates our `model → repository → service → controller` convention.
- **Detected via:** Human judgment.
- **Fix:** Split into `project.model` (Prisma schema/types), `project.repository` (data access), `project.service` (business logic), `project.controller`/`project.routes` (HTTP layer).

### 6. No Error Handling (Medium)
- **Where:** All functions — no try/catch, no typed errors; DB errors propagate raw to whatever calls them (likely leaking stack traces/SQL to clients).
- **Impact:** Information disclosure, poor client experience, no way to distinguish "not found" from "server error."
- **Detected via:** Manual review.
- **Fix:** Wrap in typed errors (`NotFoundError`, `ValidationError`) caught centrally by Express error middleware.

### 7. Single Shared Pool With No Lifecycle Management (Medium)
- **Where:** `project.model.js` — `Pool` instantiated at module load with no export of a close/shutdown path, no `max` connection config.
- **Impact:** Under Prisma migration this disappears, but as-is it risks connection exhaustion under load with no observability.
- **Detected via:** Manual review.
- **Fix:** Replaced entirely by Prisma's managed client in remediation.

### 8. No Logging (Low)
- **Where:** Entire module — zero logging of operations, errors, or actor identity.
- **Impact:** No audit trail for debugging or (ironically, given the sprint's goal) no way to trace who changed what — exactly what the new Audit Service must now provide, and this service can't even log its own actions.
- **Fix:** Structured `pino` logging in remediated service layer.

### 9. Delete is Hard, Non-Auditable (Medium)
- **Where:** `deleteProject` performs a real `DELETE`.
- **Impact:** No trace of what was deleted, by whom, or when — conflicts with the compliance goals of the sprint (audit log requires *previous state*, which is now unrecoverable once hard-deleted).
- **Fix:** Consider soft-delete (`deletedAt` timestamp) so the Audit Service can capture a genuine "before" state; hard delete only after audit entry is durably written.

## Architectural & Security Issues Copilot Introduced That Required Human Judgment

Copilot's low-effort prompt produced code that is functionally plausible but silently unsafe in ways only a domain-aware developer would catch:

- **Multi-tenancy was never modeled at all.** Copilot has no way to infer "this is a B2B SaaS product where tenant isolation is a hard security boundary" from a one-line prompt. It optimized for "make the CRUD functions work," not "make them safe to expose to untrusted, multi-org clients." This is the single riskiest gap — every other service (including the Notification & Audit Service) will depend on this data being properly scoped, so a leak here cascades.
- **No consideration of downstream consumers.** The lack of a repository layer or typed contracts means any new service bolted on top (exactly what this sprint requires) would either have to duplicate raw SQL or import DB internals — a developer has to recognize this coupling risk before code is reused, Copilot won't warn you your architecture doesn't scale to "another service depends on this."
- **Hard delete with no audit trail** directly undermines a compliance requirement stated later in the same brief. Copilot generated "delete" literally, without recognizing the broader business context (audit/compliance) that a human reading the full brief would anticipate.

These are risky specifically because this service is a dependency for other services — a vulnerability or design flaw here isn't contained, it propagates to every consumer built on top of it.