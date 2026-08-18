const auditService = require('./audit.service');
const { createAuditEntrySchema, auditQuerySchema } = require('./audit.validation');
const { ValidationError } = require('../shared/errors');

/**
 * HTTP controller for AuditEntry endpoints. Parses/validates input only;
 * all business logic delegated to audit.service.
 */
class AuditController {
  /**
   * POST /audit (internal only — called by Project Service)
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @param {import('express').NextFunction} next
   * @returns {Promise<void>}
   */
  async create(req, res, next) {
    try {
      const parsed = createAuditEntrySchema.safeParse(req.body);
      if (!parsed.success) throw new ValidationError(parsed.error.message);

      const { teamId, actorIp, ...auditInput } = parsed.data;
      // Prefer the caller-supplied actorIp if provided (internal service call
      // may forward the originating end-user IP); otherwise fall back to the
      // IP of the request itself, using req.ip (trust proxy configured in index.js).
      const resolvedIp = actorIp || req.ip;

      const entry = await auditService.recordEvent(
        { ...auditInput, actorIp: resolvedIp },
        req.auth.organisationId,
        teamId
      );
      res.status(201).json(entry);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /audit/:projectId?from=&to=&eventType=
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @param {import('express').NextFunction} next
   * @returns {Promise<void>}
   */
  async getHistory(req, res, next) {
    try {
      const parsed = auditQuerySchema.safeParse(req.query);
      if (!parsed.success) throw new ValidationError(parsed.error.message);
      const history = await auditService.getHistory(
        req.params.projectId,
        req.auth.organisationId,
        parsed.data
      );
      res.status(200).json(history);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuditController();