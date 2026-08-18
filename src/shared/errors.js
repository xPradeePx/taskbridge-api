/**
 * Base class for typed application errors carrying an HTTP status code.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message.
   * @param {number} statusCode - HTTP status code to return to the client.
   */
  constructor(message, statusCode) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
  }
}

/** Thrown when a requested resource does not exist or is not accessible to the caller. */
class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404);
  }
}

/** Thrown when input fails schema validation. */
class ValidationError extends AppError {
  constructor(message = 'Invalid input') {
    super(message, 400);
  }
}

/** Thrown when a user attempts to access a resource outside their organisation. */
class ForbiddenError extends AppError {
  constructor(message = 'Access denied') {
    super(message, 403);
  }
}

module.exports = { AppError, NotFoundError, ValidationError, ForbiddenError };