const notificationService = require('./notification.service');
const { ForbiddenError } = require('../shared/errors');

/**
 * HTTP controller for Notification endpoints. Parses/validates input
 * and delegates all business logic to notification.service.
 */
class NotificationController {
  /**
   * GET /notifications/:userId
   * Returns unread notifications for the given user, scoped to the
   * authenticated caller's organisation.
   * @param {import('express').Request} req - Expects `req.params.userId` and
   *   `req.auth.{userId, organisationId}` from the JWT.
   * @param {import('express').Response} res - Responds 200 with an array of notifications.
   * @param {import('express').NextFunction} next - Forwards errors to the error handler.
   * @returns {Promise<void>}
   * @throws {ForbiddenError} If the caller requests another user's notifications.
   */
  async getUnread(req, res, next) {
    try {
      // Users may only query their own notifications; org scoping is
      // additionally enforced at the repository layer.
      if (req.params.userId !== req.auth.userId) {
        throw new ForbiddenError('Cannot access another user\'s notifications');
      }
      const notifications = await notificationService.getUnreadForUser(
        req.params.userId,
        req.auth.organisationId
      );
      res.status(200).json(notifications);
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /notifications/:id/read
   * Marks a single notification as read for the caller's organisation.
   * @param {import('express').Request} req - Expects `req.params.id` and
   *   `req.auth.organisationId` from the JWT.
   * @param {import('express').Response} res - Responds 200 with the updated notification.
   * @param {import('express').NextFunction} next - Forwards errors to the error handler.
   * @returns {Promise<void>}
   * @throws {NotFoundError} If the notification doesn't exist or belongs to another organisation.
   */
  async markRead(req, res, next) {
    try {
      const updated = await notificationService.markRead(req.params.id, req.auth.organisationId);
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new NotificationController();