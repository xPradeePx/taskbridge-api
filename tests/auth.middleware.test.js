const jwt = require('jsonwebtoken');

jest.mock('../src/shared/logger', () => ({
  warn: jest.fn(),
  info: jest.fn(),
  error: jest.fn(),
}));

const logger = require('../src/shared/logger');
const { requireAuth } = require('../src/shared/auth');

process.env.JWT_SECRET = 'test-secret';

function mockRes() {
  return { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
}

describe('requireAuth — expiry vs tampering distinction (internal logging only)', () => {
  beforeEach(() => jest.clearAllMocks());

  test('rejects an expired token with generic client error but logs TokenExpiredError internally', () => {
    const expiredToken = jwt.sign(
      { userId: 'user-1', organisationId: 'org-1' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const req = { headers: { authorization: `Bearer ${expiredToken}` } };
    const res = mockRes();
    const next = jest.fn();

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
    expect(logger.warn).toHaveBeenCalledWith({ reason: 'TokenExpiredError' }, 'auth.rejected');
  });

  test('rejects a tampered token with the same generic client error but logs JsonWebTokenError internally', () => {
    const validToken = jwt.sign({ userId: 'user-1', organisationId: 'org-1' }, process.env.JWT_SECRET);
    const tamperedToken = `${validToken}tampered`;
    const req = { headers: { authorization: `Bearer ${tamperedToken}` } };
    const res = mockRes();
    const next = jest.fn();

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
    expect(logger.warn).toHaveBeenCalledWith({ reason: 'JsonWebTokenError' }, 'auth.rejected');
  });

  test('the client-facing error message is identical for both failure modes (no detail leaked)', () => {
    const expiredToken = jwt.sign(
      { userId: 'user-1', organisationId: 'org-1' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const tamperedToken = jwt.sign({ userId: 'user-1' }, process.env.JWT_SECRET) + 'x';

    const nextExpired = jest.fn();
    requireAuth({ headers: { authorization: `Bearer ${expiredToken}` } }, mockRes(), nextExpired);

    const nextTampered = jest.fn();
    requireAuth({ headers: { authorization: `Bearer ${tamperedToken}` } }, mockRes(), nextTampered);

    expect(nextExpired.mock.calls[0][0].message).toBe(nextTampered.mock.calls[0][0].message);
  });
});