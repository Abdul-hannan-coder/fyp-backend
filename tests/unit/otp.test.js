'use strict';
/* Unit tests for OTP generation, hashing and verification. */
const { generateOtp, hashOtp, verifyOtp, getOtpExpiry } = require('../../src/shared/utils/otp');

describe('otp.generateOtp', () => {
  test('returns a 6-digit numeric string', () => {
    for (let i = 0; i < 50; i++) {
      const otp = generateOtp();
      expect(otp).toMatch(/^\d{6}$/);
    }
  });
});

describe('otp.hashOtp', () => {
  test('produces a 64-char SHA-256 hex digest', () => {
    expect(hashOtp('123456')).toMatch(/^[0-9a-f]{64}$/);
  });
  test('is deterministic for the same input', () => {
    expect(hashOtp('123456')).toBe(hashOtp('123456'));
  });
  test('never stores the plain OTP', () => {
    expect(hashOtp('123456')).not.toBe('123456');
  });
});

describe('otp.verifyOtp', () => {
  test('accepts the correct OTP against its stored hash', () => {
    const otp = generateOtp();
    expect(verifyOtp(otp, hashOtp(otp))).toBe(true);
  });
  test('rejects a wrong OTP', () => {
    const stored = hashOtp('111111');
    expect(verifyOtp('222222', stored)).toBe(false);
  });
});

describe('otp.getOtpExpiry', () => {
  test('default expiry is ~10 minutes in the future', () => {
    const expiry = getOtpExpiry();
    const diffMin = (expiry.getTime() - Date.now()) / 60000;
    expect(diffMin).toBeGreaterThan(9);
    expect(diffMin).toBeLessThanOrEqual(10);
  });
});
