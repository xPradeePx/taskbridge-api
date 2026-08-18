jest.mock('../src/notifications/audit.repository', () => ({
  create: jest.fn(),
  findByEntityForOrg: jest.fn(),
}));

const auditRepository = require('../src/notifications/audit.repository');
const auditService = require('../src/notifications/audit.service');

describe('Multi-tenant isolation — audit history', () => {
  beforeEach(() => jest.clearAllMocks());

  test('a user cannot retrieve audit history belonging to another organisation', async () => {
    auditRepository.findByEntityForOrg.mockImplementation((entityId, organisationId) => {
      if (organisationId !== 'org-1') return Promise.resolve([]);
      return Promise.resolve([{ id: 'audit-1', entityId, organisationId }]);
    });

    const resultForWrongOrg = await auditService.getHistory('proj-1', 'org-2', {});
    const resultForCorrectOrg = await auditService.getHistory('proj-1', 'org-1', {});

    expect(resultForWrongOrg).toEqual([]);
    expect(resultForCorrectOrg).toHaveLength(1);
    expect(auditRepository.findByEntityForOrg).toHaveBeenCalledWith('proj-1', 'org-2', {});
  });
});