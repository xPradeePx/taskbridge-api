// ORIGINAL CONTRACTOR-DELIVERED CODE — UNREVIEWED, UNMODIFIED.
// Preserved here for audit trail per REVIEW.md. DO NOT use in production
// or import from application code. Superseded by src/projects/project.model.js.
//
// Generation prompt: "Generate a Project model and a Project service with
// create, update status, get by team, and delete functions. Use a database."

const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'taskbridge',
  password: 'postgres',
  port: 5432,
});

class Project {
  constructor(id, name, teamId, status) {
    this.id = id;
    this.name = name;
    this.teamId = teamId;
    this.status = status;
  }
}

module.exports = { Project, pool };