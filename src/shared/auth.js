const jwt = require('jsonwebtoken');
const { ForbiddenError } = require('./errors');
const logger = require('./logger');

/**
 * Express middleware that verifies the JWT and attaches the authenticated
 * user's identity and organisation to `req.auth`. Organisation ID is NEVER
 * trusted from request params/body — only from the verified token.
 *
 * The client-facing error is always a generic ForbiddenError to avoid
 * leaking detail about why a token was rejected. Internally, the specific
 * jwt.verify error name is logged (never the token itself) so operators
 * can distinguish an expired-token wave (e.g. clock skew) from a genuine
 * tampering/signature attack, without exposing that distinction to callers.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    logger.warn({ reason: 'missing_or_malformed_header' }, 'auth.rejected');
    return next(new ForbiddenError('Missing or invalid Authorization header'));
  }
  try {
    const token = header.slice('Bearer '.length);
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.auth = { userId: payload.userId, organisationId: payload.organisationId };
    next();
  } catch (err) {
    // err.name is one of 'TokenExpiredError', 'JsonWebTokenError', 'NotBeforeError'.
    // Never log the token itself or full JWT payload.
    logger.warn({ reason: err.name }, 'auth.rejected');
    next(new ForbiddenError('Invalid or expired token'));
  }
}

module.exports = { requireAuth };