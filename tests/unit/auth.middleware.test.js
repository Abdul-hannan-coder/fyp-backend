'use strict';
/* Unit tests for the access-control middleware (authorize / checkApproval /
 * checkVerified). These are pure guards: they read req.user and either call
 * next() or send an error response — no database access. */
const { authorize, checkApproval, checkVerified } = require('../../src/modules/auth/middleware/auth.middleware');

function mockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

describe('authorize(...roles)', () => {
  test('calls next() when the user holds an allowed role', () => {
    const req = { user: { role: { name: 'admin' } } };
    const res = mockRes();
    const next = jest.fn();
    authorize('admin', 'warden')(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBeNull();
  });

  test('responds 403 when the role is not allowed', () => {
    const req = { user: { role: { name: 'student' } } };
    const res = mockRes();
    const next = jest.fn();
    authorize('admin')(req, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
  });

  test('responds 401 when there is no authenticated user', () => {
    const res = mockRes();
    const next = jest.fn();
    authorize('admin')({}, res, next);
    expect(res.statusCode).toBe(401);
  });
});

describe('checkApproval', () => {
  test('passes an approved user through', () => {
    const next = jest.fn();
    checkApproval({ user: { is_approved: true } }, mockRes(), next);
    expect(next).toHaveBeenCalled();
  });
  test('blocks an unapproved user with 403', () => {
    const res = mockRes();
    checkApproval({ user: { is_approved: false } }, res, jest.fn());
    expect(res.statusCode).toBe(403);
  });
});

describe('checkVerified', () => {
  test('passes a verified user through', () => {
    const next = jest.fn();
    checkVerified({ user: { is_verified: true } }, mockRes(), next);
    expect(next).toHaveBeenCalled();
  });
  test('blocks an unverified user with 403 + EMAIL_NOT_VERIFIED code', () => {
    const res = mockRes();
    checkVerified({ user: { is_verified: false } }, res, jest.fn());
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
  });
});
