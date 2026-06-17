'use strict';
const { body } = require('express-validator');

const registerValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  body('full_name').trim().notEmpty().withMessage('Full name is required').isLength({ min: 2, max: 255 }).withMessage('Full name must be between 2 and 255 characters'),
  body('phone').optional().matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/).withMessage('Please provide a valid phone number'),
  body('preferred_room_type_id').optional().isUUID().withMessage('Invalid room type selection'),
  body('selected_package_id').optional().isUUID().withMessage('Invalid package selection'),
  body('selected_room_id').optional().isUUID().withMessage('Invalid room selection'),
  body('role_name').optional().isIn(['admin', 'warden', 'staff', 'student']).withMessage('Invalid role'),
  // spec 002: optional resident profile collected on the signup form. When the
  // core fields are present, the Student profile is created at registration.
  body('student').optional().isObject().withMessage('student must be an object'),
  body('student.date_of_birth').optional().isISO8601().withMessage('Invalid date of birth'),
  body('student.gender').optional().isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('student.guardian_name').optional().trim().isLength({ min: 2, max: 255 }),
  body('student.guardian_phone').optional().trim().isLength({ min: 5, max: 20 }),
  body('student.guardian_email').optional().isEmail().withMessage('Invalid guardian email'),
  body('student.student_id').optional().trim().isLength({ max: 50 }),
  body('student.admission_date').optional().isISO8601().withMessage('Invalid admission date'),
];

const loginValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

const verifyEmailValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('otp').notEmpty().withMessage('OTP is required').isLength({ min: 6, max: 6 }).withMessage('OTP must be exactly 6 digits').isNumeric().withMessage('OTP must contain only numbers'),
];

const resendOtpValidation = [ body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail() ];
const forgotPasswordValidation = [ body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail() ];

const resetPasswordValidation = [
  body('email').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('otp').notEmpty().withMessage('OTP is required').isLength({ min: 6, max: 6 }).withMessage('OTP must be exactly 6 digits').isNumeric().withMessage('OTP must contain only numbers'),
  body('new_password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters').matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter').matches(/[0-9]/).withMessage('Password must contain at least one number'),
];

const refreshTokenValidation = [ body('refreshToken').notEmpty().withMessage('Refresh token is required') ];

const updateProfileValidation = [
  body('full_name').optional().trim().isLength({ min: 2, max: 255 }).withMessage('Full name must be between 2 and 255 characters'),
  body('phone').optional().matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/).withMessage('Please provide a valid phone number'),
];

const changePasswordValidation = [
  body('current_password').notEmpty().withMessage('Current password is required'),
  body('new_password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number')
    .custom((value, { req }) => {
      if (value === req.body.current_password) throw new Error('New password must be different from current password');
      return true;
    }),
];

module.exports = {
  registerValidation,
  loginValidation,
  verifyEmailValidation,
  resendOtpValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  refreshTokenValidation,
  updateProfileValidation,
  changePasswordValidation,
};
