'use strict';

const { body, param, query } = require('express-validator');
const ALLOCATION_CONSTANTS = require('../constants/allocation.constants');

const validateCreateAllocationRequest = [
  body('preferred_room_type_id')
    .optional()
    .isUUID()
    .withMessage('Preferred room type ID must be a valid UUID'),
  body('preferred_block_id')
    .optional()
    .isUUID()
    .withMessage('Preferred block ID must be a valid UUID'),
  body('academic_year')
    .notEmpty()
    .withMessage('Academic year is required')
    .isString()
    .trim()
    .withMessage('Academic year must be a string'),
  body('semester')
    .notEmpty()
    .withMessage('Semester is required')
    .isString()
    .trim()
    .withMessage('Semester must be a string'),
  body('reason')
    .optional()
    .isString()
    .trim(),
  body('special_requirements')
    .optional()
    .isString()
    .trim(),
  body('priority')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Priority must be a non-negative integer'),
];

const validateReviewRequest = [
  param('id')
    .isUUID()
    .withMessage('Request ID must be a valid UUID'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be either "approved" or "rejected"'),
  body('admin_remarks')
    .optional()
    .isString()
    .trim(),
];

const validateRequestId = [
  param('id')
    .isUUID()
    .withMessage('Request ID must be a valid UUID'),
];

const validateCreateAllocation = [
  body('student_id')
    .notEmpty()
    .withMessage('Student ID is required')
    .isUUID()
    .withMessage('Student ID must be a valid UUID'),
  body('room_id')
    .notEmpty()
    .withMessage('Room ID is required')
    .isUUID()
    .withMessage('Room ID must be a valid UUID'),
  body('bed_number')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Bed number must be a positive integer'),
  body('academic_year')
    .notEmpty()
    .withMessage('Academic year is required')
    .isString()
    .trim(),
  body('semester')
    .notEmpty()
    .withMessage('Semester is required')
    .isString()
    .trim(),
];

const validateAllocationId = [
  param('id')
    .isUUID()
    .withMessage('Allocation ID must be a valid UUID'),
];

const validateCheckout = [
  param('id')
    .isUUID()
    .withMessage('Allocation ID must be a valid UUID'),
  body('checkout_reason')
    .notEmpty()
    .withMessage('Checkout reason is required')
    .isIn(ALLOCATION_CONSTANTS.CHECKOUT_REASONS)
    .withMessage(`Checkout reason must be one of: ${ALLOCATION_CONSTANTS.CHECKOUT_REASONS.join(', ')}`),
  body('checkout_condition_rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Condition rating must be between 1 and 5'),
  body('checkout_notes')
    .optional()
    .isString()
    .trim(),
];

const validateCreateTransfer = [
  body('to_room_id')
    .optional()
    .isUUID()
    .withMessage('Destination room ID must be a valid UUID'),
  body('preferred_room_type_id')
    .optional()
    .isUUID()
    .withMessage('Preferred room type ID must be a valid UUID'),
  body('reason')
    .notEmpty()
    .withMessage('Transfer reason is required')
    .isString()
    .trim(),
];

const validateTransferId = [
  param('id')
    .isUUID()
    .withMessage('Transfer ID must be a valid UUID'),
];

const validateReviewTransfer = [
  param('id')
    .isUUID()
    .withMessage('Transfer ID must be a valid UUID'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be either "approved" or "rejected"'),
  body('admin_remarks')
    .optional()
    .isString()
    .trim(),
];

const validatePaginationQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: ALLOCATION_CONSTANTS.PAGINATION.MAX_LIMIT })
    .withMessage(`Limit must be between 1 and ${ALLOCATION_CONSTANTS.PAGINATION.MAX_LIMIT}`),
  query('status')
    .optional()
    .isIn([...ALLOCATION_CONSTANTS.ALLOCATION_STATUS, ...ALLOCATION_CONSTANTS.REQUEST_STATUS, ...ALLOCATION_CONSTANTS.TRANSFER_STATUS])
    .withMessage('Invalid status value'),
  query('search')
    .optional()
    .isString()
    .trim(),
];

// spec 002: admin reserves a user's selected package
const validateReservePackage = [
  body('user_id').notEmpty().withMessage('user_id is required').isUUID().withMessage('user_id must be a valid UUID'),
];

module.exports = {
  validateReservePackage,
  validateCreateAllocationRequest,
  validateRequestId,
  validateReviewRequest,
  validateCreateAllocation,
  validateAllocationId,
  validateCheckout,
  validateCreateTransfer,
  validateTransferId,
  validateReviewTransfer,
  validatePaginationQuery,
};
