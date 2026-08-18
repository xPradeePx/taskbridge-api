jest.mock('../src/notifications/notification.service', () => ({
  getUnreadForUser: jest.fn(),
  markRead: jest.fn(),
}));

const notificationService = require('../src/notifications/notification.service');
const notificationController = require('../src/notifications/notification.controller');
const { ForbiddenError } = require('../src/shared/errors');

function mockRes() {
  return {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
}

describe('NotificationController.getUnread — ownership check', () => {
  beforeEach(() => jest.clearAllMocks());

  test('a user requesting another user\'s notifications is forbidden', async () => {
    const req = { params: { userId: 'user-b' }, auth: { userId: 'user-a', organisationId: 'org-1' } };
    const res = mockRes();
    const next = jest.fn();

    await notificationController.getUnread(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
    expect(notificationService.getUnreadForUser).not.toHaveBeenCalled();
  });

  test('a user requesting their own notifications succeeds', async () => {
    const req = { params: { userId: 'user-a' }, auth: { userId: 'user-a', organisationId: 'org-1' } };
    const res = mockRes();
    const next = jest.fn();
    notificationService.getUnreadForUser.mockResolvedValue([{ id: 'n-1', read: false }]);

    await notificationController.getUnread(req, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([{ id: 'n-1', read: false }]);
  });
});

describe('NotificationController.getUnread — forbidden access', () => {
  test('returns 403 when userId param does not match authenticated user', async () => {
    const req = { params: { userId: 'other-user' }, auth: { userId: 'user-1', organisationId: 'org-1' } };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();

    await notificationController.getUnread(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    expect(res.status).not.toHaveBeenCalled();
  });
});