'use strict';

// Import local auth models
const { User, Role, RefreshToken } = require('../models');
const { generateTokens, verifyRefreshToken } = require('../../../shared/utils/jwt');
const { generateOtp, hashOtp, verifyOtp, getOtpExpiry } = require('../../../shared/utils/otp');
const {
  sendVerifyEmail,
  sendForgotPasswordEmail,
  sendWelcomeEmail,
  sendPasswordChangedEmail,
} = require('../../../shared/utils/email');
const AUTH_CONSTANTS = require('../constants/auth.constants');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const DuplicateError = require('../../../shared/errors/DuplicateError');
const UnauthorizedError = require('../../../shared/errors/UnauthorizedError');
const ValidationError = require('../../../shared/errors/ValidationError');
const logger = require('../../../shared/utils/logger');
const { Op } = require('sequelize');

const findUserByEmail = async (email) => {
  return User.findOne({ where: { email } });
};

const issueTokens = async (user) => {
  const { accessToken, refreshToken } = generateTokens(user);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + AUTH_CONSTANTS.REFRESH_TOKEN_EXPIRY_DAYS);

  await RefreshToken.create({
    user_id: user.id,
    token: refreshToken,
    expires_at: expiresAt,
  });

  return { accessToken, refreshToken };
};

const getUserWithRole = async (userId) => {
  return User.findByPk(userId, {
    include: [{
      model: Role,
      as: 'role',
      attributes: ['id', 'name', 'description', 'permissions'],
    }],
  });
};

const register = async (email, password, fullName, phone, roleName = 'student') => {
  logger.debug('AUTH_SERVICE', 'Starting registration check', { email });
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    logger.info('AUTH_SERVICE', 'User already exists', { email, verified: existingUser.is_verified });
    if (!existingUser.is_verified) {
      const otp = generateOtp();
      const expiresAt = getOtpExpiry(AUTH_CONSTANTS.OTP_EXPIRY_MINUTES);

      await existingUser.update({
        email_otp_hash: hashOtp(otp),
        email_otp_expires: expiresAt,
        email_otp_attempts: 0,
      });

      logger.debug('AUTH_SERVICE', 'Resending verification OTP', { email });
      sendVerifyEmail(email, existingUser.full_name, otp).catch((err) =>
        logger.error('AUTH_SERVICE', 'Failed to send verification email', err)
      );

      return {
        isNewRegistration: false,
        message: 'Account already registered but not verified. A new OTP has been sent to your email.',
      };
    }
    throw new DuplicateError('Email', 'email', email);
  }

  const role = await Role.findOne({ where: { name: roleName } });
  if (!role) throw new ValidationError('Invalid role specified', 'role_name');

  const otp = generateOtp();
  const otpExpiry = getOtpExpiry(AUTH_CONSTANTS.OTP_EXPIRY_MINUTES);

  logger.debug('AUTH_SERVICE', 'Creating new user account', { email, role: roleName });
  const newUser = await User.create({
    email,
    password,
    full_name: fullName,
    phone,
    role_id: role.id,
    email_otp_hash: hashOtp(otp),
    email_otp_expires: otpExpiry,
    email_otp_attempts: 0,
  });
  logger.info('AUTH_SERVICE', 'User account created', { userId: newUser.id, email, role: roleName });

  logger.debug('AUTH_SERVICE', 'Sending verification email', { email });
  sendVerifyEmail(email, fullName, otp).catch((err) =>
    logger.error('AUTH_SERVICE', 'Failed to send verification email', err)
  );

  return {
    isNewRegistration: true,
    email,
    message: 'Registration successful! Please check your email for the OTP to verify your account.',
  };
};

