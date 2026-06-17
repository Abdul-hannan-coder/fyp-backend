'use strict';

const express = require('express');
const router = express.Router();
const allocationController = require('../controllers/allocation.controller');
const { authenticate, authorize } = require('../../auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const {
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
} = require('../validations/allocation.validation');

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION REQUEST ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Create allocation request — Students only
router.post(
  '/requests',
  authenticate,
  authorize('student'),
  validateCreateAllocationRequest,
  validate,
  allocationController.createAllocationRequest
);

// Get my allocation requests — Students only (specific route before /requests/:id)
router.get(
  '/requests/my',
  authenticate,
  authorize('student'),
  validatePaginationQuery,
  validate,
  allocationController.getMyRequests
);

// Get all allocation requests — Admin & Warden only
router.get(
  '/requests',
  authenticate,
  authorize('admin', 'warden'),
  validatePaginationQuery,
  validate,
  allocationController.getAllRequests
);

// Get allocation request by ID — Authenticated users
router.get(
  '/requests/:id',
  authenticate,
  validateRequestId,
  validate,
  allocationController.getRequestById
);

// Review allocation request (approve/reject) — Admin & Warden only
router.patch(
  '/requests/:id/review',
  authenticate,
  authorize('admin', 'warden'),
  validateReviewRequest,
  validate,
  allocationController.reviewRequest
);

// Cancel allocation request — Student or Admin
router.patch(
  '/requests/:id/cancel',
  authenticate,
  validateRequestId,
  validate,
  allocationController.cancelRequest
);

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Get allocation dashboard — Admin & Warden only (specific route before /:id)
router.get(
  '/dashboard',
  authenticate,
  authorize('admin', 'warden'),
  allocationController.getAllocationDashboard
);

// Get my allocation — Students only (specific route before /:id)
router.get(
  '/my',
  authenticate,
  authorize('student'),
  allocationController.getMyAllocation
);

// Reserve a user's selected package (spec 002) — Admin & Warden only
router.post(
  '/reserve',
  authenticate,
  authorize('admin', 'warden'),
  validateReservePackage,
  validate,
  allocationController.reservePackageForUser
);

// Create allocation (direct allocation) — Admin & Warden only
router.post(
  '/',
  authenticate,
  authorize('admin', 'warden'),
  validateCreateAllocation,
  validate,
  allocationController.createAllocation
);

// Get all allocations — Admin & Warden only
router.get(
  '/',
  authenticate,
  authorize('admin', 'warden'),
  validatePaginationQuery,
  validate,
  allocationController.getAllAllocations
);

// ═════════════════════════════════════════════════════════════════════════════════
// ROOM TRANSFER ROUTES
// ═════════════════════════════════════════════════════════════════════════════════

// Create transfer request — Students only
router.post(
  '/transfers',
  authenticate,
  authorize('student'),
  validateCreateTransfer,
  validate,
  allocationController.createTransferRequest
);

// Get my transfer requests — Students only (specific route before /transfers/:id)
router.get(
  '/transfers/my',
  authenticate,
  authorize('student'),
  validatePaginationQuery,
  validate,
  allocationController.getMyTransfers
);

// Get all transfer requests — Admin & Warden only
router.get(
  '/transfers',
  authenticate,
  authorize('admin', 'warden'),
  validatePaginationQuery,
  validate,
  allocationController.getAllTransfers
);

// Get transfer request by ID — Authenticated users
router.get(
  '/transfers/:id',
  authenticate,
  validateTransferId,
  validate,
  allocationController.getTransferById
);

// Review transfer request (approve/reject) — Admin & Warden only
router.patch(
  '/transfers/:id/review',
  authenticate,
  authorize('admin', 'warden'),
  validateReviewTransfer,
  validate,
  allocationController.reviewTransfer
);

// Cancel transfer request — Student or Admin
router.patch(
  '/transfers/:id/cancel',
  authenticate,
  validateTransferId,
  validate,
  allocationController.cancelTransfer
);

// Complete approved transfer — Admin & Warden only
router.post(
  '/transfers/:id/complete',
  authenticate,
  authorize('admin', 'warden'),
  validateTransferId,
  validate,
  allocationController.completeTransfer
);

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION ID ROUTES
// Keep these after /transfers routes so /transfers is not treated as :id.
// ═════════════════════════════════════════════════════════════════════════════════

// Get allocation by ID — Authenticated users
router.get(
  '/:id',
  authenticate,
  validateAllocationId,
  validate,
  allocationController.getAllocationById
);

// Checkout from allocation — Admin & Warden only
router.post(
  '/:id/checkout',
  authenticate,
  authorize('admin', 'warden'),
  validateCheckout,
  validate,
  allocationController.checkout
);

module.exports = router;
