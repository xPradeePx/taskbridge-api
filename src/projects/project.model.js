/**
 * @fileoverview Type definitions for the Project domain. No runtime code —
 * all DB access goes through Prisma via `project.repository.js`.
 */

/**
 * @typedef {'ACTIVE' | 'ON_HOLD' | 'CLOSED'} ProjectStatus
 *
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} name
 * @property {string} teamId
 * @property {ProjectStatus} status
 * @property {string} organisationId
 * @property {Date|null} deletedAt
 * @property {Date} createdAt
 * @property {Date} updatedAt
 *
 * @typedef {Object} CreateProjectInput
 * @property {string} name
 * @property {string} teamId
 * @property {ProjectStatus} [status]
 *
 * @typedef {Object} UpdateProjectStatusInput
 * @property {ProjectStatus} status
 */

module.exports = {};