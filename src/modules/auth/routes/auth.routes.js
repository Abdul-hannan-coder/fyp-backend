'use strict';
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const {
  registerValidation,
  loginValidation,
  verifyEmailValidation,
  resendOtpValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  refreshTokenValidation,
  updateProfileValidation,
  changePasswordValidation,
} = require('../validations/auth.validation');
const { param, body, query } = require('express-validator');

// PUBLIC
router.post('/register', registerValidation, validate, authController.register);
router.post('/verify-email', verifyEmailValidation, validate, authController.verifyEmail);
router.post('/resend-otp', resendOtpValidation, validate, authController.resendOtp);
router.post('/login', loginValidation, validate, authController.login);
router.post('/verify-login-otp', verifyEmailValidation, validate, authController.verifyLoginOtp);
router.post('/refresh-token', refreshTokenValidation, validate, authController.refreshToken);
router.post('/forgot-password', forgotPasswordValidation, validate, authController.forgotPassword);
router.post('/reset-password', resetPasswordValidation, validate, authController.resetPassword);

// PROTECTED
router.post('/logout', authenticate, authController.logout);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, updateProfileValidation, validate, authController.updateProfile);
router.post('/change-password', authenticate, changePasswordValidation, validate, authController.changePassword);

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN-ONLY USER MANAGEMENT ROUTES
// ─────────────────────────────────────────────────────────────────────────────

// Admin create user — creates a ready-to-use account (verified + approved) and emails credentials
router.post(
  '/admin/users',
  authenticate,
  authorize('admin'),
  registerValidation,
  validate,
  authController.adminCreateUser
);

// List all users — Admin only
router.get(
  '/users',
  authenticate,
  authorize('admin'),
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('role_name').optional().isIn(['admin', 'warden', 'staff', 'student']),
    query('is_active').optional().isIn(['true', 'false']),
  ],
  validate,
  authController.getAllUsers
);

// Get user by ID — Admin only
router.get(
  '/users/:id',
  authenticate,
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  authController.getUserById
);

// Deactivate (block) user — Admin only
router.patch(
  '/users/:id/deactivate',
  authenticate,
  authorize('admin'),
  [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('deactivation_reason').optional(),
  ],
  validate,
  authController.deactivateUser
);

// Activate (unblock) user — Admin only
router.patch(
  '/users/:id/activate',
  authenticate,
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  authController.activateUser
);

// Change user role — Admin only
router.patch(
  '/users/:id/role',
  authenticate,
  authorize('admin'),
  [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('role_name').notEmpty().withMessage('Role name is required').isIn(['admin', 'warden', 'staff', 'student']).withMessage('Invalid role'),
  ],
  validate,
  authController.changeUserRole
);

// Approve user (admin approval for account access) — Admin only
router.patch(
  '/users/:id/approve',
  authenticate,
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  authController.approveUser
);

// Reject user (deny account access with reason) — Admin only
router.patch(
  '/users/:id/reject',
  authenticate,
  authorize('admin'),
  [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('deactivation_reason').notEmpty().withMessage('Rejection reason is required'),
  ],
  validate,
  authController.rejectUser
);

// Delete user permanently — Admin only
router.delete(
  '/users/:id',
  authenticate,
  authorize('admin'),
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  authController.deleteUser
);

module.exports = router;
