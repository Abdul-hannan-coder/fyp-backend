"use strict";
const crypto = require('crypto');

/**
 * Generate a cryptographically secure 6-digit OTP
 * @returns {string} 6-digit OTP as string (padded with leading zeros)
 */
const generateOtp = () => {
  const otp = crypto.randomInt(0, 1_000_000);
  return String(otp).padStart(6, '0');
};

/**
 * Hash an OTP using SHA-256 before storing in DB
 * @param {string} otp - Plain OTP
 * @returns {string} Hex digest
 */
const hashOtp = (otp) => {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
};

/**
 * Verify a plain OTP against its stored hash
 * @param {string} plainOtp - OTP from user input
 * @param {string} storedHash - SHA-256 hash from database
 * @returns {boolean}
 */
const verifyOtp = (plainOtp, storedHash) => {
  const hash = hashOtp(plainOtp);
  // Constant-time comparison to prevent timing attacks
  return crypto.timingSafeEqual(
    Buffer.from(hash, 'hex'),
    Buffer.from(storedHash, 'hex')
  );
};

/**
 * Build OTP expiry timestamp (default: 10 minutes from now)
 * @param {number} minutesFromNow
 * @returns {Date}
 */
const getOtpExpiry = (minutesFromNow = 10) => {
  const expiry = new Date();
  expiry.setMinutes(expiry.getMinutes() + minutesFromNow);
  return expiry;
};

module.exports = {
  generateOtp,
  hashOtp,
  verifyOtp,
  getOtpExpiry,
};
