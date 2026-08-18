/**
 * @typedef {'MILESTONE_CREATED' | 'MILESTONE_UPDATED' | 'MILESTONE_CLOSED' | 'MILESTONE_DELETED'} AuditEventType
 *
 * @typedef {Object} AuditEntry
 * @property {string} id
 * @property {AuditEventType} eventType
 * @property {string} entityType
 * @property {string} entityId
 * @property {string} actorUserId
 * @property {string} organisationId
 * @property {Object|null} previousState
 * @property {Object} newState
 * @property {Date} createdAt
 *
 * @typedef {Object} CreateAuditEntryInput
 * @property {AuditEventType} eventType
 * @property {string} entityType
 * @property {string} entityId
 * @property {string} actorUserId
 * @property {Object|null} previousState
 * @property {Object} newState
 */

module.exports = {};