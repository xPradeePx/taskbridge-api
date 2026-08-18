const { AppError, NotFoundError, ValidationError, ForbiddenError } = require('../src/shared/errors');

describe('Typed application errors', () => {
  test('AppError sets message, name, and statusCode', () => {
    const err = new AppError('custom message', 418);
    expect(err.message).toBe('custom message');
    expect(err.name).toBe('AppError');
    expect(err.statusCode).toBe(418);
    expect(err).toBeInstanceOf(Error);
  });

  test('NotFoundError defaults to 404 with a default message', () => {
    const err = new NotFoundError();
    expect(err.statusCode).toBe(404);
    expect(err.message).toBe('Resource not found');
    expect(err.name).toBe('NotFoundError');
  });

  test('NotFoundError accepts a custom message', () => {
    const err = new NotFoundError('Project not found');
    expect(err.message).toBe('Project not found');
    expect(err.statusCode).toBe(404);
  });

  test('ValidationError defaults to 400 with a default message', () => {
    const err = new ValidationError();
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Invalid input');
    expect(err.name).toBe('ValidationError');
  });

  test('ForbiddenError defaults to 403 with a default message', () => {
    const err = new ForbiddenError();
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe('Access denied');
    expect(err.name).toBe('ForbiddenError');
  });
});
