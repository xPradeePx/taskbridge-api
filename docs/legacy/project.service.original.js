// ORIGINAL CONTRACTOR-DELIVERED CODE — UNREVIEWED, UNMODIFIED.
// Preserved here for audit trail per REVIEW.md. DO NOT use in production
// or import from application code. Superseded by src/projects/project.service.js.
// See REVIEW.md for the full list of findings (SQL injection, no tenant
// isolation, hardcoded credentials, no error handling, etc.)

const { pool } = require('./project.model.original');

async function createProject(name, teamId, status) {
  const query = `INSERT INTO projects (name, team_id, status) VALUES ('${name}', '${teamId}', '${status}') RETURNING *`;
  const result = await pool.query(query);
  return result.rows[0];
}

async function updateProjectStatus(id, status) {
  const query = `UPDATE projects SET status = '${status}' WHERE id = ${id} RETURNING *`;
  const result = await pool.query(query);
  return result.rows[0];
}

async function getProjectsByTeam(teamId) {
  const query = `SELECT * FROM projects WHERE team_id = ${teamId}`;
  const result = await pool.query(query);
  return result.rows;
}

async function deleteProject(id) {
  const query = `DELETE FROM projects WHERE id = ${id}`;
  await pool.query(query);
  return { deleted: true };
}

module.exports = {
  createProject,
  updateProjectStatus,
  getProjectsByTeam,
  deleteProject,
};