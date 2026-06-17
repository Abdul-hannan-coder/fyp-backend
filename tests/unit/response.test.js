'use strict';
/* Unit tests for the standard API response envelope helpers. */
const { successResponse, errorResponse, validationErrorResponse } = require('../../src/shared/utils/response');

// Minimal mock of an Express `res` object that records what was sent.
function mockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

describe('response.successResponse', () => {
  test('wraps data in the { success, message, data } envelope with status 200', () => {
    const res = mockRes();
    successResponse(res, { id: 1 }, 'Created');
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ success: true, message: 'Created', data: { id: 1 } });
  });

  test('honours a custom status code', () => {
    const res = mockRes();
    successResponse(res, { id: 2 }, 'Created', 201);
    expect(res.statusCode).toBe(201);
  });
});

describe('response.errorResponse', () => {
  test('returns success:false with the given message and status', () => {
    const res = mockRes();
    errorResponse(res, 'Not allowed', 403);
    expect(res.statusCode).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Not allowed');
  });

  test('derives the status code from an Error object', () => {
    const res = mockRes();
    const err = new Error('Boom');
    err.statusCode = 422;
    errorResponse(res, err);
    expect(res.statusCode).toBe(422);
    expect(res.body.message).toBe('Boom');
  });

  test('attaches an optional machine-readable code', () => {
    const res = mockRes();
    errorResponse(res, 'Email not verified', 403, null, 'EMAIL_NOT_VERIFIED');
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
  });
});

describe('response.validationErrorResponse', () => {
  test('always returns 400 with the validation errors', () => {
    const res = mockRes();
    validationErrorResponse(res, [{ field: 'email', msg: 'required' }]);
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors).toHaveLength(1);
  });
});
