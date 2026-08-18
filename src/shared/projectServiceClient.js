const logger = require('./logger');

/**
 * Internal client for calling the Project Service from the Notification
 * & Audit Service. Uses a service-to-service token, never the end-user JWT,
 * per our security convention of separating internal and external auth.
 */
class ProjectServiceClient {
  /**
   * Fetch team members for a given team, used to resolve notification recipients.
   * NOTE: In this codebase both services share a process/DB for simplicity;
   * in a real deployment this would be an HTTP call to Project Service's
   * internal API using SERVICE_TOKEN.
   * @param {string} teamId
   * @param {string} organisationId
   * @returns {Promise<{userId: string}[]>}
   */
  async getTeamMembers(teamId, organisationId) {
    // Placeholder: real implementation calls GET /internal/teams/:teamId/members
    // on Project Service with a service token. Left as an integration point.
    logger.info({ teamId, organisationId }, 'project_service.get_team_members');
    return [];
  }
}

module.exports = new ProjectServiceClient();