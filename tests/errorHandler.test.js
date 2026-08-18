jest.mock('../src/shared/logger', () => ({
  error: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
}));

const errorHandler = require('../src/shared/errorHandler');
const logger = require('../src/shared/logger');
const { NotFoundError } = require('../src/shared/errors');

describe('errorHandler middleware', () => {
  const mockRes = () => ({
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  });

  beforeEach(() => jest.clearAllMocks());

  test('responds with the AppError statusCode and message', () => {
    const res = mockRes();
    const err = new NotFoundError('Project not found');

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Project not found' });
    expect(logger.error).not.toHaveBeenCalled();
  });

  test('responds with 500 and logs unexpected (non-AppError) errors without leaking internals', () => {
    const res = mockRes();
    const err = new Error('unexpected database explosion');

    errorHandler(err, {}, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    expect(logger.error).toHaveBeenCalledWith({ err }, 'unhandled_error');
  });
});
