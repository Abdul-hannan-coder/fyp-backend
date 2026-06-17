'use strict';

const { body, param, query } = require('express-validator');
const FEE_CONSTANTS = require('../constants/fee.constants');

const validateCreateFeeStructure = [
  body('name')
    .notEmpty()
    .withMessage('Fee structure name is required')
    .isString()
    .trim(),
  body('description')
    .optional()
    .isString()
    .trim(),
  body('fee_type')
    .notEmpty()
    .withMessage('Fee type is required')
    .isIn(FEE_CONSTANTS.FEE_TYPES)
    .withMessage(`Fee type must be one of: ${FEE_CONSTANTS.FEE_TYPES.join(', ')}`),
  body('amount')
    .notEmpty()
    .withMessage('Amount is required')
    .isDecimal({ min: '0' })
    .withMessage('Amount must be a valid decimal number greater than or equal to 0'),
  body('currency')
    .optional()
    .isString()
    .trim(),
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
  body('room_type_id')
    .optional()
    .isUUID()
    .withMessage('Room type ID must be a valid UUID'),
  body('due_date')
    .optional()
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  body('late_fee_per_day')
    .optional()
    .isDecimal({ min: '0' })
    .withMessage('Late fee per day must be a valid decimal'),
  body('max_late_fee')
    .optional()
    .isDecimal({ min: '0' })
    .withMessage('Max late fee must be a valid decimal'),
  body('is_mandatory')
    .optional()
    .isBoolean(),
];

const validateUpdateFeeStructure = [
  param('id')
    .isUUID()
    .withMessage('Fee structure ID must be a valid UUID'),
  body('name')
    .optional()
    .isString()
    .trim(),
  body('amount')
    .optional()
    .isDecimal({ min: '0' }),
  body('due_date')
    .optional()
    .isISO8601(),
  body('is_active')
    .optional()
    .isBoolean(),
];

const validateFeeStructureIdParam = [
  param('id')
    .isUUID()
    .withMessage('Fee structure ID must be a valid UUID'),
];

const validateRecordPayment = [
  body('payment_id')
    .notEmpty()
    .withMessage('Payment ID is required')
    .isUUID()
    .withMessage('Payment ID must be a valid UUID'),
  body('amount_paid')
    .notEmpty()
    .withMessage('Amount paid is required')
    .isDecimal({ min: '0' })
    .withMessage('Amount paid must be a valid decimal'),
  body('payment_method')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(FEE_CONSTANTS.PAYMENT_METHODS)
    .withMessage(`Payment method must be one of: ${FEE_CONSTANTS.PAYMENT_METHODS.join(', ')}`),
  body('transaction_reference')
    .optional()
    .isString()
    .trim(),
  body('remarks')
    .optional()
    .isString()
    .trim(),
];

const validatePaymentIdParam = [
  param('paymentId')
    .isUUID()
    .withMessage('Payment ID must be a valid UUID'),
];

const validatePaymentRouteIdParam = [
  param('id')
    .isUUID()
    .withMessage('Payment ID must be a valid UUID'),
];

const validateUploadPaymentProof = [
  param('paymentId')
    .isUUID()
    .withMessage('Payment ID must be a valid UUID'),
  body('proof_type')
    .optional()
    .isIn(['receipt_image', 'transaction_id', 'bank_statement', 'other'])
    .withMessage('Invalid proof type'),
  body('transaction_id')
    .optional()
    .isString()
    .trim(),
  body('remarks')
    .optional()
    .isString()
    .trim(),
];

const validatePaymentProofIdParam = [
  param('proofId')
    .isUUID()
    .withMessage('Payment proof ID must be a valid UUID'),
];

const validateRejectPaymentProof = [
  param('proofId')
    .isUUID()
    .withMessage('Payment proof ID must be a valid UUID'),
  body('remarks')
    .notEmpty()
    .withMessage('Rejection remarks are required')
    .isString()
    .trim(),
];

const validateVerifyPayment = [
  param('id')
    .isUUID()
    .withMessage('Payment ID must be a valid UUID'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['paid', 'partial', 'waived', 'rejected'])
    .withMessage('Status must be one of: paid, partial, waived, rejected'),
  body('remarks')
    .optional()
    .isString()
    .trim(),
];

const validateCreateRefund = [
  body('payment_id')
    .notEmpty()
    .withMessage('Payment ID is required')
    .isUUID()
    .withMessage('Payment ID must be a valid UUID'),
  body('student_id')
    .notEmpty()
    .withMessage('Student ID is required')
    .isUUID()
    .withMessage('Student ID must be a valid UUID'),
  body('amount')
    .notEmpty()
    .withMessage('Refund amount is required')
    .isDecimal({ min: '0.01' })
    .withMessage('Refund amount must be greater than 0'),
  body('reason')
    .notEmpty()
    .withMessage('Refund reason is required')
    .isString()
    .trim(),
];

const validateReviewRefund = [
  param('id')
    .isUUID()
    .withMessage('Refund ID must be a valid UUID'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be either "approved" or "rejected"'),
  body('remarks')
    .optional()
    .isString()
    .trim(),
];

const validateRefundIdParam = [
  param('id')
    .isUUID()
    .withMessage('Refund ID must be a valid UUID'),
];

const validatePaginationQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: FEE_CONSTANTS.PAGINATION.MAX_LIMIT })
    .withMessage(`Limit must be between 1 and ${FEE_CONSTANTS.PAGINATION.MAX_LIMIT}`),
  query('status')
    .optional()
    .isIn([...FEE_CONSTANTS.PAYMENT_STATUS, ...FEE_CONSTANTS.REFUND_STATUS])
    .withMessage('Invalid status value'),
];

module.exports = {
  validateCreateFeeStructure,
  validateUpdateFeeStructure,
  validateFeeStructureIdParam,
  validateRecordPayment,
  validateVerifyPayment,
  validatePaymentIdParam,
  validatePaymentRouteIdParam,
  validateUploadPaymentProof,
  validatePaymentProofIdParam,
  validateRejectPaymentProof,
  validateCreateRefund,
  validateReviewRefund,
  validateRefundIdParam,
  validatePaginationQuery,
};
