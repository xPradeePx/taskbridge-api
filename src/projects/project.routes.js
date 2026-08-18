/**
 * @fileoverview Express routes for the Project service. All routes require
 * authentication; input validation and business logic are delegated to
 * project.controller and project.service respectively.
 */
const express = require('express');
const controller = require('./project.controller');
const { requireAuth } = require('../shared/auth');

const router = express.Router();

router.use(requireAuth);
router.post('/', controller.create.bind(controller));
router.patch('/:id/status', controller.updateStatus.bind(controller));
router.get('/team/:teamId', controller.getByTeam.bind(controller));
router.delete('/:id', controller.remove.bind(controller));

module.exports = router;