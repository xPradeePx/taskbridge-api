jest.mock('../src/shared/prismaClient', () => ({
  project: {
    create: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    updateMany: jest.fn(),
  },
}));

const prisma = require('../src/shared/prismaClient');
const projectRepository = require('../src/projects/project.repository');
const { NotFoundError } = require('../src/shared/errors');

describe('ProjectRepository.create', () => {
  beforeEach(() => jest.clearAllMocks());

  test('creates a project scoped to the given organisation', async () => {
    const input = { name: 'New Project', teamId: 'team-1' };
    const created = { id: 'proj-1', ...input, organisationId: 'org-1' };
    prisma.project.create.mockResolvedValue(created);

    const result = await projectRepository.create(input, 'org-1');

    expect(result).toEqual(created);
    expect(prisma.project.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ ...input, organisationId: 'org-1' }),
      })
    );
  });
});

describe('ProjectRepository.findByIdForOrg', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns null when project belongs to a different organisation', async () => {
    prisma.project.findFirst.mockResolvedValue(null);

    const result = await projectRepository.findByIdForOrg('proj-1', 'org-2');

    expect(result).toBeNull();
    expect(prisma.project.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ id: 'proj-1', organisationId: 'org-2' }),
      })
    );
  });

  test('returns the project when it belongs to the requesting organisation', async () => {
    const record = { id: 'proj-1', organisationId: 'org-1', status: 'ACTIVE' };
    prisma.project.findFirst.mockResolvedValue(record);

    const result = await projectRepository.findByIdForOrg('proj-1', 'org-1');

    expect(result).toEqual(record);
  });
});

describe('ProjectRepository.findByTeamForOrg', () => {
  beforeEach(() => jest.clearAllMocks());

  test('queries scoped to teamId, organisationId, and excludes soft-deleted records', async () => {
    prisma.project.findMany.mockResolvedValue([{ id: 'proj-1' }]);

    const result = await projectRepository.findByTeamForOrg('team-1', 'org-1');

    expect(result).toEqual([{ id: 'proj-1' }]);
    expect(prisma.project.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { teamId: 'team-1', organisationId: 'org-1', deletedAt: null },
      })
    );
  });
});

describe('ProjectRepository.updateStatus — tenant isolation', () => {
  beforeEach(() => jest.clearAllMocks());

  test('updates status only when project belongs to the given organisation', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 1 });
    prisma.project.findFirst.mockResolvedValue({ id: 'proj-1', status: 'CLOSED', organisationId: 'org-1' });

    const result = await projectRepository.updateStatus('proj-1', 'CLOSED', 'org-1');

    expect(prisma.project.updateMany).toHaveBeenCalledWith({
      where: { id: 'proj-1', organisationId: 'org-1' },
      data: { status: 'CLOSED' },
    });
    expect(result).toEqual({ id: 'proj-1', status: 'CLOSED', organisationId: 'org-1' });
  });

  test('throws NotFoundError when project belongs to a different organisation (cross-tenant negative test)', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      projectRepository.updateStatus('proj-1', 'CLOSED', 'org-attacker')
    ).rejects.toThrow(NotFoundError);

    expect(prisma.project.findFirst).not.toHaveBeenCalled();
  });

  test('throws NotFoundError when project does not exist at all', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      projectRepository.updateStatus('nonexistent', 'CLOSED', 'org-1')
    ).rejects.toThrow(NotFoundError);
  });
});

describe('ProjectRepository.softDelete — tenant isolation', () => {
  beforeEach(() => jest.clearAllMocks());

  test('soft-deletes only when project belongs to the given organisation and is not already deleted', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 1 });
    prisma.project.findFirst.mockResolvedValue({ id: 'proj-1', deletedAt: new Date(), organisationId: 'org-1' });

    const result = await projectRepository.softDelete('proj-1', 'org-1');

    expect(prisma.project.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'proj-1', organisationId: 'org-1', deletedAt: null },
      })
    );
    expect(result.deletedAt).toBeInstanceOf(Date);
  });

  test('throws NotFoundError when project belongs to a different organisation (cross-tenant negative test)', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      projectRepository.softDelete('proj-1', 'org-attacker')
    ).rejects.toThrow(NotFoundError);

    expect(prisma.project.findFirst).not.toHaveBeenCalled();
  });

  test('throws NotFoundError when project is already soft-deleted', async () => {
    prisma.project.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      projectRepository.softDelete('proj-1', 'org-1')
    ).rejects.toThrow(NotFoundError);
  });
});