jest.mock('../src/projects/project.repository', () => ({
  create: jest.fn(),
  findByIdForOrg: jest.fn(),
  updateStatus: jest.fn(),
  findByTeamForOrg: jest.fn(),
  softDelete: jest.fn(),
}));

const projectRepository = require('../src/projects/project.repository');
const projectService = require('../src/projects/project.service');

describe('ProjectService.updateProjectStatus — reopen detection', () => {
  beforeEach(() => jest.clearAllMocks());

  test('classifies CLOSED -> ACTIVE transition as MILESTONE_REOPENED', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue({ id: 'proj-1', status: 'CLOSED' });
    projectRepository.updateStatus.mockResolvedValue({ id: 'proj-1', status: 'ACTIVE' });

    const result = await projectService.updateProjectStatus('proj-1', 'ACTIVE', 'org-1');

    expect(result.eventType).toBe('MILESTONE_REOPENED');
  });

  test('classifies a normal ACTIVE -> ON_HOLD transition as MILESTONE_UPDATED', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue({ id: 'proj-1', status: 'ACTIVE' });
    projectRepository.updateStatus.mockResolvedValue({ id: 'proj-1', status: 'ON_HOLD' });

    const result = await projectService.updateProjectStatus('proj-1', 'ON_HOLD', 'org-1');

    expect(result.eventType).toBe('MILESTONE_UPDATED');
  });

  test('classifies transition to CLOSED as MILESTONE_CLOSED, not REOPENED', async () => {
    projectRepository.findByIdForOrg.mockResolvedValue({ id: 'proj-1', status: 'ACTIVE' });
    projectRepository.updateStatus.mockResolvedValue({ id: 'proj-1', status: 'CLOSED' });

    const result = await projectService.updateProjectStatus('proj-1', 'CLOSED', 'org-1');

    expect(result.eventType).toBe('MILESTONE_CLOSED');
  });
});