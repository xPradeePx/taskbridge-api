const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../../src/projects/project.service');

const projectService = require('../../src/projects/project.service');

process.env.JWT_SECRET = 'test-secret';

const app = require('../../src/index');

function tokenFor(userId, organisationId) {
  return jwt.sign({ userId, organisationId }, process.env.JWT_SECRET);
}

describe('Project routes — integration', () => {
  beforeEach(() => jest.clearAllMocks());

  test('POST /projects requires authentication', async () => {
    const res = await request(app).post('/projects').send({ name: 'X', teamId: 'team-1' });
    expect(res.status).toBe(403);
  });

  test('POST /projects creates a project scoped to the caller\'s organisation', async () => {
    const token = tokenFor('user-1', 'org-1');
    projectService.createProject.mockResolvedValue({ id: 'proj-1', name: 'X' });

    const res = await request(app)
      .post('/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'X', teamId: '11111111-1111-1111-1111-111111111111' });

    expect(res.status).toBe(201);
    expect(projectService.createProject).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'X' }),
      'org-1'
    );
  });

  test('PATCH /projects/:id/status rejects invalid status values', async () => {
    const token = tokenFor('user-1', 'org-1');

    const res = await request(app)
      .patch('/projects/proj-1/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'NOT_A_REAL_STATUS' });

    expect(res.status).toBe(400);
    expect(projectService.updateProjectStatus).not.toHaveBeenCalled();
  });

  test('GET /projects/team/:teamId returns only projects for caller\'s organisation', async () => {
    const token = tokenFor('user-1', 'org-1');
    projectService.getProjectsByTeam.mockResolvedValue([{ id: 'proj-1', organisationId: 'org-1' }]);

    const res = await request(app)
      .get('/projects/team/team-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(projectService.getProjectsByTeam).toHaveBeenCalledWith('team-1', 'org-1');
  });

  test('DELETE /projects/:id returns 404 for a project in another organisation', async () => {
    const { NotFoundError } = require('../../src/shared/errors');
    const token = tokenFor('user-1', 'org-2');
    projectService.deleteProject.mockRejectedValue(new NotFoundError('Project not found'));

    const res = await request(app)
      .delete('/projects/proj-1')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});