'use strict';
/* Unit tests for the auth validation helpers (pure functions, no DB). */
const {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidRole,
  formatUserResponse,
} = require('../../src/modules/auth/utils/auth.utils');

describe('auth.utils.isValidEmail', () => {
  test('accepts a well-formed address', () => {
    expect(isValidEmail('student@hostel.com')).toBe(true);
  });
  test.each(['no-at-sign', 'missing@domain', 'spaces in@mail.com', '@nolocal.com'])(
    'rejects malformed address: %s',
    (bad) => expect(isValidEmail(bad)).toBe(false)
  );
});

describe('auth.utils.isValidPassword', () => {
  test('accepts a strong password', () => {
    expect(isValidPassword('Passw0rd!')).toBe(true);
  });
  test('rejects a password shorter than 8 characters', () => {
    expect(isValidPassword('Pw0rd!')).toBe(false);
  });
  test('rejects a password with no uppercase letter', () => {
    expect(isValidPassword('passw0rd!')).toBe(false);
  });
  test('rejects a password with no number', () => {
    expect(isValidPassword('Password!')).toBe(false);
  });
  test('rejects a password with no special character', () => {
    expect(isValidPassword('Password1')).toBe(false);
  });
});

describe('auth.utils.isValidPhone', () => {
  test('accepts a normal phone number', () => {
    expect(isValidPhone('+92-300-1234567')).toBe(true);
  });
  test('rejects letters', () => {
    expect(isValidPhone('not-a-phone')).toBe(false);
  });
});

describe('auth.utils.isValidRole', () => {
  test.each(['admin', 'warden', 'staff', 'student', 'STUDENT'])(
    'accepts valid role (case-insensitive): %s',
    (role) => expect(isValidRole(role)).toBe(true)
  );
  test('rejects an unknown role', () => {
    expect(isValidRole('superuser')).toBe(false);
  });
});

describe('auth.utils.formatUserResponse', () => {
  test('never exposes the password field', () => {
    const out = formatUserResponse({
      id: 1,
      email: 'a@b.com',
      full_name: 'A B',
      password: 'super-secret-hash',
      role: { name: 'student' },
    });
    expect(out).not.toHaveProperty('password');
    expect(out.email).toBe('a@b.com');
    expect(out.role).toEqual({ name: 'student' });
  });
});