const verifyEmail = async (email, otp) => {
  logger.debug('AUTH_SERVICE', 'Starting email verification', { email });
  const user = await findUserByEmail(email);
  if (!user) {
    logger.warn('AUTH_SERVICE', 'Email verification attempted for non-existent email', { email });
    throw new NotFoundError('Account found with this email');
  }

  if (user.is_verified) {
    logger.info('AUTH_SERVICE', 'Email verification attempted for already verified email', { userId: user.id, email });
    throw new ValidationError('Email is already verified. Please login.');
  }

  if (!user.email_otp_hash || !user.email_otp_expires) {
    logger.warn('AUTH_SERVICE', 'Email verification attempted without valid OTP', { userId: user.id, email });
    throw new ValidationError('No OTP found. Please request a new one.');
  }

  if (user.email_otp_attempts >= AUTH_CONSTANTS.MAX_OTP_ATTEMPTS) {
    logger.warn('AUTH_SERVICE', 'Email verification - max attempts exceeded', { userId: user.id, email });
    throw new UnauthorizedError(
      'Too many failed attempts. Please request a new OTP.',
      'MAX_ATTEMPTS_EXCEEDED'
    );
  }

  if (new Date() > new Date(user.email_otp_expires)) {
    throw new ValidationError('OTP has expired. Please request a new one.');
  }

  let isValid = false;
  try {
    isValid = verifyOtp(otp, user.email_otp_hash);
  } catch (e) {
    isValid = false;
  }

  if (!isValid) {
    await user.increment('email_otp_attempts');
    const remaining = AUTH_CONSTANTS.MAX_OTP_ATTEMPTS - user.email_otp_attempts - 1;
    const msg = `Invalid OTP. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'No attempts remaining. Request a new OTP.'}`;
    throw new UnauthorizedError(msg, 'INVALID_OTP');
  }

  await user.update({
    is_verified: true,
    email_otp_hash: null,
    email_otp_expires: null,
    email_otp_attempts: 0,
    last_login: new Date(),
  });

  logger.info('AUTH_SERVICE', 'Email verified successfully', { userId: user.id, email });
  const { accessToken, refreshToken } = await issueTokens(user);
  logger.debug('AUTH_SERVICE', 'Tokens issued', { userId: user.id });

  logger.debug('AUTH_SERVICE', 'Sending welcome email', { email });
  sendWelcomeEmail(email, user.full_name).catch((err) =>
    logger.error('AUTH_SERVICE', 'Failed to send welcome email', err)
  );

  const userWithRole = await getUserWithRole(user.id);

  return { user: userWithRole, accessToken, refreshToken };
};

const resendOtp = async (email) => {
  const user = await findUserByEmail(email);
  if (!user) throw new NotFoundError('Account found with this email');

  if (user.is_verified) throw new ValidationError('Email is already verified. Please login.');

  if (user.email_otp_expires) {
    const generated = new Date(user.email_otp_expires);
    generated.setMinutes(generated.getMinutes() - AUTH_CONSTANTS.OTP_EXPIRY_MINUTES);
    const secondsSinceGenerated = (Date.now() - generated.getTime()) / 1000;
    if (secondsSinceGenerated < AUTH_CONSTANTS.OTP_RESEND_WAIT_SECONDS) {
      throw new UnauthorizedError(
        `Please wait ${Math.ceil(AUTH_CONSTANTS.OTP_RESEND_WAIT_SECONDS - secondsSinceGenerated)} seconds before requesting a new OTP.`,
        'RATE_LIMITED'
      );
    }
  }

  const otp = generateOtp();
  await user.update({
    email_otp_hash: hashOtp(otp),
    email_otp_expires: getOtpExpiry(AUTH_CONSTANTS.OTP_EXPIRY_MINUTES),
    email_otp_attempts: 0,
  });

  sendVerifyEmail(email, user.full_name, otp).catch((err) => {
    logger.error('AUTH_SERVICE', 'Failed to resend OTP email', err);
  });

  return { message: 'A new OTP has been sent to your email.' };
};

const login = async (email, password) => {
  const user = await User.findOne({
    where: { email },
    include: [{
      model: Role,
      as: 'role',
      attributes: ['id', 'name', 'description', 'permissions'],
    }],
  });

  if (!user) throw new UnauthorizedError('Invalid email or password');

  if (!user.is_active) throw new UnauthorizedError('Account has been deactivated. Contact admin.', 'ACCOUNT_INACTIVE');

  if (!user.is_verified) throw new UnauthorizedError('Please verify your email first.', 'EMAIL_NOT_VERIFIED');

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) throw new UnauthorizedError('Invalid email or password');

  const { accessToken, refreshToken } = await issueTokens(user);
  await user.update({ last_login: new Date() });

  return { user, accessToken, refreshToken };
};

const refreshAccessToken = async (token) => {
  const decoded = verifyRefreshToken(token);

  const storedToken = await RefreshToken.findOne({
    where: { token, user_id: decoded.id },
  });

  if (!storedToken) throw new UnauthorizedError('Invalid refresh token');
  if (storedToken.is_revoked) throw new UnauthorizedError('Refresh token has been revoked');
  if (new Date() > storedToken.expires_at) throw new UnauthorizedError('Refresh token expired');

  const user = await User.findByPk(decoded.id);
  if (!user || !user.is_active) throw new NotFoundError('User not found or inactive');

  await storedToken.update({ is_revoked: true });

  const { accessToken, refreshToken: newRefreshToken } = await issueTokens(user);

  return { accessToken, refreshToken: newRefreshToken };
};

const logout = async (refreshToken, userId) => {
  if (refreshToken) {
    await RefreshToken.update(
      { is_revoked: true },
      { where: { token: refreshToken, user_id: userId } }
    );
  }
  return { message: 'Logout successful' };
};

