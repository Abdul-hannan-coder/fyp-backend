'use strict';

class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized access', code = 'UNAUTHORIZED') {
    super(message);
    this.name = 'UnauthorizedError';
    this.statusCode = 401;
    this.code = code;

    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      success: false,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
    };
  }
}

module.exports = UnauthorizedError;
