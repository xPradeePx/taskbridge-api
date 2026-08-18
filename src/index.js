/**
 * @fileoverview Application entry point. Wires up Express, mounts service
 * routers, registers the shared error handler, and starts the HTTP server
 * (skipped when imported for tests via `require.main !== module`).
 */
const express = require('express');
const projectRoutes = require('./projects/project.routes');
const notificationRoutes = require('./notifications/notification.routes');
const errorHandler = require('./shared/errorHandler');
const logger = require('./shared/logger');

const app = express();

// Required for req.ip to reflect the real client IP when behind a
// reverse proxy/load balancer, rather than the proxy's own address.
// Configure per deployment (e.g. 1 for a single trusted proxy hop).
app.set('trust proxy', process.env.TRUST_PROXY_HOPS || 1);

app.use(express.json());

app.use('/projects', projectRoutes);
app.use('/', notificationRoutes); // exposes /audit and /notifications

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

/**
 * Starts the HTTP server on the configured port. Only invoked when this
 * file is run directly (not when required, e.g. from Supertest in tests).
 * @returns {void}
 */
if (require.main === module) {
  app.listen(PORT, () => logger.info({ port: PORT }, 'server.started'));
}

module.exports = app;