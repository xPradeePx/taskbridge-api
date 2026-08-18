const prisma = require('../shared/prismaClient');
const logger = require('../shared/logger');

/**
 * Data-access layer for Notification. Unlike AuditEntry, notifications
 * support one mutation: marking as read.
 */
class NotificationRepository {
  /**
   * Create notification records in bulk (one per recipient). Logs a
   * warning if Prisma's createMany silently skips rows (e.g. constraint
   * violations) so delivery gaps are observable rather than silent.
   * @param {import('./notification.model').CreateNotificationInput[]} items
   * @param {string} organisationId
   * @returns {Promise<number>} count actually created
   */
  async createMany(items, organisationId) {
    const result = await prisma.notification.createMany({
      data: items.map((item) => ({ ...item, organisationId })),
    });

    if (result.count !== items.length) {
      logger.warn(
        { requested: items.length, created: result.count, organisationId },
        'notification.createMany_count_mismatch'
      );
    }

    return result.count;
  }

  /**
   * Find unread notifications for a user, scoped to organisation.
   * @param {string} userId
   * @param {string} organisationId
   * @returns {Promise<import('./notification.model').Notification[]>}
   */
  async findUnreadForUser(userId, organisationId) {
    return prisma.notification.findMany({
      where: { recipientUserId: userId, organisationId, read: false },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Find a single notification by ID, scoped to organisation.
   * @param {string} id
   * @param {string} organisationId
   * @returns {Promise<import('./notification.model').Notification|null>}
   */
  async findByIdForOrg(id, organisationId) {
    return prisma.notification.findFirst({ where: { id, organisationId } });
  }

  /**
   * Mark a notification as read. Scoped to organisation to prevent
   * cross-tenant mutation of another organisation's notification.
   * @param {string} id
   * @param {string} organisationId
   * @returns {Promise<import('./notification.model').Notification>}
   * @throws {import('../shared/errors').NotFoundError} if no matching record in this org
   */
  async markRead(id, organisationId) {
    const result = await prisma.notification.updateMany({
      where: { id, organisationId },
      data: { read: true },
    });

    if (result.count === 0) {
      const { NotFoundError } = require('../shared/errors');
      throw new NotFoundError('Notification not found');
    }

    return prisma.notification.findFirst({ where: { id, organisationId } });
  }
}

module.exports = new NotificationRepository();