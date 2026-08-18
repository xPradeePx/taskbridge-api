# Impact Analysis — Change Request

**Change requested:** *"Add a new milestone event type: `MILESTONE_REOPENED`. This should trigger audit logging and notifications. Audit entries must now also capture the actor's IP address."*

## Affected Files, Modules & Data Models

| Item | Nature of change | Detail |
|---|---|---|
| `prisma/schema.prisma` — `AuditEventType` enum | Additive | Add `MILESTONE_REOPENED` value |
| `prisma/schema.prisma` — `AuditEntry` model | Additive + **migration required** | New field `actorIp String?` |
| Prisma migration (new file under `prisma/migrations/`) | Migration required | `ALTER TABLE "AuditEntry" ADD COLUMN "actorIp" TEXT;` — nullable so it's non-breaking against existing rows |
| `src/notifications/audit.validation.js` | Additive | Add `MILESTONE_REOPENED` to `auditEventTypeEnum`; add optional `actorIp` (string, IP format) to `createAuditEntrySchema` |
| `src/notifications/audit.model.js` | Additive | Update JSDoc typedefs: new enum value, new `actorIp` field on `AuditEntry` |
| `src/notifications/audit.repository.js` | Additive | `create()` passes through `actorIp` in the data object — no logic change, just field pass-through |
| `src/notifications/audit.service.js` | Additive | `recordEvent()` signature must now accept/forward `actorIp`; notification message templating already handles arbitrary `eventType` values, no change needed there |
| `src/notifications/audit.controller.js` | Additive | Must extract client IP (`req.ip` or `x-forwarded-for` if behind a proxy/load balancer) and pass it into the service call — **this is new logic, not just a pass-through** |
| `src/projects/project.service.js` (caller of `POST /audit`) | Additive | Must support triggering `MILESTONE_REOPENED` — depends on product defining when a project transitions into "reopened" (e.g. status `CLOSED → ACTIVE`). Requires a business-rule decision, not just a code change |
| `src/notifications/notification.*` | No change | Notification model/schema is untouched — `eventType` field already accepts any string enum value generically |
| `tests/` | Additive | New test cases: reopened event flows through audit + notification; IP is captured and stored; IP is never exposed on notification responses |
| `.github/copilot-instructions.md` | Additive | Should document the new "never log full IP in application logs beyond what's stored in the DB" rule alongside existing PII redaction rule |
| `SPEC.md` | Additive | Update data model table and event type list |

**No breaking changes** to existing consumers: the new field is nullable, the new enum value is additive, and no existing method signatures lose parameters (only gain optional ones).

## Security & Compliance Risks of Capturing IP Address

- **PII/privacy classification:** IP addresses are considered personal data under GDPR and similar regimes. Storing them changes the AuditEntry table's data-protection classification and may require updating the company's privacy policy / data processing agreements with B2B customers.
- **Data retention:** Audit entries are immutable and permanent by design (per SPEC.md). Combined with an indefinite retention of IP addresses, this could conflict with data-minimization principles — a retention/anonymization policy (e.g., truncate or hash IP after N days) should be considered, but this conflicts with immutability. **Recommendation:** store the raw IP but define a separate, explicit retention policy discussion with legal/compliance before enabling in production; do not let engineering decide this unilaterally.
- **Logging exposure:** If `actorIp` is passed through structured logs (e.g., in `logger.info(...)` calls in `audit.service.js`), it must be redacted per our existing `pino` redact rules — currently `redact: ['req.headers.authorization', 'password', 'token']` does **not** cover `actorIp` and must be updated.
- **Proxy/load-balancer trust:** `req.ip` behind a reverse proxy can be spoofed via `X-Forwarded-For` unless `app.set('trust proxy', ...)` is correctly configured — if misconfigured, captured IPs could be attacker-controlled garbage, undermining the audit trail's evidentiary value.
- **Cross-tenant leakage:** IP address must never appear in any client-facing `GET /audit/:projectId` response beyond what's genuinely needed — consider whether IP should be visible to all org members or restricted to admins/compliance roles (new authorisation nuance not previously required).

## Recommended Implementation Approach & Sequencing

1. **Schema first:** add `MILESTONE_REOPENED` to enum + `actorIp` nullable column via Prisma migration. Nullable avoids breaking existing rows/tests.
2. **Validation & model layer:** update `audit.validation.js` and JSDoc typedefs.
3. **Controller-level IP capture:** implement `req.ip` extraction with `trust proxy` configured correctly in `src/index.js`; add explicit test for this since it's the riskiest new logic.
4. **Logging redaction update:** add `actorIp` to the `pino` redact list in `src/shared/logger.js` *before* wiring it through the service, to avoid a window where IPs leak into logs.
5. **Service/repository pass-through:** thread `actorIp` through `recordEvent()`.
6. **Project Service business rule:** define with product when `MILESTONE_REOPENED` fires (likely `CLOSED → ACTIVE` transition) and add the call site in `project.service.js`.
7. **Authorisation review:** decide whether `actorIp` should be stripped from `GET /audit/:projectId` responses for non-admin roles; implement if required.
8. **Tests:** add cases for reopened flow, IP capture, IP redaction in logs, and response-shape (whether IP is exposed to all org members or not).
9. **Documentation:** update `SPEC.md` and `.github/copilot-instructions.md` last, once the design is settled.

This sequencing front-loads the schema/logging safety nets before any code path can actually start capturing and forwarding IPs, minimizing the window where a bug could leak sensitive data into logs.

## How Copilot Assisted This Analysis

- **Prompt used (Copilot Chat, decomposition technique):** *"Given this AuditEntry model and repository/service/controller files, list every file that needs to change to add a new enum value and a new optional field, and separate additive vs breaking changes."* Copilot correctly enumerated the schema, validation, model, and repository files, and correctly identified the change as additive/non-breaking given the field is optional.
- **What Copilot missed:** Copilot did not flag the **business-rule ambiguity** in Project Service (when exactly does "reopened" fire?) — it assumed the event would simply be passed in by the caller. I had to add that as a call-out requiring a product decision, not just a code change.
- **What Copilot missed on security:** Copilot's first draft of the risk section only mentioned "IP is PII, consider GDPR" — it did not independently flag the **logging redaction gap** (that `actorIp` wouldn't be covered by our existing `pino` redact list) or the **trust proxy / spoofing risk**. Both required me to inspect our actual `logger.js` and deployment context manually.
- **Validation applied:** I cross-checked Copilot's file list against the real files in `src/notifications/` and `src/projects/` to confirm nothing was omitted (e.g., it initially forgot to mention `SPEC.md` needed updating too — I added that).