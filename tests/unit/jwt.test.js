'use strict';
/* Unit tests for JWT issuing and verification. */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-access-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';

const {
  generateAccessToken,
  verifyAccessToken,
  generateTokens,
} = require('../../src/shared/utils/jwt');

describe('jwt.generateAccessToken / verifyAccessToken', () => {
  test('a freshly signed token verifies and carries its payload', () => {
    const token = generateAccessToken({ id: 7, email: 'a@b.com' });
    const decoded = verifyAccessToken(token);
    expect(decoded.id).toBe(7);
    expect(decoded.email).toBe('a@b.com');
  });

  test('a tampered/invalid token is rejected', () => {
    expect(() => verifyAccessToken('not.a.real.token')).toThrow('Invalid or expired token');
  });
});

describe('jwt.generateTokens', () => {
  test('issues both an access and a refresh token for a user', () => {
    const tokens = generateTokens({ id: 1, email: 'x@y.com', role_id: 4 });
    expect(typeof tokens.accessToken).toBe('string');
    expect(typeof tokens.refreshToken).toBe('string');
    expect(verifyAccessToken(tokens.accessToken).role_id).toBe(4);
  });
});
