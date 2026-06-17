'use strict';

const { successResponse, errorResponse } = require('../../../shared/utils/response');
const logger = require('../../../shared/utils/logger');
const allocationService = require('../services/allocation.service');
const { validationResult } = require('express-validator');
const ALLOCATION_CONSTANTS = require('../constants/allocation.constants');

const getAuthenticatedStudentId = (userId) => allocationService.getStudentIdByUserId(userId);
const getErrorStatus = (err) => err.status || err.statusCode || 500;

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION REQUEST CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const createAllocationRequest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const studentId = await getAuthenticatedStudentId(req.user.id);
    const request = await allocationService.createAllocationRequest(studentId, req.body);
    return successResponse(res, request, 'Allocation request created successfully', 201);
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Create allocation request error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getMyRequests = async (req, res) => {
  try {
    const page = req.query.page || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const studentId = await getAuthenticatedStudentId(req.user.id);
    const result = await allocationService.getMyRequests(studentId, page, limit);
    return successResponse(res, result, 'Allocation requests retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getAllRequests = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const filters = {
      status: req.query.status,
      academic_year: req.query.academic_year,
      semester: req.query.semester,
      priority: req.query.priority,
    };

    const page = req.query.page || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await allocationService.getAllRequests(filters, page, limit);
    return successResponse(res, result, 'All allocation requests retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getRequestById = async (req, res) => {
  try {
    const request = await allocationService.getRequestById(req.params.id);
    return successResponse(res, request, 'Allocation request retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const reviewRequest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const request = await allocationService.reviewRequest(req.params.id, req.body, req.user.id);
    return successResponse(res, request, 'Allocation request reviewed successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const cancelRequest = async (req, res) => {
  try {
    const request = await allocationService.getRequestById(req.params.id);
    
    if (request.status !== 'pending') {
      return errorResponse(res, `Cannot cancel request with status: ${request.status}`, 400);
    }

    let canCancel = req.user.role.name === 'admin';
    if (!canCancel && req.user.role.name === 'student') {
      const studentId = await getAuthenticatedStudentId(req.user.id);
      canCancel = request.student_id === studentId;
    }

    if (!canCancel) {
      return errorResponse(res, 'Unauthorized to cancel this request', 403);
    }

    request.status = 'cancelled';
    await request.save();

    return successResponse(res, request, 'Allocation request cancelled successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const createAllocation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const allocation = await allocationService.allocateRoom(req.body, req.user.id);
    return successResponse(res, allocation, 'Room allocated successfully', 201);
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// spec 002: admin reserves the package a user selected at signup. Useful when
// the signup had no student profile yet (reservation was deferred at approval).
const reservePackageForUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const { User } = require('../../auth/models');
    const user = await User.findByPk(req.body.user_id);
    if (!user) return errorResponse(res, 'User not found', 404);

    const reservation = await allocationService.reserveRoomOnApproval(user, req.user.id);
    if (!reservation.reserved) {
      return errorResponse(res, `Could not reserve: ${reservation.reason}`, 400, reservation);
    }
    return successResponse(res, reservation, 'Package reserved successfully', 201);
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'reservePackageForUser error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getAllAllocations = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const filters = {
      status: req.query.status,
      academic_year: req.query.academic_year,
      semester: req.query.semester,
      room_id: req.query.room_id,
    };

    const page = req.query.page || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await allocationService.getAllAllocations(filters, page, limit);
    return successResponse(res, result, 'All allocations retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getMyAllocation = async (req, res) => {
  try {
    const studentId = await getAuthenticatedStudentId(req.user.id);
    const allocation = await allocationService.getMyAllocation(studentId);
    return successResponse(res, allocation, 'Your allocation retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getAllocationById = async (req, res) => {
  try {
    const allocation = await allocationService.getAllocationById(req.params.id);
    return successResponse(res, allocation, 'Allocation retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const checkout = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const allocation = await allocationService.checkout(req.params.id, req.body);
    return successResponse(res, allocation, 'Checkout processed successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// ROOM TRANSFER CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const createTransferRequest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const studentId = await getAuthenticatedStudentId(req.user.id);
    const transfer = await allocationService.createTransferRequest(studentId, req.body);
    return successResponse(res, transfer, 'Room transfer request created successfully', 201);
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getAllTransfers = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const filters = {
      status: req.query.status,
      student_id: req.query.student_id,
    };

    const page = req.query.page || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await allocationService.getAllTransfers(filters, page, limit);
    return successResponse(res, result, 'All transfer requests retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getMyTransfers = async (req, res) => {
  try {
    const studentId = await getAuthenticatedStudentId(req.user.id);
    const filters = { student_id: studentId };
    const page = req.query.page || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || ALLOCATION_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await allocationService.getAllTransfers(filters, page, limit);
    return successResponse(res, result, 'Your transfer requests retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getTransferById = async (req, res) => {
  try {
    const transfer = await allocationService.getTransferById(req.params.id);
    return successResponse(res, transfer, 'Transfer request retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const reviewTransfer = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const transfer = await allocationService.reviewTransfer(req.params.id, req.body, req.user.id);
    return successResponse(res, transfer, 'Transfer request reviewed successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const cancelTransfer = async (req, res) => {
  try {
    const transfer = await allocationService.getTransferById(req.params.id);
    
    if (transfer.status !== 'pending') {
      return errorResponse(res, `Cannot cancel transfer with status: ${transfer.status}`, 400);
    }

    let canCancel = req.user.role.name === 'admin';
    if (!canCancel && req.user.role.name === 'student') {
      const studentId = await getAuthenticatedStudentId(req.user.id);
      canCancel = transfer.student_id === studentId;
    }

    if (!canCancel) {
      return errorResponse(res, 'Unauthorized to cancel this transfer', 403);
    }

    transfer.status = 'cancelled';
    await transfer.save();

    return successResponse(res, transfer, 'Transfer request cancelled successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const completeTransfer = async (req, res) => {
  try {
    const transfer = await allocationService.completeTransfer(req.params.id);
    return successResponse(res, transfer, 'Room transfer completed successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// DASHBOARD CONTROLLER
// ═════════════════════════════════════════════════════════════════════════════════

const getAllocationDashboard = async (req, res) => {
  try {
    const dashboard = await allocationService.getAllocationDashboard();
    return successResponse(res, dashboard, 'Allocation dashboard retrieved successfully');
  } catch (err) {
    logger.error('ALLOCATION_CONTROLLER', 'Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

module.exports = {
  createAllocationRequest,
  getMyRequests,
  getAllRequests,
  getRequestById,
  reviewRequest,
  cancelRequest,
  createAllocation,
  reservePackageForUser,
  getAllAllocations,
  getMyAllocation,
  getAllocationById,
  checkout,
  createTransferRequest,
  getAllTransfers,
  getMyTransfers,
  getTransferById,
  reviewTransfer,
  cancelTransfer,
  completeTransfer,
  getAllocationDashboard,
};
