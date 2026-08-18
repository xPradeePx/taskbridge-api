const projectService = require('./project.service');
const { createProjectSchema, updateProjectStatusSchema } = require('./project.validation');
const { ValidationError } = require('../shared/errors');

/**
 * HTTP controller for Project endpoints. Parses/validates input only;
 * all business logic delegated to project.service.
 */
class ProjectController {
  /**
   * POST /projects
   * Creates a new project scoped to the caller's organisation.
   * @param {import('express').Request} req - Expects a body matching `createProjectSchema`
   *   and `req.auth.organisationId` from the JWT.
   * @param {import('express').Response} res - Responds 201 with the created project.
   * @param {import('express').NextFunction} next - Forwards errors to the error handler.
   * @returns {Promise<void>}
   * @throws {ValidationError} If the request body fails schema validation.
   */
  async create(req, res, next) {
    try {
      const parsed = createProjectSchema.safeParse(req.body);
      if (!parsed.success) throw new ValidationError(parsed.error.message);
      const project = await projectService.createProject(parsed.data, req.auth.organisationId);
      res.status(201).json(project);
    } catch (err) {
      next(err);
    }
  }

  /**
   * PATCH /projects/:id/status
   * Updates a project's status, recording before/after state for audit purposes.
   * @param {import('express').Request} req - Expects `req.params.id`, a body matching
   *   `updateProjectStatusSchema`, and `req.auth.organisationId` from the JWT.
   * @param {import('express').Response} res - Responds 200 with the updated project.
   * @param {import('express').NextFunction} next - Forwards errors to the error handler.
   * @returns {Promise<void>}
   * @throws {ValidationError} If the request body fails schema validation.
   * @throws {NotFoundError} If the project doesn't exist or belongs to another organisation.
   */
  async updateStatus(req, res, next) {
    try {
      const parsed = updateProjectStatusSchema.safeParse(req.body);
      if (!parsed.success) throw new ValidationError(parsed.error.message);
      const result = await projectService.updateProjectStatus(
        req.params.id,
        parsed.data.status,
        req.auth.organisationId
      );
      res.status(200).json(result.after);
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /projects/team/:teamId
   * Lists all projects for a given team within the caller's organisation.
   * @param {import('express').Request} req - Expects `req.params.teamId` and
   *   `req.auth.organisationId` from the JWT.
   * @param {import('express').Response} res - Responds 200 with an array of projects.
   * @param {import('express').NextFunction} next - Forwards errors to the error handler.
   * @returns {Promise<void>}
   */
  async getByTeam(req, res, next) {
    try {
      const projects = await projectService.getProjectsByTeam(req.params.teamId, req.auth.organisationId);
      res.status(200).json(projects);
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /projects/:id
   * Soft-deletes/removes a project, recording before/after state for audit purposes.
   * @param {import('express').Request} req - Expects `req.params.id` and
   *   `req.auth.organisationId` from the JWT.
   * @param {import('express').Response} res - Responds 200 with the post-deletion project state.
   * @param {import('express').NextFunction} next - Forwards errors to the error handler.
   * @returns {Promise<void>}
   * @throws {NotFoundError} If the project doesn't exist or belongs to another organisation.
   */
  async remove(req, res, next) {
    try {
      const result = await projectService.deleteProject(req.params.id, req.auth.organisationId);
      res.status(200).json(result.after);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new ProjectController();