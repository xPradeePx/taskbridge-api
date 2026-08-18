# Copilot Instructions — TaskBridge API

## Technology Stack
- Node.js 20 + Express 4, CommonJS modules
- PostgreSQL 15 via **Prisma ORM** — never use raw SQL/drivers directly
- Jest + Supertest for all tests
- JWT-based auth; every request carries `{ userId, organisationId }` in `req.auth`

## Architecture Conventions (Multi-Service Layout)
- Each service lives under `src/<service-name>/` with strict layering:
  `model → repository → service → controller/route`
- No service reaches into another service's repository/model directly.
  Cross-service calls happen via internal HTTP endpoints or a shared internal client.
- Shared utilities go in `src/shared/`, never duplicated per service.
- Each layer exports typed request/response contracts (JSDoc typedefs or equivalent).

## Coding Standards
- All public functions/methods must have documentation comments describing params, return, and errors.
- No business logic in route handlers — controllers only parse/validate input and delegate.
- Use structured logging (e.g. `pino`), never `console.log` in service code.
- Errors must be specific typed errors (e.g. `NotFoundError`, `ValidationError`), not generic `Error`.

## Security Rules (Multi-Tenant B2B SaaS)
- **Every** database query must filter by `organisationId` derived from the authenticated JWT — never trust a client-supplied org/tenant ID.
- No endpoint may return records without first verifying the requesting user's organisation matches the record's organisation.
- All inputs validated against explicit schemas (e.g. `zod`/`joi`) before reaching the service layer.
- Audit-relevant records (see Notification & Audit Service) must be append-only: no update/delete methods exposed at any layer.
- Never log PII or full JWTs; redact sensitive fields in structured logs.
- Secrets/config via environment variables only, never hardcoded.

## Testing Expectations
- Every service requires unit tests per layer (repository mocked in service tests) and at least one integration test per endpoint.
- Multi-tenant isolation must have explicit negative tests (cross-org access denied).
- Immutability constraints (audit log) must have explicit tests proving update/delete are impossible.
- Minimum coverage target: 80% per service.