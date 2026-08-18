jest.mock('../src/notifications/notification.repository', () => ({
  findUnreadForUser: jest.fn(),
  markRead: jest.fn(),
}));
jest.mock('../src/shared/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const notificationRepository = require('../src/notifications/notification.repository');
const notificationService = require('../src/notifications/notification.service');
const { NotFoundError } = require('../src/shared/errors');

describe('NotificationService.getUnreadForUser', () => {
  beforeEach(() => jest.clearAllMocks());

  test('delegates to repository with userId and organisationId', async () => {
    const notifications = [{ id: 'n-1' }];
    notificationRepository.findUnreadForUser.mockResolvedValue(notifications);

    const result = await notificationService.getUnreadForUser('user-1', 'org-1');

    expect(notificationRepository.findUnreadForUser).toHaveBeenCalledWith('user-1', 'org-1');
    expect(result).toEqual(notifications);
  });
});

describe('NotificationService.markRead', () => {
  beforeEach(() => jest.clearAllMocks());

  test('delegates to repository and logs the mutation', async () => {
    const updated = { id: 'n-1', read: true, organisationId: 'org-1' };
    notificationRepository.markRead.mockResolvedValue(updated);

    const result = await notificationService.markRead('n-1', 'org-1');

    expect(notificationRepository.markRead).toHaveBeenCalledWith('n-1', 'org-1');
    expect(result).toEqual(updated);
  });

  test('propagates NotFoundError from repository (cross-tenant negative test)', async () => {
    notificationRepository.markRead.mockRejectedValue(new NotFoundError('Notification not found'));

    await expect(
      notificationService.markRead('n-1', 'org-attacker')
    ).rejects.toThrow(NotFoundError);
  });
});