const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../src/notifications/audit.service');
jest.mock('../../src/notifications/notification.service');

const auditService = require('../../src/notifications/audit.service');
const notificationService = require('../../src/notifications/notification.service');

process.env.JWT_SECRET = 'test-secret';

const app = require('../../src/index');

function tokenFor(userId, organisationId) {
  return jwt.sign({ userId, organisationId }, process.env.JWT_SECRET);
}

describe('Notification & Audit routes — integration', () => {
  beforeEach(() => jest.clearAllMocks());

  test('POST /audit requires authentication', async () => {
    const res = await request(app).post('/audit').send({});
    expect(res.status).toBe(403);
  });

  test('POST /audit creates an audit entry for an authenticated request', async () => {
    const token = tokenFor('user-1', 'org-1');
    auditService.recordEvent.mockResolvedValue({ id: 'audit-1' });

    const res = await request(app)
      .post('/audit')
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventType: 'MILESTONE_CREATED',
        entityType: 'Project',
        entityId: '11111111-1111-1111-1111-111111111111',
        actorUserId: '22222222-2222-2222-2222-222222222222',
        teamId: '33333333-3333-3333-3333-333333333333',
        newState: { status: 'ACTIVE' },
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 'audit-1' });
  });

  test('GET /audit/:projectId returns filtered history', async () => {
    const token = tokenFor('user-1', 'org-1');
    auditService.getHistory.mockResolvedValue([{ id: 'audit-2', eventType: 'MILESTONE_CLOSED' }]);

    const res = await request(app)
      .get('/audit/proj-1?eventType=MILESTONE_CLOSED')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 'audit-2', eventType: 'MILESTONE_CLOSED' }]);
    expect(auditService.getHistory).toHaveBeenCalledWith(
      'proj-1',
      'org-1',
      expect.objectContaining({ eventType: 'MILESTONE_CLOSED' })
    );
  });

  test('GET /notifications/:userId rejects a user requesting someone else\'s notifications', async () => {
    const token = tokenFor('user-a', 'org-1');

    const res = await request(app)
      .get('/notifications/user-b')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(notificationService.getUnreadForUser).not.toHaveBeenCalled();
  });

  test('GET /notifications/:userId returns unread notifications for self', async () => {
    const token = tokenFor('user-a', 'org-1');
    notificationService.getUnreadForUser.mockResolvedValue([{ id: 'n-1', read: false }]);

    const res = await request(app)
      .get('/notifications/user-a')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([{ id: 'n-1', read: false }]);
  });

  test('PATCH /notifications/:id/read marks a notification as read', async () => {
    const token = tokenFor('user-a', 'org-1');
    notificationService.markRead.mockResolvedValue({ id: 'n-1', read: true });

    const res = await request(app)
      .patch('/notifications/n-1/read')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 'n-1', read: true });
  });

  test('PATCH /notifications/:id/read returns 404 when notification belongs to another organisation', async () => {
    const { NotFoundError } = require('../../src/shared/errors');
    const token = tokenFor('user-a', 'org-2');
    notificationService.markRead.mockRejectedValue(new NotFoundError('Notification not found'));

    const res = await request(app)
      .patch('/notifications/n-1/read')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});