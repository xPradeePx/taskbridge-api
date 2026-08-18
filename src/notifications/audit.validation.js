/**
 * @fileoverview Zod schemas for validating Audit service inputs before
 * they reach the service layer. Audit entries are append-only, so no
 * update/delete schemas are defined.
 */
const { z } = require('zod');

/** Allowed audit event types for milestone lifecycle changes. */
const auditEventTypeEnum = z.enum([
  'MILESTONE_CREATED',
  'MILESTONE_UPDATED',
  'MILESTONE_CLOSED',
  'MILESTONE_DELETED',
  'MILESTONE_REOPENED',
]);

/**
 * Schema for creating a new (immutable) audit entry.
 * @property {string} eventType - One of `auditEventTypeEnum`.
 * @property {string} entityType - Type of entity affected (e.g. 'PROJECT').
 * @property {string} entityId - UUID of the affected entity.
 * @property {string} actorUserId - UUID of the user who performed the action.
 * @property {string} teamId - UUID of the team scope for the entity.
 * @property {string} [actorIp] - Optional IP address of the actor (redacted in logs).
 * @property {Object|null} [previousState] - State before the change, if applicable.
 * @property {Object} newState - State after the change.
 */
const createAuditEntrySchema = z.object({
  eventType: auditEventTypeEnum,
  entityType: z.string().min(1),
  entityId: z.string().uuid(),
  actorUserId: z.string().uuid(),
  teamId: z.string().uuid(),
  actorIp: z.string().ip().optional(),
  previousState: z.record(z.any()).nullable().optional(),
  newState: z.record(z.any()),
});

/**
 * Schema for GET /audit query-string filters.
 * @property {string} [from] - ISO datetime lower bound.
 * @property {string} [to] - ISO datetime upper bound.
 * @property {string} [eventType] - Filter by a single event type.
 */
const auditQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  eventType: auditEventTypeEnum.optional(),
});

module.exports = { auditEventTypeEnum, createAuditEntrySchema, auditQuerySchema };