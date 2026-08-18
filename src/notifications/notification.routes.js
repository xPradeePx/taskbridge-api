/**
 * @fileoverview Express routes for the Audit and Notification services.
 * Audit entries are append-only (no PATCH/DELETE routes exposed, per
 * immutability requirements). All routes require authentication.
 */
const express = require('express');
const auditController = require('./audit.controller');
const notificationController = require('./notification.controller');
const { requireAuth } = require('../shared/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/audit', auditController.create.bind(auditController));
router.get('/audit/:projectId', auditController.getHistory.bind(auditController));

router.get('/notifications/:userId', notificationController.getUnread.bind(notificationController));
router.patch('/notifications/:id/read', notificationController.markRead.bind(notificationController));

module.exports = router;