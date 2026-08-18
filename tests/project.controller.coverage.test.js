jest.mock('../src/projects/project.service', () => ({
  createProject: jest.fn(),
  updateProjectStatus: jest.fn(),
  getProjectsByTeam: jest.fn(),
  deleteProject: jest.fn(),
}));

const projectService = require('../src/projects/project.service');
const projectController = require('../src/projects/project.controller');
const { ValidationError } = require('../src/shared/errors');

describe('ProjectController — validation failure branches', () => {
  const mockRes = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });

  beforeEach(() => jest.clearAllMocks());

  test('create() calls next with ValidationError on invalid body', async () => {
    const req = { body: {} }; // missing required fields
    const res = mockRes();
    const next = jest.fn();

    await projectController.create(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
    expect(projectService.createProject).not.toHaveBeenCalled();
  });

  test('updateStatus() calls next with ValidationError on invalid body', async () => {
    const req = { params: { id: 'proj-1' }, body: { status: 'NOT_A_REAL_STATUS' } };
    const res = mockRes();
    const next = jest.fn();

    await projectController.updateStatus(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
    expect(projectService.updateProjectStatus).not.toHaveBeenCalled();
  });

  test('getByTeam() forwards service errors to next', async () => {
    const req = { params: { teamId: 'team-1' }, auth: { organisationId: 'org-1' } };
    const res = mockRes();
    const next = jest.fn();
    const boom = new Error('db down');
    projectService.getProjectsByTeam.mockRejectedValue(boom);

    await projectController.getByTeam(req, res, next);

    expect(next).toHaveBeenCalledWith(boom);
  });

  test('remove() forwards service errors to next', async () => {
    const req = { params: { id: 'proj-1' }, auth: { organisationId: 'org-1' } };
    const res = mockRes();
    const next = jest.fn();
    const boom = new Error('db down');
    projectService.deleteProject.mockRejectedValue(boom);

    await projectController.remove(req, res, next);

    expect(next).toHaveBeenCalledWith(boom);
  });

  test('remove() returns 200 with the deleted project on success', async () => {
    const req = { params: { id: 'proj-1' }, auth: { organisationId: 'org-1' } };
    const res = mockRes();
    const next = jest.fn();
    projectService.deleteProject.mockResolvedValue({ after: { id: 'proj-1', deletedAt: new Date() } });

    await projectController.remove(req, res, next);

    expect(res.status).toHaveBeenCalledWith(200);
  });
});
