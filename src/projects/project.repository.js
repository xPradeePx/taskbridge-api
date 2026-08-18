const prisma = require('../shared/prismaClient');

/**
 * Data-access layer for projects. Every method scopes queries by
 * `organisationId` to enforce tenant isolation at the lowest layer.
 */
class ProjectRepository {
  /**
   * Create a new project within the given organisation.
   * @param {import('./project.model').CreateProjectInput} data
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project>}
   */
  async create(data, organisationId) {
    return prisma.project.create({
      data: { ...data, organisationId },
    });
  }

  /**
   * Find a single non-deleted project by ID, scoped to organisation.
   * @param {string} id
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project|null>}
   */
  async findByIdForOrg(id, organisationId) {
    return prisma.project.findFirst({
      where: { id, organisationId, deletedAt: null },
    });
  }

  /**
   * Update a project's status, scoped to organisation to prevent
   * cross-tenant mutation of another organisation's project.
   * @param {string} id
   * @param {import('./project.model').ProjectStatus} status
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project>}
   * @throws {import('../shared/errors').NotFoundError} if no matching record in this org
   */
  async updateStatus(id, status, organisationId) {
    const result = await prisma.project.updateMany({
      where: { id, organisationId },
      data: { status },
    });
    if (result.count === 0) {
      const { NotFoundError } = require('../shared/errors');
      throw new NotFoundError('Project not found');
    }
    return prisma.project.findFirst({ where: { id, organisationId } });
  }

  /**
   * List non-deleted projects for a team, scoped to organisation.
   * @param {string} teamId
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project[]>}
   */
  async findByTeamForOrg(teamId, organisationId) {
    return prisma.project.findMany({
      where: { teamId, organisationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Soft-delete a project (sets deletedAt) so audit history retains the
   * pre-delete state instead of destroying data irrecoverably. Scoped to
   * organisation to prevent cross-tenant deletion.
   * @param {string} id
   * @param {string} organisationId
   * @returns {Promise<import('./project.model').Project>}
   * @throws {import('../shared/errors').NotFoundError} if no matching record in this org
   */
  async softDelete(id, organisationId) {
    const result = await prisma.project.updateMany({
      where: { id, organisationId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (result.count === 0) {
      const { NotFoundError } = require('../shared/errors');
      throw new NotFoundError('Project not found');
    }
    return prisma.project.findFirst({ where: { id, organisationId } });
  }
}

module.exports = new ProjectRepository();