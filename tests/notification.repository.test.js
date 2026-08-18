jest.mock('../src/shared/prismaClient', () => ({
  notification: {
    createMany: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    updateMany: jest.fn(),
  },
}));
jest.mock('../src/shared/logger', () => ({ warn: jest.fn() }));

const prisma = require('../src/shared/prismaClient');
const logger = require('../src/shared/logger');
const repository = require('../src/notifications/notification.repository');
const { NotFoundError } = require('../src/shared/errors');

describe('NotificationRepository', () => {
  const orgId = 'org-1';

  afterEach(() => jest.clearAllMocks());

  describe('createMany', () => {
    it('creates notifications scoped to organisationId', async () => {
      const items = [{ recipientUserId: 'u1', message: 'hi', eventType: 'MILESTONE_UPDATED', projectId: 'p1' }];
      prisma.notification.createMany.mockResolvedValue({ count: 1 });

      const count = await repository.createMany(items, orgId);

      expect(prisma.notification.createMany).toHaveBeenCalledWith({
        data: [{ ...items[0], organisationId: orgId }],
      });
      expect(count).toBe(1);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('logs a warning when created count is less than requested', async () => {
      const items = [{ recipientUserId: 'u1' }, { recipientUserId: 'u2' }];
      prisma.notification.createMany.mockResolvedValue({ count: 1 });

      const count = await repository.createMany(items, orgId);

      expect(count).toBe(1);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({ requested: 2, created: 1, organisationId: orgId }),
        'notification.createMany_count_mismatch'
      );
    });
  });

  describe('findUnreadForUser', () => {
    it('queries unread notifications scoped to user and org', async () => {
      const mockResults = [{ id: 'n1', read: false }];
      prisma.notification.findMany.mockResolvedValue(mockResults);

      const result = await repository.findUnreadForUser('u1', orgId);

      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { recipientUserId: 'u1', organisationId: orgId, read: false },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toBe(mockResults);
    });
  });

  describe('findByIdForOrg', () => {
    it('scopes lookup by id and organisationId', async () => {
      const mockNotif = { id: 'n1', organisationId: orgId };
      prisma.notification.findFirst.mockResolvedValue(mockNotif);

      const result = await repository.findByIdForOrg('n1', orgId);

      expect(prisma.notification.findFirst).toHaveBeenCalledWith({
        where: { id: 'n1', organisationId: orgId },
      });
      expect(result).toBe(mockNotif);
    });

    it('returns null when not found in this org', async () => {
      prisma.notification.findFirst.mockResolvedValue(null);

      const result = await repository.findByIdForOrg('n1', orgId);

      expect(result).toBeNull();
    });
  });

  describe('markRead', () => {
    it('marks as read and returns the updated record', async () => {
      prisma.notification.updateMany.mockResolvedValue({ count: 1 });
      const updated = { id: 'n1', read: true, organisationId: orgId };
      prisma.notification.findFirst.mockResolvedValue(updated);

      const result = await repository.markRead('n1', orgId);

      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: 'n1', organisationId: orgId },
        data: { read: true },
      });
      expect(result).toBe(updated);
    });

    it('throws NotFoundError when no record matches id+organisationId (cross-tenant protection)', async () => {
      prisma.notification.updateMany.mockResolvedValue({ count: 0 });

      await expect(repository.markRead('n1', 'other-org')).rejects.toThrow(NotFoundError);
      expect(prisma.notification.findFirst).not.toHaveBeenCalled();
    });
  });
});