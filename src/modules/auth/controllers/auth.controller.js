'use strict';
// Import local auth models
const { User, Role, RefreshToken } = require('../models');
const { RoomType, Room } = require('../../room/models');
const { generateTokens, verifyRefreshToken } = require('../../../shared/utils/jwt');
const { successResponse, errorResponse } = require('../../../shared/utils/response');
const { generateOtp, hashOtp, verifyOtp, getOtpExpiry } = require('../../../shared/utils/otp');
const {
  sendVerifyEmail,
  sendForgotPasswordEmail,
  sendWelcomeEmail,
  sendCredentialsEmail,
  sendPasswordChangedEmail,
  sendAccountApprovedEmail,
  sendAccountRejectedEmail,
} = require('../../../shared/utils/email');
const logger = require('../../../shared/utils/logger');

const MAX_OTP_ATTEMPTS = 5;

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Find user by email or return standardised 404
 */
const findUserByEmail = async (email) => {
  return User.findOne({ where: { email } });
};

/**
 * Issue refresh + access tokens and persist the refresh token in DB
 */
const issueTokens = async (user) => {
  const { accessToken, refreshToken } = generateTokens(user);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

  await RefreshToken.create({
    user_id: user.id,
    token: refreshToken,
    expires_at: expiresAt,
  });

  return { accessToken, refreshToken };
};

/**
 * Fetch user with role association
 */
const getUserWithRole = async (userId) => {
  return User.findByPk(userId, {
    include: [{
      model: Role,
      as: 'role',
      attributes: ['id', 'name', 'description', 'permissions'],
    }, {
      model: RoomType,
      as: 'preferredRoomType',
      attributes: ['id', 'name', 'capacity', 'base_price'],
    }],
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// REGISTER — sends OTP, no tokens returned until email verified
// ─────────────────────────────────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    // spec 002: signup is tied to a selected package. OTP is NOT sent here —
    // the account stays pending until an admin approves it; email verification
    // (OTP) happens after the first login.
    const { email, password, full_name, phone, role_name, selected_room_id, selected_package_id, preferred_room_type_id, student } = req.body;
    logger.debug('AUTH_CONTROLLER', 'Register handler invoked', { email, role: role_name, selected_room_id });

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      logger.info('AUTH_CONTROLLER', 'Registration attempted with existing email', { email, approved: existingUser.is_approved });
      if (!existingUser.is_approved) {
        return successResponse(
          res,
          { email },
          'Account already registered and awaiting admin approval. You can log in once approved.',
          200
        );
      }
      return errorResponse(res, 'Email already registered', 400);
    }

    const roleName = role_name || 'student';
    const role = await Role.findOne({ where: { name: roleName } });
    if (!role) {
      logger.warn('AUTH_CONTROLLER', 'Invalid role specified', { role: roleName });
      return errorResponse(res, 'Invalid role specified', 400);
    }

    if (selected_room_id) {
      const room = await Room.findByPk(selected_room_id);
      if (!room) return errorResponse(res, 'Selected room not found', 400);
    }
    if (preferred_room_type_id) {
      const preferredRoomType = await RoomType.findByPk(preferred_room_type_id);
      if (!preferredRoomType) return errorResponse(res, 'Selected room type not found', 400);
    }

    logger.debug('AUTH_CONTROLLER', 'Creating pending user account', { email, role: roleName });
    const newUser = await User.create({
      email,
      password,
      full_name,
      phone,
      role_id: role.id,
      selected_room_id: selected_room_id || null,
      selected_package_id: selected_package_id || null,
      preferred_room_type_id: preferred_room_type_id || null,
      is_verified: false,
      is_approved: false,
    });

    // spec 002: if the signup form supplied resident details, create the Student
    // profile now so admin approval can reserve the package immediately. If it
    // fails, roll back the user so signup stays atomic.
    let studentCreated = false;
    if (roleName === 'student' && student && student.date_of_birth && student.gender
        && student.guardian_name && student.guardian_phone) {
      try {
        const studentService = require('../../student/services/student.service');
        await studentService.createStudent(newUser.id, {
          student_id: student.student_id || `STU-${Date.now()}`,
          date_of_birth: student.date_of_birth,
          gender: student.gender,
          guardian_name: student.guardian_name,
          guardian_phone: student.guardian_phone,
          guardian_email: student.guardian_email,
          guardian_relation: student.guardian_relation,
          address: student.address,
          city: student.city,
          admission_date: student.admission_date || new Date(),
          course: student.course,
          department: student.department,
        });
        studentCreated = true;
      } catch (stuErr) {
        await newUser.destroy();
        logger.error('AUTH_CONTROLLER', 'Student profile creation during signup failed', stuErr.message);
        return errorResponse(res, stuErr.message || 'Failed to create student profile', 400);
      }
    }

    return successResponse(
      res,
      { email, student_profile_created: studentCreated },
      'Registration received. Your account is pending admin approval — you will be able to log in once approved.',
      201
    );
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Register handler error', error);
    return errorResponse(res, error.message || 'Registration failed', 500);
  }
};

