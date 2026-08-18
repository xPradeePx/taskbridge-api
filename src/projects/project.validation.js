/**
 * @fileoverview Zod schemas for validating Project service inputs before
 * they reach the service layer.
 */
const { z } = require('zod');

/** Allowed project lifecycle statuses. */
const projectStatusEnum = z.enum(['ACTIVE', 'ON_HOLD', 'CLOSED']);

/**
 * Schema for POST /projects request bodies.
 * @property {string} name - 1-200 chars.
 * @property {string} teamId - UUID of the owning team.
 * @property {string} [status] - Optional initial status; defaults applied in service layer.
 */
const createProjectSchema = z.object({
  name: z.string().min(1).max(200),
  teamId: z.string().uuid(),
  status: projectStatusEnum.optional(),
});

/**
 * Schema for PATCH /projects/:id/status request bodies.
 * @property {string} status - New project status.
 */
const updateProjectStatusSchema = z.object({
  status: projectStatusEnum,
});

module.exports = { createProjectSchema, updateProjectStatusSchema, projectStatusEnum };