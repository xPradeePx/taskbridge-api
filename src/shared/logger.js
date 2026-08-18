const pino = require('pino');

/**
 * Shared structured logger. Redacts sensitive fields to avoid leaking
 * PII, tokens, credentials, or actor IP addresses into logs.
 */
const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  redact: ['req.headers.authorization', 'password', 'token', 'actorIp'],
});

module.exports = logger;