const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;
    logger.debug('AUTH_CONTROLLER', 'Verify email handler invoked', { email });

    const user = await findUserByEmail(email);
    if (!user) {
      logger.warn('AUTH_CONTROLLER', 'Email verification attempted for non-existent email', { email });
      return errorResponse(res, 'No account found with this email', 404);
    }

    if (user.is_verified) {
      logger.info('AUTH_CONTROLLER', 'Email verification attempted for already verified email', { userId: user.id, email });
      return errorResponse(res, 'Email is already verified. Please login.', 400);
    }

    if (!user.email_otp_hash || !user.email_otp_expires) {
      logger.warn('AUTH_CONTROLLER', 'Email verification attempted without valid OTP', { userId: user.id, email });
      return errorResponse(res, 'No OTP found. Please request a new one.', 400);
    }

    if (user.email_otp_attempts >= MAX_OTP_ATTEMPTS) {
      logger.warn('AUTH_CONTROLLER', 'Email verification - max attempts exceeded', { userId: user.id, email });
      return errorResponse(
        res,
        'Too many failed attempts. Please request a new OTP.',
        429
      );
    }

    if (new Date() > new Date(user.email_otp_expires)) {
      logger.warn('AUTH_CONTROLLER', 'Email verification attempted with expired OTP', { userId: user.id, email });
      return errorResponse(res, 'OTP has expired. Please request a new one.', 400);
    }

    let isValid = false;
    try {
      isValid = verifyOtp(otp, user.email_otp_hash);
    } catch {
      isValid = false;
    }

    if (!isValid) {
      logger.debug('AUTH_CONTROLLER', 'Email verification - invalid OTP', { userId: user.id, email, attempts: user.email_otp_attempts + 1 });
      await user.increment('email_otp_attempts');
      const remaining = MAX_OTP_ATTEMPTS - user.email_otp_attempts - 1;
      return errorResponse(
        res,
        `Invalid OTP. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'No attempts remaining. Request a new OTP.'}`,
        400
      );
    }

    // Mark verified + clear OTP fields
    await user.update({
      is_verified: true,
      email_otp_hash: null,
      email_otp_expires: null,
      email_otp_attempts: 0,
      last_login: new Date(),
    });

    // Issue tokens
    const { accessToken, refreshToken } = await issueTokens(user);

    // Send welcome email (non-blocking)
    sendWelcomeEmail(email, user.full_name).catch((err) =>
      logger.error('AUTH_CONTROLLER', 'Failed to send welcome email', err)
    );

    const userWithRole = await getUserWithRole(user.id);

    return successResponse(
      res,
      { user: userWithRole, accessToken, refreshToken },
      'Email verified successfully! Welcome to HMS.'
    );
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Verify email handler error', error);
    return errorResponse(res, error.message || 'Verification failed', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RESEND OTP — regenerates and resends email verification OTP
// ─────────────────────────────────────────────────────────────────────────────
const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await findUserByEmail(email);
    if (!user) return errorResponse(res, 'No account found with this email', 404);

    if (user.is_verified) {
      return errorResponse(res, 'Email is already verified. Please login.', 400);
    }

    // Rate-limit: prevent spam — must wait 60s before resend
    if (user.email_otp_expires) {
      const generated = new Date(user.email_otp_expires);
      generated.setMinutes(generated.getMinutes() - 10); // when it was created
      const secondsSinceGenerated = (Date.now() - generated.getTime()) / 1000;
      if (secondsSinceGenerated < 60) {
        return errorResponse(
          res,
          `Please wait ${Math.ceil(60 - secondsSinceGenerated)} seconds before requesting a new OTP.`,
          429
        );
      }
    }

    const otp = generateOtp();
    await user.update({
      email_otp_hash: hashOtp(otp),
      email_otp_expires: getOtpExpiry(10),
      email_otp_attempts: 0,
    });

    sendVerifyEmail(email, user.full_name, otp).catch((err) => {
      logger.error('AUTH_CONTROLLER', 'Failed to send OTP email', err);
    });

    return successResponse(res, null, 'A new OTP has been sent to your email.');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Resend OTP handler error', error);
    return errorResponse(res, error.message || 'Failed to resend OTP', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LOGIN — verified users only
// ─────────────────────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email },
      include: [{
        model: Role,
        as: 'role',
        attributes: ['id', 'name', 'description', 'permissions'],
      }, {
        model: RoomType,
        as: 'preferredRoomType',
        attributes: ['id', 'name', 'capacity', 'base_price'],
      }],
    });

    // Generic message for missing user (prevent email enumeration)
    if (!user) return errorResponse(res, 'Invalid email or password', 401);

    if (!user.is_active) {
      return errorResponse(res, 'Your account has been deactivated. Contact admin.', 403);
    }

    // spec 002 auth reorder: login is gated on ADMIN APPROVAL, not on email
    // verification. Unverified-but-approved users may log in and are then
    // prompted to verify their email via OTP (see requires_email_verification).
    if (!user.is_approved) {
      return errorResponse(
        res,
        'Your account is awaiting admin approval. You will be able to log in once approved.',
        403,
        null,
        'PENDING_APPROVAL'
      );
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) return errorResponse(res, 'Invalid email or password', 401);

    // Two-factor authentication: a correct password is not enough. Issue a
    // one-time code to the user's email; access/refresh tokens are only granted
    // after the code is confirmed via POST /auth/verify-login-otp.
    const otp = generateOtp();
    await user.update({
      email_otp_hash: hashOtp(otp),
      email_otp_expires: getOtpExpiry(10),
      email_otp_attempts: 0,
    });
    sendVerifyEmail(user.email, user.full_name, otp).catch((err) =>
      logger.error('AUTH_CONTROLLER', 'Failed to send login OTP', err.message)
    );
    logger.info('AUTH_CONTROLLER', 'Login OTP issued', { email: user.email });

    const payload = { otp_required: true, email: user.email };
    // Dev convenience so the code can be used without a real inbox (never in prod).
    if (process.env.NODE_ENV === 'development') payload.dev_otp = otp;
    return successResponse(res, payload, 'A verification code has been sent to your email.');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Login handler error', error);
    return errorResponse(res, error.message || 'Login failed', 500);
  }
};

