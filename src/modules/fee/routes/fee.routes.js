'use strict';

const express = require('express');
const router = express.Router();
const feeController = require('../controllers/fee.controller');
const { authenticate, authorize, checkApproval, checkVerified } = require('../../auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const { uploadPaymentProof, handleMulterError } = require('../../../shared/middleware/upload');
const {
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
} = require('../validations/fee.validation');

// ═════════════════════════════════════════════════════════════════════════════════
// FEE STRUCTURE ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Create fee structure — Admin only
router.post(
  '/fee-structures',
  authenticate,
  authorize('admin'),
  validateCreateFeeStructure,
  validate,
  feeController.createFeeStructure
);

// Get all fee structures — Authenticated users
router.get(
  '/fee-structures',
  authenticate,
  validatePaginationQuery,
  validate,
  feeController.getAllFeeStructures
);

// Get fee structure by ID — Authenticated users
router.get(
  '/fee-structures/:id',
  authenticate,
  validateFeeStructureIdParam,
  validate,
  feeController.getFeeStructureById
);

// Update fee structure — Admin only
router.put(
  '/fee-structures/:id',
  authenticate,
  authorize('admin'),
  validateUpdateFeeStructure,
  validate,
  feeController.updateFeeStructure
);

// Delete fee structure — Admin only
router.delete(
  '/fee-structures/:id',
  authenticate,
  authorize('admin'),
  validateFeeStructureIdParam,
  validate,
  feeController.deleteFeeStructure
);

// ═════════════════════════════════════════════════════════════════════════════════
// PAYMENT ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Get all payments — Admin & Warden only
router.get(
  '/payments',
  authenticate,
  authorize('admin', 'warden'),
  validatePaginationQuery,
  validate,
  feeController.getAllPayments
);

// Get my payments — Students only
router.get(
  '/payments/my',
  authenticate,
  authorize('student'),
  validatePaginationQuery,
  validate,
  feeController.getMyPayments
);

// Get my payment summary — Students only
router.get(
  '/payments/summary',
  authenticate,
  authorize('student'),
  feeController.getMyPaymentSummary
);

// Get payment by ID — Authenticated users
router.get(
  '/payments/:id',
  authenticate,
  validatePaymentRouteIdParam,
  validate,
  feeController.getPaymentById
);

// Record a payment — Admin & Warden only
router.post(
  '/payments',
  authenticate,
  authorize('admin', 'warden'),
  validateRecordPayment,
  validate,
  feeController.recordPayment
);

// Verify a payment — Admin only
router.patch(
  '/payments/:id/verify',
  authenticate,
  authorize('admin'),
  validateVerifyPayment,
  validate,
  feeController.verifyPayment
);

// Calculate late fees — Admin only
router.post(
  '/payments/calculate-late-fees',
  authenticate,
  authorize('admin'),
  feeController.calculateLateFees
);

// Get payment receipt — Authenticated users
router.get(
  '/payments/:id/receipt',
  authenticate,
  validatePaymentRouteIdParam,
  validate,
  feeController.getPaymentReceipt
);

// ═════════════════════════════════════════════════════════════════════════════════
// REFUND ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Create refund — Admin & Warden only
router.post(
  '/refunds',
  authenticate,
  authorize('admin', 'warden'),
  validateCreateRefund,
  validate,
  feeController.createRefund
);

// Get all refunds — Admin & Warden only
router.get(
  '/refunds',
  authenticate,
  authorize('admin', 'warden'),
  validatePaginationQuery,
  validate,
  feeController.getAllRefunds
);

// Get my refunds — Students only
router.get(
  '/refunds/my',
  authenticate,
  authorize('student'),
  validatePaginationQuery,
  validate,
  feeController.getMyRefunds
);

// Get refund by ID — Authenticated users
router.get(
  '/refunds/:id',
  authenticate,
  validateRefundIdParam,
  validate,
  feeController.getRefundById
);

// Review refund (approve/reject) — Admin only
router.patch(
  '/refunds/:id/review',
  authenticate,
  authorize('admin'),
  validateReviewRefund,
  validate,
  feeController.reviewRefund
);

// Process refund — Admin only
router.patch(
  '/refunds/:id/process',
  authenticate,
  authorize('admin'),
  validateRefundIdParam,
  validate,
  feeController.processRefund
);

// ═════════════════════════════════════════════════════════════════════════════════
// PAYMENT PROOF ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Submit payment proof (image/document or transaction ID) — Students
router.post(
  '/payments/:paymentId/proof',
  authenticate,
  authorize('student'),
  checkApproval,
  checkVerified,
  uploadPaymentProof,
  handleMulterError,
  validateUploadPaymentProof,
  validate,
  feeController.uploadPaymentProof
);

// Get payment proofs for a payment — Authenticated users
router.get(
  '/payments/:paymentId/proofs',
  authenticate,
  validatePaymentIdParam,
  validate,
  feeController.getPaymentProofs
);

// Verify/approve payment proof — Admin & Warden only
router.patch(
  '/payment-proofs/:proofId/verify',
  authenticate,
  authorize('admin', 'warden'),
  validatePaymentProofIdParam,
  validate,
  feeController.verifyPaymentProof
);

// Reject payment proof — Admin & Warden only
router.patch(
  '/payment-proofs/:proofId/reject',
  authenticate,
  authorize('admin', 'warden'),
  validateRejectPaymentProof,
  validate,
  feeController.rejectPaymentProof
);

// ═════════════════════════════════════════════════════════════════════════════════
// DASHBOARD ROUTE
// ═════════════════════════════════════════════════════════════════════════════════

// Get fee dashboard — Admin & Warden only
router.get(
  '/dashboard',
  authenticate,
  authorize('admin', 'warden'),
  feeController.getFeeDashboard
);

module.exports = router;
