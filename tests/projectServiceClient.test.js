jest.mock('../src/shared/logger', () => ({ info: jest.fn() }));

const logger = require('../src/shared/logger');
const projectServiceClient = require('../src/shared/projectServiceClient');

describe('ProjectServiceClient', () => {
  afterEach(() => jest.clearAllMocks());

  describe('getTeamMembers', () => {
    it('logs the lookup and returns an empty placeholder array', async () => {
      const result = await projectServiceClient.getTeamMembers('team-1', 'org-1');

      expect(logger.info).toHaveBeenCalledWith(
        { teamId: 'team-1', organisationId: 'org-1' },
        'project_service.get_team_members'
      );
      expect(result).toEqual([]);
    });
  });
});