const forgotPassword = async (email) => {
  const user = await findUserByEmail(email);
  if (!user || !user.is_active) {
    return { message: 'If an account exists with that email, a password reset OTP has been sent.' };
  }

  if (user.password_reset_otp_expires) {
    const generated = new Date(user.password_reset_otp_expires);
    generated.setMinutes(generated.getMinutes() - AUTH_CONSTANTS.OTP_EXPIRY_MINUTES);
    const elapsed = (Date.now() - generated.getTime()) / 1000;
    if (elapsed < AUTH_CONSTANTS.OTP_RESEND_WAIT_SECONDS) {
      throw new UnauthorizedError(
        `Please wait ${Math.ceil(AUTH_CONSTANTS.OTP_RESEND_WAIT_SECONDS - elapsed)} seconds before requesting again.`,
        'RATE_LIMITED'
      );
    }
  }

  const otp = generateOtp();
  await user.update({
    password_reset_otp_hash: hashOtp(otp),
    password_reset_otp_expires: getOtpExpiry(AUTH_CONSTANTS.OTP_EXPIRY_MINUTES),
    password_reset_otp_attempts: 0,
  });

  sendForgotPasswordEmail(email, user.full_name, otp).catch((err) => {
    logger.error('AUTH_SERVICE', 'Failed to send password reset email', err);
  });

  return { message: 'If an account exists with that email, a password reset OTP has been sent.' };
};

const resetPassword = async (email, otp, newPassword) => {
  const user = await findUserByEmail(email);
  if (!user) throw new ValidationError('Invalid request');

  if (!user.password_reset_otp_hash || !user.password_reset_otp_expires) {
    throw new ValidationError('No reset OTP found. Please request a new one.');
  }

  if (user.password_reset_otp_attempts >= AUTH_CONSTANTS.MAX_OTP_ATTEMPTS) {
    throw new UnauthorizedError(
      'Too many failed attempts. Please request a new OTP.',
      'MAX_ATTEMPTS_EXCEEDED'
    );
  }

  if (new Date() > new Date(user.password_reset_otp_expires)) {
    throw new ValidationError('OTP has expired. Please request a new one.');
  }

  let isValid = false;
  try {
    isValid = verifyOtp(otp, user.password_reset_otp_hash);
  } catch (e) {
    isValid = false;
  }

  if (!isValid) {
    await user.increment('password_reset_otp_attempts');
    const remaining = AUTH_CONSTANTS.MAX_OTP_ATTEMPTS - user.password_reset_otp_attempts - 1;
    const msg = `Invalid OTP. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'No attempts remaining. Request a new OTP.'}`;
    throw new UnauthorizedError(msg, 'INVALID_OTP');
  }

  await user.update({
    password: newPassword,
    password_reset_otp_hash: null,
    password_reset_otp_expires: null,
    password_reset_otp_attempts: 0,
  });

  await RefreshToken.update(
    { is_revoked: true },
    { where: { user_id: user.id } }
  );

  sendPasswordChangedEmail(email, user.full_name).catch((err) => {
    logger.error('AUTH_SERVICE', 'Failed to send password changed email', err);
  });

  return { message: 'Password reset successfully. Please login with your new password.' };
};

const getAllUsers = async (page = 1, limit = 10, search, roleName, isActive, sortBy = 'created_at', order = 'DESC') => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = {};

  if (isActive !== undefined) where.is_active = isActive === 'true';
  if (search) {
    where[Op.or] = [
      { full_name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } },
    ];
  }

  const includeOptions = [{
    model: Role,
    as: 'role',
    attributes: ['id', 'name', 'description'],
  }];

  if (roleName) {
    includeOptions[0].where = { name: roleName };
  }

  const { count, rows: users } = await User.findAndCountAll({
    where,
    include: includeOptions,
    attributes: { exclude: ['password', 'email_otp_hash', 'password_reset_otp_hash'] },
    limit: parseInt(limit),
    offset,
    order: [[sortBy, order.toUpperCase()]],
    distinct: true,
  });

  return {
    users,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getUserById = async (userId) => {
  const user = await User.findByPk(userId, {
    include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'description', 'permissions'] }],
    attributes: { exclude: ['password', 'email_otp_hash', 'password_reset_otp_hash'] },
  });

  if (!user) throw new NotFoundError('User', userId);
  return user;
};

module.exports = {
  findUserByEmail,
  issueTokens,
  getUserWithRole,
  register,
  verifyEmail,
  resendOtp,
  login,
  refreshAccessToken,
  logout,
  forgotPassword,
  resetPassword,
  getAllUsers,
  getUserById,
};
