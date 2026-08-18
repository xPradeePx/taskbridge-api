const auditRepository = require('./audit.repository');
const notificationRepository = require('./notification.repository');
const projectServiceClient = require('../shared/projectServiceClient');
const logger = require('../shared/logger');

/**
 * Business logic for recording audit entries and dispatching notifications
 * on project milestone changes. Immutability enforced here (layer 2 of 3)
 * by never exposing an update/delete path.
 */
class AuditService {
  /**
   * Record an audit entry and notify all team members of the change.
   * @param {import('./audit.model').CreateAuditEntryInput} input
   * @param {string} organisationId
   * @param {string} teamId - Team whose members should be notified.
   * @returns {Promise<import('./audit.model').AuditEntry>}
   */
  async recordEvent(input, organisationId, teamId) {
    const entry = await auditRepository.create(input, organisationId);
    logger.info(
      { auditId: entry.id, eventType: entry.eventType, organisationId },
      'audit.entry_created'
    );

    const members = await projectServiceClient.getTeamMembers(teamId, organisationId);
    if (members.length > 0) {
      const notifications = members.map((m) => ({
        recipientUserId: m.userId,
        eventType: input.eventType,
        projectId: input.entityId,
        message: `Project milestone ${input.eventType.toLowerCase()} for entity ${input.entityId}`,
      }));
      const count = await notificationRepository.createMany(notifications, organisationId);
      logger.info({ count, auditId: entry.id }, 'notifications.dispatched');
    }

    return entry;
  }

  /**
   * Query audit history for a project, scoped to organisation.
   * @param {string} projectId
   * @param {string} organisationId
   * @param {{from?: string, to?: string, eventType?: string}} filters
   * @returns {Promise<import('./audit.model').AuditEntry[]>}
   */
  async getHistory(projectId, organisationId, filters) {
    return auditRepository.findByEntityForOrg(projectId, organisationId, filters);
  }

  // No update/delete method exists on this class — immutability by omission.
}

module.exports = new AuditService();