jest.mock('../src/notifications/audit.repository', () => ({
  create: jest.fn(),
  findByEntityForOrg: jest.fn(),
}));
jest.mock('../src/notifications/notification.repository', () => ({
  createMany: jest.fn(),
}));
jest.mock('../src/shared/projectServiceClient', () => ({
  getTeamMembers: jest.fn(),
}));

const auditRepository = require('../src/notifications/audit.repository');
const notificationRepository = require('../src/notifications/notification.repository');
const projectServiceClient = require('../src/shared/projectServiceClient');
const auditService = require('../src/notifications/audit.service');

describe('AuditService.recordEvent — MILESTONE_REOPENED', () => {
  beforeEach(() => jest.clearAllMocks());

  test('records a MILESTONE_REOPENED event with actorIp captured', async () => {
    const input = {
      eventType: 'MILESTONE_REOPENED',
      entityType: 'Project',
      entityId: 'proj-1',
      actorUserId: 'user-1',
      actorIp: '203.0.113.42',
      previousState: { status: 'CLOSED' },
      newState: { status: 'ACTIVE' },
    };
    auditRepository.create.mockResolvedValue({ id: 'audit-9', ...input, organisationId: 'org-1' });
    projectServiceClient.getTeamMembers.mockResolvedValue([{ userId: 'user-a' }]);
    notificationRepository.createMany.mockResolvedValue(1);

    const result = await auditService.recordEvent(input, 'org-1', 'team-1');

    expect(auditRepository.create).toHaveBeenCalledWith(input, 'org-1');
    expect(result.eventType).toBe('MILESTONE_REOPENED');
    expect(result.actorIp).toBe('203.0.113.42');
  });

  test('dispatches a notification when a project is reopened', async () => {
    const input = {
      eventType: 'MILESTONE_REOPENED',
      entityType: 'Project',
      entityId: 'proj-1',
      actorUserId: 'user-1',
      previousState: { status: 'CLOSED' },
      newState: { status: 'ACTIVE' },
    };
    auditRepository.create.mockResolvedValue({ id: 'audit-10', ...input, organisationId: 'org-1' });
    projectServiceClient.getTeamMembers.mockResolvedValue([{ userId: 'user-a' }, { userId: 'user-b' }]);
    notificationRepository.createMany.mockResolvedValue(2);

    await auditService.recordEvent(input, 'org-1', 'team-1');

    expect(notificationRepository.createMany).toHaveBeenCalledTimes(1);
    const [notifications] = notificationRepository.createMany.mock.calls[0];
    expect(notifications.every((n) => n.eventType === 'MILESTONE_REOPENED')).toBe(true);
  });
});