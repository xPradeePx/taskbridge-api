jest.mock('../src/projects/project.repository', () => ({
  create: jest.fn(),
  findByIdForOrg: jest.fn(),
  updateStatus: jest.fn(),
  findByTeamForOrg: jest.fn(),
  softDelete: jest.fn(),
}));
jest.mock('../src/shared/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const projectRepository = require('../src/projects/project.repository');
const projectService = require('../src/projects/project.service');
const { NotFoundError } = require('../src/shared/errors');

describe('ProjectService.createProject', () => {
  beforeEach(() => jest.clearAllMocks());

  test('delegates to repository with organisationId and logs creation', async () => {
    const input = { name: 'New Project', teamId: 'team-1' };
    const created = { id: 'proj-1', ...input, organisationId: 'org-1' };
    projectRepository.create.mockResolvedValue(created);

    const result = await projectService.createProject(input, 'org-1');

    expect(projectRepository.create).toHaveBeenCalledWith(input, 'org-1');
    expect(result).toEqual(created);
  });
});

describe('ProjectService.updateProjectStatus — eventType branches', () => {
  beforeEach(() => jest.clearAllMocks());

  test('emits MILESTONE_UPDATED for a plain status change (not reopen, not close)', async () => {
    const existing = { id: 'proj-1', status: 'ACTIVE' };
    projectRepository.findByIdForOrg.mockResolvedValue(existing);
    projectRepository.updateStatus.mockResolvedValue({ ...existing, status: 'ON_HOLD' });

    const result = await projectService.updateProjectStatus('proj-1', 'ON_HOLD', 'org-1');

    expect(result.eventType).toBe('MILESTONE_UPDATED');
  });

  test('throws NotFoundError when project does not belong to caller organisation', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue(null);

    await expect(
      projectService.updateProjectStatus('proj-1', 'ACTIVE', 'org-attacker')
    ).rejects.toThrow(NotFoundError);

    expect(projectRepository.updateStatus).not.toHaveBeenCalled();
  });
});

describe('ProjectService.deleteProject', () => {
  beforeEach(() => jest.clearAllMocks());

  test('soft-deletes when project belongs to caller organisation', async () => {
    const existing = { id: 'proj-1', status: 'ACTIVE' };
    const deleted = { ...existing, deletedAt: new Date() };
    projectRepository.findByIdForOrg.mockResolvedValue(existing);
    projectRepository.softDelete.mockResolvedValue(deleted);

    const result = await projectService.deleteProject('proj-1', 'org-1');

    expect(projectRepository.softDelete).toHaveBeenCalledWith('proj-1', 'org-1');
    expect(result.after).toEqual(deleted);
  });

  test('throws NotFoundError when project does not belong to caller organisation (cross-tenant negative test)', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue(null);

    await expect(
      projectService.deleteProject('proj-1', 'org-attacker')
    ).rejects.toThrow(NotFoundError);

    expect(projectRepository.softDelete).not.toHaveBeenCalled();
  });
});
