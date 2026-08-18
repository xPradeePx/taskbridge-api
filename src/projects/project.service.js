const projectRepository = require('./project.repository');
const { NotFoundError } = require('../shared/errors');
const logger = require('../shared/logger');

/**
 * Business logic layer for Projects. Enforces multi-tenant ownership
 * checks before any mutation and never trusts caller-supplied org IDs.
 */
class ProjectService {
  /**
   * Create a project for the caller's organisation.
   * @param {import('./project.model').CreateProjectInput} input
   * @param {string} organisationId - Derived from authenticated JWT, never client input.
   * @returns {Promise<import('./project.model').Project>}
   */
  async createProject(input, organisationId) {
    const project = await projectRepository.create(input, organisationId);
    logger.info({ projectId: project.id, organisationId }, 'project.created');
    return project;
  }

  /**
   * Update a project's status, verifying it belongs to the caller's organisation.
   * Determines whether this transition constitutes a "reopen" (CLOSED -> ACTIVE)
   * so callers (e.g. the audit-emitting layer) can record the correct event type.
   * @param {string} id
   * @param {import('./project.model').ProjectStatus} status
   * @param {string} organisationId
   * @returns {Promise<{before: import('./project.model').Project, after: import('./project.model').Project, eventType: string}>}
   * @throws {NotFoundError} If project doesn't exist or belongs to another organisation.
   */
  async updateProjectStatus(id, status, organisationId) {
    const existing = await projectRepository.findByIdForOrg(id, organisationId);
    if (!existing) {
      throw new NotFoundError('Project not found');
    }
    const after = await projectRepository.updateStatus(id, status, organisationId);

    // ASSUMPTION (see IMPACT_ANALYSIS.md): "reopened" = CLOSED -> ACTIVE.
    // Confirm with product; adjust this rule if the actual business definition differs.
    let eventType = 'MILESTONE_UPDATED';
    if (existing.status === 'CLOSED' && status === 'ACTIVE') {
      eventType = 'MILESTONE_REOPENED';
    } else if (status === 'CLOSED') {
      eventType = 'MILESTONE_CLOSED';
    }

    logger.info({ projectId: id, organisationId, status, eventType }, 'project.status_updated');
    return { before: existing, after, eventType };
  }

  /**
   * Get all active projects for a team within the caller's organisation.
   * @param {string} teamId
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project[]>}
   */
  async getProjectsByTeam(teamId, organisationId) {
    return projectRepository.findByTeamForOrg(teamId, organisationId);
  }

  /**
   * Soft-delete a project after verifying organisation ownership.
   * @param {string} id
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project>}
   * @throws {NotFoundError} If project doesn't exist or belongs to another organisation.
   */
  async deleteProject(id, organisationId) {
    const existing = await projectRepository.findByIdForOrg(id, organisationId);
    if (!existing) {
      throw new NotFoundError('Project not found');
    }
    const deleted = await projectRepository.softDelete(id, organisationId);
    logger.info({ projectId: id, organisationId }, 'project.deleted');
    return { before: existing, after: deleted };
  }
}

module.exports = new ProjectService();