// Step 2 of login: verify the emailed OTP and issue tokens.
const verifyLoginOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await findUserByEmail(email);
    if (!user) return errorResponse(res, 'Invalid request', 400);
    if (!user.is_active) return errorResponse(res, 'Your account has been deactivated. Contact admin.', 403);
    if (!user.is_approved) {
      return errorResponse(res, 'Your account is awaiting admin approval.', 403, null, 'PENDING_APPROVAL');
    }
    if (!user.email_otp_hash || !user.email_otp_expires) {
      return errorResponse(res, 'No active code. Please sign in again.', 400);
    }
    if (user.email_otp_attempts >= MAX_OTP_ATTEMPTS) {
      return errorResponse(res, 'Too many attempts. Please sign in again.', 429);
    }
    if (new Date() > new Date(user.email_otp_expires)) {
      return errorResponse(res, 'Code expired. Please sign in again.', 400);
    }

    let valid = false;
    try { valid = verifyOtp(otp, user.email_otp_hash); } catch { valid = false; }
    if (!valid) {
      await user.increment('email_otp_attempts');
      const remaining = MAX_OTP_ATTEMPTS - user.email_otp_attempts - 1;
      return errorResponse(
        res,
        `Invalid code.${remaining > 0 ? ` ${remaining} attempt(s) remaining.` : ' No attempts remaining — sign in again.'}`,
        401,
        null,
        'INVALID_OTP'
      );
    }

    await user.update({
      is_verified: true,
      email_otp_hash: null,
      email_otp_expires: null,
      email_otp_attempts: 0,
      last_login: new Date(),
    });

    const fullUser = await getUserWithRole(user.id);
    const { accessToken, refreshToken } = await issueTokens(fullUser);
    return successResponse(res, { user: fullUser, accessToken, refreshToken }, 'Login successful');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'verifyLoginOtp error', error);
    return errorResponse(res, error.message || 'Verification failed', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// REFRESH TOKEN — token rotation
// ─────────────────────────────────────────────────────────────────────────────
const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    const decoded = verifyRefreshToken(token);

    const storedToken = await RefreshToken.findOne({
      where: { token, user_id: decoded.id },
    });

    if (!storedToken) return errorResponse(res, 'Invalid refresh token', 401);
    if (storedToken.is_revoked) return errorResponse(res, 'Refresh token has been revoked', 401);
    if (new Date() > storedToken.expires_at) return errorResponse(res, 'Refresh token expired', 401);

    const user = await User.findByPk(decoded.id);
    if (!user || !user.is_active) return errorResponse(res, 'User not found or inactive', 404);

    // Revoke old token
    await storedToken.update({ is_revoked: true });

    const { accessToken, refreshToken: newRefreshToken } = await issueTokens(user);

    return successResponse(
      res,
      { accessToken, refreshToken: newRefreshToken },
      'Token refreshed successfully'
    );
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Refresh token handler error', error);
    return errorResponse(res, error.message || 'Token refresh failed', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LOGOUT — revoke refresh token
// ─────────────────────────────────────────────────────────────────────────────
const logout = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (token) {
      await RefreshToken.update(
        { is_revoked: true },
        { where: { token, user_id: req.user.id } }
      );
    }

    return successResponse(res, null, 'Logout successful');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Logout handler error', error);
    return errorResponse(res, error.message || 'Logout failed', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FORGOT PASSWORD — send reset OTP (always returns 200 to prevent enumeration)
// ─────────────────────────────────────────────────────────────────────────────
const forgotPassword = async (req, res) => {
  const GENERIC_MSG = 'If an account exists with that email, a password reset OTP has been sent.';

  try {
    const { email } = req.body;

    const user = await findUserByEmail(email);
    if (!user) {
      // Don't reveal whether email exists
      return successResponse(res, null, GENERIC_MSG);
    }

    if (!user.is_active) return successResponse(res, null, GENERIC_MSG);

    // Rate-limit check (60s cooldown)
    if (user.password_reset_otp_expires) {
      const generated = new Date(user.password_reset_otp_expires);
      generated.setMinutes(generated.getMinutes() - 10);
      const elapsed = (Date.now() - generated.getTime()) / 1000;
      if (elapsed < 60) {
        return errorResponse(
          res,
          `Please wait ${Math.ceil(60 - elapsed)} seconds before requesting again.`,
          429
        );
      }
    }

    const otp = generateOtp();
    await user.update({
      password_reset_otp_hash: hashOtp(otp),
      password_reset_otp_expires: getOtpExpiry(10),
      password_reset_otp_attempts: 0,
    });

    sendForgotPasswordEmail(email, user.full_name, otp).catch((err) => {
      logger.error('AUTH_CONTROLLER', 'Failed to send password reset email', err);
    });

    return successResponse(res, null, GENERIC_MSG);
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Forgot password handler error', error);
    return errorResponse(res, error.message || 'Failed to process request', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RESET PASSWORD — validate OTP + set new password
// ─────────────────────────────────────────────────────────────────────────────
const resetPassword = async (req, res) => {
  try {
    const { email, otp, new_password } = req.body;

    const user = await findUserByEmail(email);
    if (!user) return errorResponse(res, 'Invalid request', 400);

    // Deactivated accounts cannot regain access via password reset
    if (!user.is_active) {
      return errorResponse(res, 'This account has been deactivated. Please contact administration.', 403);
    }

    if (!user.password_reset_otp_hash || !user.password_reset_otp_expires) {
      return errorResponse(res, 'No reset OTP found. Please request a new one.', 400);
    }

    // Brute-force guard
    if (user.password_reset_otp_attempts >= MAX_OTP_ATTEMPTS) {
      return errorResponse(
        res,
        'Too many failed attempts. Please request a new OTP.',
        429
      );
    }

    // Expiry check
    if (new Date() > new Date(user.password_reset_otp_expires)) {
      return errorResponse(res, 'OTP has expired. Please request a new one.', 400);
    }

    // Verify OTP
    let isValid = false;
    try {
      isValid = verifyOtp(otp, user.password_reset_otp_hash);
    } catch {
      isValid = false;
    }

    if (!isValid) {
      await user.increment('password_reset_otp_attempts');
      const remaining = MAX_OTP_ATTEMPTS - user.password_reset_otp_attempts - 1;
      return errorResponse(
        res,
        `Invalid OTP. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'No attempts remaining. Request a new OTP.'}`,
        400
      );
    }

    // Update password + clear reset OTP + revoke all refresh tokens
    await user.update({
      password: new_password,
      password_reset_otp_hash: null,
      password_reset_otp_expires: null,
      password_reset_otp_attempts: 0,
    });

    await RefreshToken.update(
      { is_revoked: true },
      { where: { user_id: user.id } }
    );

    sendPasswordChangedEmail(email, user.full_name).catch((err) => {
      logger.error('AUTH_CONTROLLER', 'Failed to send password changed email', err);
    });

    return successResponse(res, null, 'Password reset successfully. Please login with your new password.');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Reset password handler error', error);
    return errorResponse(res, error.message || 'Failed to reset password', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET PROFILE
// ─────────────────────────────────────────────────────────────────────────────
const getProfile = async (req, res) => {
  try {
    const user = await getUserWithRole(req.user.id);
    return successResponse(res, { user }, 'Profile retrieved successfully');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Get profile handler error', error);
    return errorResponse(res, error.message || 'Failed to get profile', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE PROFILE
// ─────────────────────────────────────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const { full_name, phone } = req.body;

    await req.user.update({
      full_name: full_name || req.user.full_name,
      phone: phone !== undefined ? phone : req.user.phone,
    });

    const updatedUser = await getUserWithRole(req.user.id);
    return successResponse(res, { user: updatedUser }, 'Profile updated successfully');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Update profile handler error', error);
    return errorResponse(res, error.message || 'Failed to update profile', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CHANGE PASSWORD
// ─────────────────────────────────────────────────────────────────────────────
const changePassword = async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    const user = await User.findByPk(req.user.id);
    const isPasswordValid = await user.comparePassword(current_password);

    if (!isPasswordValid) {
      return errorResponse(res, 'Current password is incorrect', 400);
    }

    await user.update({ password: new_password });

    // Revoke all refresh tokens
    await RefreshToken.update({ is_revoked: true }, { where: { user_id: user.id } });

    sendPasswordChangedEmail(user.email, user.full_name).catch((err) => {
      logger.error('AUTH_CONTROLLER', 'Failed to send password change notification', err);
    });

    return successResponse(res, null, 'Password changed successfully. Please login again.');
  } catch (error) {
    console.error('[Auth] Change password error:', error);
    return errorResponse(res, error.message || 'Failed to change password', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: LIST ALL USERS
// ─────────────────────────────────────────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role_name, is_active, is_approved, is_verified, status, sortBy = 'created_at', order = 'DESC' } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { Op } = require('sequelize');

    const where = {};
    if (is_active !== undefined) where.is_active = is_active === 'true';
    // spec 002: let admin filter the signup pipeline (pending / approved).
    if (is_approved !== undefined) where.is_approved = is_approved === 'true';
    if (is_verified !== undefined) where.is_verified = is_verified === 'true';
    if (status === 'pending') where.is_approved = false;
    if (status === 'approved') where.is_approved = true;
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const includeOptions = [
      { model: Role, as: 'role', attributes: ['id', 'name', 'description'] },
      // surface the room chosen at signup so admin can triage reservations
      { model: Room, as: 'selectedRoom', attributes: ['id', 'room_number', 'base_price', 'capacity'] },
    ];

    if (role_name) {
      includeOptions[0].where = { name: role_name };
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

    return successResponse(res, {
      users,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit)),
      },
    }, 'Users retrieved successfully');
  } catch (error) {
    console.error('[Auth] Get all users error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve users', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: GET USER BY ID
// ─────────────────────────────────────────────────────────────────────────────
const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      include: [{ model: Role, as: 'role', attributes: ['id', 'name', 'description', 'permissions'] }],
      attributes: { exclude: ['password', 'email_otp_hash', 'password_reset_otp_hash'] },
    });

    if (!user) return errorResponse(res, 'User not found', 404);

    return successResponse(res, { user }, 'User retrieved successfully');
  } catch (error) {
    console.error('[Auth] Get user by ID error:', error);
    return errorResponse(res, error.message || 'Failed to retrieve user', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: DEACTIVATE (BLOCK) USER
// ─────────────────────────────────────────────────────────────────────────────
const deactivateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { deactivation_reason } = req.body;

    if (id === req.user.id) {
      return errorResponse(res, 'You cannot deactivate your own account', 400);
    }

    const user = await User.findByPk(id);
    if (!user) return errorResponse(res, 'User not found', 404);

    if (!user.is_active) {
      return errorResponse(res, 'User is already deactivated', 400);
    }

    await user.update({
      is_active: false,
      deactivation_reason: deactivation_reason || null,
      deactivated_by: req.user.id,
      deactivated_at: new Date(),
    });

    // Revoke all refresh tokens for this user
    await RefreshToken.update({ is_revoked: true }, { where: { user_id: id } });

    return successResponse(res, null, 'User deactivated successfully');
  } catch (error) {
    console.error('[Auth] Deactivate user error:', error);
    return errorResponse(res, error.message || 'Failed to deactivate user', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: ACTIVATE (UNBLOCK) USER
// ─────────────────────────────────────────────────────────────────────────────
const activateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByPk(id);
    if (!user) return errorResponse(res, 'User not found', 404);

    if (user.is_active) {
      return errorResponse(res, 'User is already active', 400);
    }

    await user.update({ is_active: true });

    return successResponse(res, null, 'User activated successfully');
  } catch (error) {
    console.error('[Auth] Activate user error:', error);
    return errorResponse(res, error.message || 'Failed to activate user', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: CHANGE USER ROLE
// ─────────────────────────────────────────────────────────────────────────────
const changeUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role_name } = req.body;

    if (id === req.user.id) {
      return errorResponse(res, 'You cannot change your own role', 400);
    }

    const user = await User.findByPk(id);
    if (!user) return errorResponse(res, 'User not found', 404);

    const role = await Role.findOne({ where: { name: role_name } });
    if (!role) return errorResponse(res, 'Invalid role specified', 400);

    await user.update({ role_id: role.id });

    const updatedUser = await getUserWithRole(id);
    return successResponse(res, { user: updatedUser }, `User role changed to ${role_name} successfully`);
  } catch (error) {
    console.error('[Auth] Change user role error:', error);
    return errorResponse(res, error.message || 'Failed to change user role', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: APPROVE USER REQUEST (allow user to perform actions)
// ─────────────────────────────────────────────────────────────────────────────
const approveUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return errorResponse(res, 'You cannot approve your own account', 400);
    }

    const user = await User.findByPk(id);
    if (!user) return errorResponse(res, 'User not found', 404);

    if (user.is_approved) {
      return errorResponse(res, 'User is already approved', 400);
    }

    await user.update({
      is_approved: true,
      approved_by: req.user.id,
      approved_at: new Date(),
    });

    // spec 002: approval reserves the selected package (allocation + payment).
    // Required lazily to avoid a circular import at module load.
    let reservation = { reserved: false, reason: 'no_package_selected' };
    try {
      const allocationService = require('../../allocation/services/allocation.service');
      reservation = await allocationService.reserveRoomOnApproval(user, req.user.id);
    } catch (resErr) {
      logger.error('AUTH_CONTROLLER', 'Package reservation on approval failed', resErr.message);
      reservation = { reserved: false, reason: 'reservation_error', error: resErr.message };
    }

    sendAccountApprovedEmail(user.email, user.full_name).catch((err) =>
      logger.error('AUTH_CONTROLLER', 'Failed to send approval email', err.message)
    );

    const updatedUser = await getUserWithRole(id);
    return successResponse(res, { user: updatedUser, reservation }, 'User approved successfully');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Approve user error:', error.message);
    return errorResponse(res, error.message || 'Failed to approve user', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: REJECT USER REQUEST (with reason)
// ─────────────────────────────────────────────────────────────────────────────
const rejectUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { deactivation_reason } = req.body;

    if (!deactivation_reason) {
      return errorResponse(res, 'Rejection reason is required', 400);
    }

    if (id === req.user.id) {
      return errorResponse(res, 'You cannot reject your own account', 400);
    }

    const user = await User.findByPk(id);
    if (!user) return errorResponse(res, 'User not found', 404);

    if (user.is_approved) {
      return errorResponse(res, 'Cannot reject user who is already approved', 400);
    }

    await user.update({
      is_active: false,
      deactivation_reason,
      deactivated_by: req.user.id,
      deactivated_at: new Date(),
    });

    // Revoke all refresh tokens for this user
    await RefreshToken.update({ is_revoked: true }, { where: { user_id: id } });

    sendAccountRejectedEmail(user.email, user.full_name, deactivation_reason).catch((err) =>
      logger.error('AUTH_CONTROLLER', 'Failed to send rejection email', err.message)
    );

    return successResponse(res, null, 'User request rejected successfully');
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'Reject user error:', error.message);
    return errorResponse(res, error.message || 'Failed to reject user', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN: DELETE USER (permanent)
// ─────────────────────────────────────────────────────────────────────────────
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (id === req.user.id) {
      return errorResponse(res, 'You cannot delete your own account', 400);
    }

    const user = await User.findByPk(id);
    if (!user) return errorResponse(res, 'User not found', 404);

    // Revoke all tokens first
    await RefreshToken.update({ is_revoked: true }, { where: { user_id: id } });

    await user.destroy();

    return successResponse(res, null, 'User deleted permanently');
  } catch (error) {
    console.error('[Auth] Delete user error:', error);
    return errorResponse(res, error.message || 'Failed to delete user', 500);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN CREATE USER — creates a ready-to-use account (verified + approved),
// no OTP, and emails the login credentials to the new user.
// ─────────────────────────────────────────────────────────────────────────────
const adminCreateUser = async (req, res) => {
  try {
    const { email, password, full_name, phone, role_name } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return errorResponse(res, 'A user with this email already exists', 400);
    }

    const role = await Role.findOne({ where: { name: role_name } });
    if (!role) {
      return errorResponse(res, 'Invalid role specified', 400);
    }

    const user = await User.create({
      email,
      password, // hashed by the model hook
      full_name,
      phone: phone || null,
      role_id: role.id,
      is_verified: true,
      is_approved: true,
      is_active: true,
      approved_by: req.user.id,
      approved_at: new Date(),
    });

    // Email the credentials (non-blocking).
    sendCredentialsEmail(email, full_name, { email, password, role: role_name }).catch((err) =>
      logger.error('AUTH_CONTROLLER', 'Failed to send credentials email', err),
    );

    const created = await getUserWithRole(user.id);
    return successResponse(res, { user: created }, 'Account created and credentials emailed', 201);
  } catch (error) {
    logger.error('AUTH_CONTROLLER', 'adminCreateUser error', error);
    return errorResponse(res, error.message || 'Failed to create account', 500);
  }
};

module.exports = {
  register,
  adminCreateUser,
  verifyEmail,
  resendOtp,
  login,
  verifyLoginOtp,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword,
  // Admin
  getAllUsers,
  getUserById,
  deactivateUser,
  activateUser,
  changeUserRole,
  approveUser,
  rejectUser,
  deleteUser,
};
