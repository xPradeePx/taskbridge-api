const { AppError } = require('./errors');
const logger = require('./logger');

/**
 * Central Express error-handling middleware. Converts typed AppErrors into
 * appropriate HTTP responses and logs unexpected errors without leaking
 * internals to the client.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }
  logger.error({ err }, 'unhandled_error');
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;