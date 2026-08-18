/**
 * @typedef {Object} Notification
 * @property {string} id
 * @property {string} recipientUserId
 * @property {import('./audit.model').AuditEventType} eventType
 * @property {string} projectId
 * @property {string} organisationId
 * @property {string} message
 * @property {boolean} read
 * @property {Date} createdAt
 *
 * @typedef {Object} CreateNotificationInput
 * @property {string} recipientUserId
 * @property {import('./audit.model').AuditEventType} eventType
 * @property {string} projectId
 * @property {string} message
 */

module.exports = {};