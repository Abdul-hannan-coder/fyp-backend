'use strict';

class DuplicateError extends Error {
  constructor(resource, field = null, value = null) {
    const message = field
      ? `${resource} with ${field} "${value}" already exists`
      : `${resource} already exists`;

    super(message);
    this.name = 'DuplicateError';
    this.statusCode = 409;
    this.code = 'DUPLICATE_ENTRY';
    this.resource = resource;
    this.field = field;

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

module.exports = DuplicateError;
