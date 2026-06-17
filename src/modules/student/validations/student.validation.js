'use strict';
const { body, param, query } = require('express-validator');

// ─────────────────────────────────────────────────────────────────────────────
// CREATE STUDENT VALIDATION
// ─────────────────────────────────────────────────────────────────────────────
const createStudentValidation = [
  body('user_id')
    .optional()
    .isUUID()
    .withMessage('User ID must be a valid UUID'),
  
  body('student_id')
    .trim()
    .notEmpty()
    .withMessage('Student ID is required')
    .isLength({ max: 50 })
    .withMessage('Student ID must not exceed 50 characters'),
  
  body('date_of_birth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .isDate()
    .withMessage('Date of birth must be a valid date (YYYY-MM-DD)'),
  
  body('gender')
    .trim()
    .notEmpty()
    .withMessage('Gender is required')
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),
  
  body('blood_group')
    .optional()
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Invalid blood group'),
  
  body('address')
    .optional()
    .trim(),
  
  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('City must not exceed 100 characters'),
  
  body('state')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('State must not exceed 100 characters'),
  
  body('country')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Country must not exceed 100 characters'),
  
  body('postal_code')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Postal code must not exceed 20 characters'),
  
  body('guardian_name')
    .trim()
    .notEmpty()
    .withMessage('Guardian name is required')
    .isLength({ max: 255 })
    .withMessage('Guardian name must not exceed 255 characters'),
  
  body('guardian_phone')
    .trim()
    .notEmpty()
    .withMessage('Guardian phone is required')
    .isLength({ max: 20 })
    .withMessage('Guardian phone must not exceed 20 characters'),
  
  body('guardian_email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Guardian email must be valid'),
  
  body('guardian_relation')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Guardian relation must not exceed 50 characters'),
  
  body('admission_date')
    .notEmpty()
    .withMessage('Admission date is required')
    .isDate()
    .withMessage('Admission date must be a valid date (YYYY-MM-DD)'),
  
  body('course')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Course must not exceed 100 characters'),
  
  body('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department must not exceed 100 characters'),
  
  body('year_of_study')
    .optional()
    .isInt({ min: 1, max: 6 })
    .withMessage('Year of study must be between 1 and 6'),
  
  body('semester')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Semester must be between 1 and 12'),
];

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE STUDENT VALIDATION
// ─────────────────────────────────────────────────────────────────────────────
const updateStudentValidation = [
  param('id')
    .isUUID()
    .withMessage('Student ID must be a valid UUID'),
  
  body('date_of_birth')
    .optional()
    .isDate()
    .withMessage('Date of birth must be a valid date (YYYY-MM-DD)'),
  
  body('gender')
    .optional()
    .trim()
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),
  
  body('blood_group')
    .optional()
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Invalid blood group'),
  
  body('address').optional().trim(),
  body('city').optional().trim().isLength({ max: 100 }),
  body('state').optional().trim().isLength({ max: 100 }),
  body('country').optional().trim().isLength({ max: 100 }),
  body('postal_code').optional().trim().isLength({ max: 20 }),
  
  body('guardian_name')
    .optional()
    .trim()
    .isLength({ max: 255 }),
  
  body('guardian_phone')
    .optional()
    .trim()
    .isLength({ max: 20 }),
  
  body('guardian_email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Guardian email must be valid'),
  
  body('guardian_relation')
    .optional()
    .trim()
    .isLength({ max: 50 }),
  
  body('admission_date')
    .optional()
    .isDate()
    .withMessage('Admission date must be a valid date'),
  
  body('course').optional().trim().isLength({ max: 100 }),
  body('department').optional().trim().isLength({ max: 100 }),
  
  body('year_of_study')
    .optional()
    .isInt({ min: 1, max: 6 })
    .withMessage('Year of study must be between 1 and 6'),
  
  body('semester')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Semester must be between 1 and 12'),
];

// ─────────────────────────────────────────────────────────────────────────────
// GET STUDENT BY ID VALIDATION
// ─────────────────────────────────────────────────────────────────────────────
const getStudentByIdValidation = [
  param('id')
    .isUUID()
    .withMessage('Student ID must be a valid UUID'),
];

// ─────────────────────────────────────────────────────────────────────────────
// LIST STUDENTS VALIDATION (with pagination, search, filters)
// ─────────────────────────────────────────────────────────────────────────────
const listStudentsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  query('search')
    .optional()
    .trim(),
  
  query('department')
    .optional()
    .trim(),
  
  query('year_of_study')
    .optional()
    .isInt({ min: 1, max: 6 })
    .withMessage('Year of study must be between 1 and 6'),
  
  query('semester')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Semester must be between 1 and 12'),
  
  query('gender')
    .optional()
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),
  
  query('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean'),
  
  query('sortBy')
    .optional()
    .isIn(['student_id', 'full_name', 'admission_date', 'created_at'])
    .withMessage('Invalid sortBy field'),
  
  query('order')
    .optional()
    .isIn(['ASC', 'DESC', 'asc', 'desc'])
    .withMessage('Order must be ASC or DESC'),
];

// ─────────────────────────────────────────────────────────────────────────────
// EMERGENCY CONTACT VALIDATION
// ─────────────────────────────────────────────────────────────────────────────
const createEmergencyContactValidation = [
  param('id')
    .isUUID()
    .withMessage('Student ID must be a valid UUID'),
  
  body('contact_name')
    .trim()
    .notEmpty()
    .withMessage('Contact name is required')
    .isLength({ max: 255 })
    .withMessage('Contact name must not exceed 255 characters'),
  
  body('relationship')
    .trim()
    .notEmpty()
    .withMessage('Relationship is required')
    .isLength({ max: 50 })
    .withMessage('Relationship must not exceed 50 characters'),
  
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone is required')
    .isLength({ max: 20 })
    .withMessage('Phone must not exceed 20 characters'),
  
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Email must be valid'),
  
  body('address')
    .optional()
    .trim(),
  
  body('is_primary')
    .optional()
    .isBoolean()
    .withMessage('is_primary must be a boolean'),
];

const updateEmergencyContactValidation = [
  param('id').isUUID().withMessage('Student ID must be a valid UUID'),
  param('contactId').isUUID().withMessage('Contact ID must be a valid UUID'),
  
  body('contact_name').optional().trim().isLength({ max: 255 }),
  body('relationship').optional().trim().isLength({ max: 50 }),
  body('phone').optional().trim().isLength({ max: 20 }),
  body('email').optional().trim().isEmail().withMessage('Email must be valid'),
  body('address').optional().trim(),
  body('is_primary').optional().isBoolean(),
];

const studentDocumentParamValidation = [
  param('id').isUUID().withMessage('Student ID must be a valid UUID'),
  param('documentId').isUUID().withMessage('Document ID must be a valid UUID'),
];

module.exports = {
  createStudentValidation,
  updateStudentValidation,
  getStudentByIdValidation,
  listStudentsValidation,
  createEmergencyContactValidation,
  updateEmergencyContactValidation,
  studentDocumentParamValidation,
};
