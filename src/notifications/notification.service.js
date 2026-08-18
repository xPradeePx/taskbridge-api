const notificationRepository = require('./notification.repository');
const { NotFoundError } = require('../shared/errors');
const logger = require('../shared/logger');

/**
 * Business logic for notifications. Unlike AuditService, supports the
 * single mutation of marking a notification as read.
 */
class NotificationService {
  /**
   * Get unread notifications for a user, scoped to organisation.
   * @param {string} userId
   * @param {string} organisationId
   * @returns {Promise<import('./notification.model').Notification[]>}
   */
  async getUnreadForUser(userId, organisationId) {
    return notificationRepository.findUnreadForUser(userId, organisationId);
  }

  /**
   * Mark a notification as read, scoped to organisation.
   * @param {string} id
   * @param {string} organisationId
   * @returns {Promise<import('./notification.model').Notification>}
   * @throws {NotFoundError} If notification doesn't exist or belongs to another organisation.
   */
  async markRead(id, organisationId) {
    const updated = await notificationRepository.markRead(id, organisationId);
    logger.info({ notificationId: id, organisationId }, 'notification.marked_read');
    return updated;
  }
}

module.exports = new NotificationService();