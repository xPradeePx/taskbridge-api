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

describe('AuditService.recordEvent', () => {
  beforeEach(() => jest.clearAllMocks());

  const input = {
    eventType: 'MILESTONE_UPDATED',
    entityType: 'Project',
    entityId: 'proj-1',
    actorUserId: 'user-1',
    previousState: { status: 'ACTIVE' },
    newState: { status: 'CLOSED' },
  };
  const orgId = 'org-1';
  const teamId = 'team-1';

  test('creates an audit entry via repository with correct organisation scope', async () => {
    auditRepository.create.mockResolvedValue({ id: 'audit-1', ...input, organisationId: orgId });
    projectServiceClient.getTeamMembers.mockResolvedValue([]);

    const result = await auditService.recordEvent(input, orgId, teamId);

    expect(auditRepository.create).toHaveBeenCalledWith(input, orgId);
    expect(result.id).toBe('audit-1');
  });

  test('dispatches one notification per team member on a state change', async () => {
    auditRepository.create.mockResolvedValue({ id: 'audit-2', ...input, organisationId: orgId });
    projectServiceClient.getTeamMembers.mockResolvedValue([
      { userId: 'user-a' },
      { userId: 'user-b' },
      { userId: 'user-c' },
    ]);
    notificationRepository.createMany.mockResolvedValue(3);

    await auditService.recordEvent(input, orgId, teamId);

    expect(notificationRepository.createMany).toHaveBeenCalledTimes(1);
    const [notifications, calledOrgId] = notificationRepository.createMany.mock.calls[0];
    expect(notifications).toHaveLength(3);
    expect(calledOrgId).toBe(orgId);
    expect(notifications.map((n) => n.recipientUserId)).toEqual(['user-a', 'user-b', 'user-c']);
  });

  test('does not attempt to create notifications when there are no team members', async () => {
    auditRepository.create.mockResolvedValue({ id: 'audit-3', ...input, organisationId: orgId });
    projectServiceClient.getTeamMembers.mockResolvedValue([]);

    await auditService.recordEvent(input, orgId, teamId);

    expect(notificationRepository.createMany).not.toHaveBeenCalled();
  });

  test('AuditRepository and AuditService expose no update or delete methods (immutability)', () => {
    expect(auditRepository.update).toBeUndefined();
    expect(auditRepository.delete).toBeUndefined();
    expect(auditService.update).toBeUndefined();
    expect(auditService.delete).toBeUndefined();
  });
});

describe('AuditService.getHistory', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns entries filtered by date range', async () => {
    const filters = { from: '2026-01-01T00:00:00.000Z', to: '2026-01-31T00:00:00.000Z' };
    const expected = [{ id: 'audit-4', createdAt: new Date('2026-01-15') }];
    auditRepository.findByEntityForOrg.mockResolvedValue(expected);

    const result = await auditService.getHistory('proj-1', 'org-1', filters);

    expect(auditRepository.findByEntityForOrg).toHaveBeenCalledWith('proj-1', 'org-1', filters);
    expect(result).toEqual(expected);
  });

  test('returns only entries matching the requested event type', async () => {
    const filters = { eventType: 'MILESTONE_CLOSED' };
    const expected = [{ id: 'audit-5', eventType: 'MILESTONE_CLOSED' }];
    auditRepository.findByEntityForOrg.mockResolvedValue(expected);

    const result = await auditService.getHistory('proj-1', 'org-1', filters);

    expect(auditRepository.findByEntityForOrg).toHaveBeenCalledWith('proj-1', 'org-1', filters);
    expect(result.every((e) => e.eventType === 'MILESTONE_CLOSED')).toBe(true);
  });
});
