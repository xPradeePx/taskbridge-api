jest.mock('../src/notifications/audit.service', () => ({
  recordEvent: jest.fn(),
  getHistory: jest.fn(),
}));

const auditService = require('../src/notifications/audit.service');
const auditController = require('../src/notifications/audit.controller');

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe('AuditController.create — teamId validation', () => {
  beforeEach(() => jest.clearAllMocks());

  const validBody = {
    eventType: 'MILESTONE_CREATED',
    entityType: 'Project',
    entityId: '11111111-1111-1111-1111-111111111111',
    actorUserId: '22222222-2222-2222-2222-222222222222',
    teamId: '33333333-3333-3333-3333-333333333333',
    newState: { status: 'ACTIVE' },
  };

  test('rejects request when teamId is missing from body', async () => {
    const { teamId, ...bodyWithoutTeamId } = validBody;
    const req = { body: bodyWithoutTeamId, auth: { organisationId: 'org-1' }, ip: '127.0.0.1' };
    const res = mockRes();
    const next = jest.fn();

    await auditController.create(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    expect(auditService.recordEvent).not.toHaveBeenCalled();
  });

  test('rejects request when teamId is not a valid UUID', async () => {
    const req = {
      body: { ...validBody, teamId: 'not-a-uuid' },
      auth: { organisationId: 'org-1' },
      ip: '127.0.0.1',
    };
    const res = mockRes();
    const next = jest.fn();

    await auditController.create(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    expect(auditService.recordEvent).not.toHaveBeenCalled();
  });

  test('accepts a valid request and forwards teamId to the service, stripped from audit input', async () => {
    const req = { body: validBody, auth: { organisationId: 'org-1' }, ip: '127.0.0.1' };
    const res = mockRes();
    const next = jest.fn();
    auditService.recordEvent.mockResolvedValue({ id: 'audit-1' });

    await auditController.create(req, res, next);

    expect(auditService.recordEvent).toHaveBeenCalledWith(
      expect.not.objectContaining({ teamId: expect.anything() }),
      'org-1',
      validBody.teamId
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });
});