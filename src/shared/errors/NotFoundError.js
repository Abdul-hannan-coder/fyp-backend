'use strict';

class NotFoundError extends Error {
  constructor(resource, identifier = null) {
    const message = identifier
      ? `${resource} with id ${identifier} not found`
      : `${resource} not found`;

    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
    this.code = 'NOT_FOUND';
    this.resource = resource;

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

module.exports = NotFoundError;
