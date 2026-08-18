# SPEC — Notification & Audit Service

## Purpose
Sits between the Project Service and clients. On any project milestone state change
(create / update-status / delete), it writes an immutable audit entry and dispatches
notifications to relevant team members. Exposes queryable audit history.

## Data Models

### AuditEntry (append-only)
| Field | Type | Notes |
|---|---|---|
| id | UUID | PK |
| eventType | enum: `MILESTONE_CREATED`, `MILESTONE_UPDATED`, `MILESTONE_CLOSED`, `MILESTONE_DELETED` | |
| entityType | string | e.g. `"Project"` |
| entityId | UUID | ID of the project/milestone |
| actorUserId | UUID | who made the change |
| organisationId | UUID | tenant scope, from JWT only |
| previousState | JSON \| null | snapshot before change |
| newState | JSON | snapshot after change |
| createdAt | DateTime | immutable, set at write time |

No `updatedAt`, no update/delete methods at any layer (repository, service, or route).

### Notification
| Field | Type | Notes |
|---|---|---|
| id | UUID | PK |
| recipientUserId | UUID | |
| eventType | enum (same as above) | |
| projectId | UUID | |
| organisationId | UUID | tenant scope |
| message | string | |
| read | boolean | default false |
| createdAt | DateTime | |

## API Contracts

### `POST /audit` (internal — called by Project Service only)
Request:
```json
{
  "eventType": "MILESTONE_UPDATED",
  "entityType": "Project",
  "entityId": "uuid",
  "actorUserId": "uuid",
  "previousState": { "status": "ACTIVE" },
  "newState": { "status": "CLOSED" }
}
```
`organisationId` comes from the internal service token / auth context, never the body.
Response: `201` with created `AuditEntry`.

### `GET /audit/:projectId?from=&to=&eventType=`
Response: `200` with `AuditEntry[]`, scoped to caller's organisation. `403` if project belongs to another org.

### `GET /notifications/:userId`
Response: `200` with unread `Notification[]` for that user, scoped to caller's organisation.
`403` if `userId` doesn't belong to caller's organisation.

### `PATCH /notifications/:id/read`
Response: `200` with updated notification (`read: true`). This is the **only** mutable field on Notification — Notification is not append-only like AuditEntry.

## Integration Points
- Project Service (remediated) calls `POST /audit` synchronously after a successful `create` / `updateStatus` / `delete` operation, passing before/after state it already has in memory.
- Notification & Audit Service resolves "relevant team members" via an internal call back to Project Service (`GET /projects/team/:teamId`) to get team membership, then creates one Notification per member.
- Both services trust only the JWT-derived `organisationId`; internal service-to-service calls use a separate service token, never end-user JWTs.

## Constraints
- **Immutability:** AuditEntry has no update/delete route, service method, or repository method. Enforced at all three layers (defense in depth), not just the DB.
- **Authorisation:** every query filtered by `organisationId`; cross-org requests return `403`, not `404` (avoids leaking existence — actually per our standards we use `404`-style `NotFoundError` to avoid confirming existence to unauthorized callers; see REVIEW.md rationale) — **decision:** use `403 ForbiddenError` here since these are authenticated-but-wrong-org calls, distinct from truly nonexistent resources.
- **Validation:** all inputs validated with `zod` before reaching service layer.

## Where Copilot Helped vs Where Judgment Was Applied
- Copilot draft (via chat, role-based prompt "act as a staff engineer designing an audit log schema") correctly suggested the AuditEntry/Notification field sets and the append-only concept.
- Copilot's first draft used `404` uniformly for cross-org access; I overrode this to `403` for authenticated-but-wrong-tenant cases per our security stance, keeping `404` only for genuinely nonexistent resources — this distinction requires product/security judgment Copilot can't infer from schema alone.
- Copilot did not initially separate "internal" vs "external" auth for `POST /audit` — I added the service-token distinction manually since Copilot has no way to know our internal network topology.