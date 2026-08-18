jest.mock('../src/projects/project.repository', () => ({
  create: jest.fn(),
  findByIdForOrg: jest.fn(),
  updateStatus: jest.fn(),
  findByTeamForOrg: jest.fn(),
  softDelete: jest.fn(),
}));

const projectRepository = require('../src/projects/project.repository');
const projectService = require('../src/projects/project.service');
const { NotFoundError } = require('../src/shared/errors');

describe('Multi-tenant isolation — project service', () => {
  beforeEach(() => jest.clearAllMocks());

  test('updateProjectStatus throws NotFoundError when project belongs to another organisation', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue(null);

    await expect(
      projectService.updateProjectStatus('proj-1', 'CLOSED', 'org-2')
    ).rejects.toThrow(NotFoundError);

    expect(projectRepository.findByIdForOrg).toHaveBeenCalledWith('proj-1', 'org-2');
    expect(projectRepository.updateStatus).not.toHaveBeenCalled();
  });

  test('deleteProject throws NotFoundError when project belongs to another organisation', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue(null);

    await expect(projectService.deleteProject('proj-1', 'org-2')).rejects.toThrow(NotFoundError);
    expect(projectRepository.softDelete).not.toHaveBeenCalled();
  });
});