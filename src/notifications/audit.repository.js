const prisma = require('../shared/prismaClient');

/**
 * Data-access layer for AuditEntry. Intentionally exposes NO update or
 * delete methods — audit entries are append-only by design (defense in
 * depth, layer 1 of 3: repository, service, route).
 */
class AuditRepository {
  /**
   * Persist a new audit entry. This is the only write operation permitted.
   * @param {import('./audit.model').CreateAuditEntryInput} data
   * @param {string} organisationId
   * @returns {Promise<import('./audit.model').AuditEntry>}
   */
  async create(data, organisationId) {
    return prisma.auditEntry.create({
      data: { ...data, organisationId },
    });
  }

  /**
   * Query audit history for an entity, scoped to organisation, with
   * optional date range and event type filters.
   * @param {string} entityId
   * @param {string} organisationId
   * @param {{from?: string, to?: string, eventType?: string}} filters
   * @returns {Promise<import('./audit.model').AuditEntry[]>}
   */
  async findByEntityForOrg(entityId, organisationId, filters = {}) {
    const where = { entityId, organisationId };
    if (filters.eventType) where.eventType = filters.eventType;
    if (filters.from || filters.to) {
      where.createdAt = {};
      if (filters.from) where.createdAt.gte = new Date(filters.from);
      if (filters.to) where.createdAt.lte = new Date(filters.to);
    }
    return prisma.auditEntry.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  // Intentionally no update() or delete() — immutability enforced here.
}

module.exports = new AuditRepository();