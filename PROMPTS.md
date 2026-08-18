# PROMPTS.md — Prompt Engineering Log

This documents the prompt chain used to build `SPEC.md` and the Notification & Audit Service, in execution order.

## Prompt Chain

### 1. SPEC.md drafting
**Feature:** Copilot Chat (Ask mode)
**Technique:** Role-based + constraint prompting
**Prompt:**
> "Act as a staff engineer designing an audit log and notification schema for a multi-tenant B2B SaaS. Given this brief [pasted tech lead brief], draft a SPEC.md with data models (field types), API contracts (request/response shapes), integration points with an existing Project Service, and constraints around immutability, authorisation, and validation. Keep it to 1-2 pages."
**Rationale:** Role-based framing pushes Copilot toward architecture-level thinking rather than generic CRUD scaffolding; constraint ("1-2 pages") kept output focused and directly usable.
**Result:** Produced ~80% of the final SPEC.md structure correctly (data models, contracts). Missed the `403` vs `404` authorisation nuance and the internal-vs-external auth distinction for `POST /audit` — corrected manually (see Post-Generation Corrections).

### 2. Prisma schema generation
**Feature:** Copilot inline suggestions (editor autocomplete) in `prisma/schema.prisma`
**Technique:** Specificity (comment-driven prompting)
**Prompt (as code comment):**
> `// AuditEntry model: append-only, org-scoped, eventType enum, previousState/newState JSON, no updatedAt field`
**Rationale:** Inline suggestions work best with a precise, single-purpose comment right above the target — more effective here than a chat round-trip for schema boilerplate.
**Result:** Correct field types and enum; did not add the `@@index` lines — added those manually since Copilot didn't anticipate query patterns (org+entity, org+eventType).

### 3. Repository layer scaffolding
**Feature:** Copilot Chat (Edit mode, multi-file)
**Technique:** Decomposition + constraint prompting
**Prompt:**
> "Generate `audit.repository.js` and `notification.repository.js` following the layered architecture in `.github/copilot-instructions.md`. AuditRepository must NOT expose update or delete methods under any circumstance — enforce immutability by omission. Use the shared Prisma client from `../shared/prismaClient`."
**Rationale:** Decomposing into two files with an explicit constraint (no update/delete) forced Copilot to respect the immutability requirement rather than defaulting to full CRUD, which is its typical pattern.
**Result:** Correctly omitted update/delete on `AuditRepository`. Did initially generate a generic `findAll()` with no org filter — I added the `organisationId` scoping manually since Copilot didn't infer the multi-tenant requirement from the repository alone (it needed the instructions file plus explicit reminder).

### 4. Service layer with business logic
**Feature:** Copilot Chat (Edit mode)
**Technique:** Iterative refinement
**Prompt (iteration 1):**
> "Generate `audit.service.js` that calls the repository to record an entry and dispatches notifications to team members."
**Prompt (iteration 2, after reviewing output):**
> "The recordEvent method should also log via our shared pino logger, and must not include any method that could mutate or delete an existing audit entry — confirm none exists."
**Rationale:** First pass got the happy-path logic; second pass explicitly asked Copilot to self-check against the immutability constraint, catching a risk before it became code.
**Result:** Iteration 2 output confirmed no mutating methods present; added structured logging call. No manual correction needed for immutability, but I still manually verified by reading the final class.

### 5. Controller + route wiring
**Feature:** Copilot Chat (Edit mode)
**Technique:** Few-shot (using existing remediated `project.controller.js`/`project.routes.js` as the pattern to follow)
**Prompt:**
> "Following the same pattern as `src/projects/project.controller.js` and `project.routes.js` (try/catch delegating to `next(err)`, `requireAuth` middleware, thin controllers), generate `audit.controller.js`, `notification.controller.js`, and `notification.routes.js` for the endpoints defined in SPEC.md."
**Rationale:** Few-shot via an existing reviewed file in the same repo guarantees stylistic and architectural consistency without re-explaining every convention.
**Result:** Very close match to the existing pattern. One correction needed: the `GET /notifications/:userId` endpoint didn't originally check that the requesting user could only fetch their own notifications — added that check manually.

### 6. Impact analysis for scope change
**Feature:** Copilot Chat (Ask mode)
**Technique:** Decomposition + specificity
**Prompt:**
> "Given this AuditEntry model and repository/service/controller files, list every file that needs to change to add a new enum value (`MILESTONE_REOPENED`) and a new optional field (`actorIp`), and separate additive vs breaking changes."
**Rationale:** Decomposing the change request into "which files" before "how to implement" avoids jumping to code before understanding blast radius — matches the tech lead's explicit instruction to analyze before touching code.
**Result:** Correctly enumerated most files; missed `SPEC.md` needing an update and missed both the logging-redaction gap and the business-rule ambiguity in Project Service — all added manually (see `IMPACT_ANALYSIS.md`).

## Features & Techniques Used (Summary)
- **Copilot features used (≥2 required):** Copilot Chat (Ask mode), Copilot Chat (Edit mode, multi-file), inline/editor autocomplete suggestions.
- **Prompting techniques used (≥3 required):** role-based, constraint, specificity/comment-driven, decomposition, few-shot, iterative refinement.

## Post-Generation Corrections
| Copilot Output | What Was Wrong | Fix Applied |
|---|---|---|
| SPEC.md draft used `404` uniformly for cross-org access | Doesn't distinguish "doesn't exist" from "exists but wrong tenant" — a security/product decision, not inferable from schema | Manually changed to `403 ForbiddenError` for authenticated-but-wrong-org cases |
| SPEC.md draft omitted internal vs external auth on `POST /audit` | Copilot has no knowledge of our internal network topology/service-token pattern | Manually added service-token distinction |
| Prisma schema missing `@@index` on hot query paths | Copilot generated valid but unoptimized schema | Added `@@index([organisationId, entityId])` and `@@index([organisationId, eventType])` manually |
| Repository initial draft had a generic `findAll()` with no org filter | Violates multi-tenant isolation rule in `copilot-instructions.md` | Removed `findAll()`; replaced with org-scoped `findByEntityForOrg()` |
| Notification controller allowed fetching any `userId`'s notifications | No self/ownership check — a security gap Copilot didn't infer despite the JWT-based auth convention | Added explicit check that `req.params.userId === req.auth.userId` |
| Impact analysis first draft missed `SPEC.md`, logging redaction, and trust-proxy risk | Copilot reasoned only about code files directly referenced in the prompt, not adjacent docs/config or deployment context | Manually added all three to `IMPACT_ANALYSIS.md` |