'use strict';

const { successResponse, errorResponse } = require('../../../shared/utils/response');
const feeService = require('../services/fee.service');
const { validationResult } = require('express-validator');
const FEE_CONSTANTS = require('../constants/fee.constants');

const getErrorStatus = (err) => err.status || err.statusCode || 500;
const getAuthenticatedStudentId = (userId) => feeService.getStudentIdByUserId(userId);

// ═════════════════════════════════════════════════════════════════════════════════
// FEE STRUCTURE CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const createFeeStructure = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const feeStructure = await feeService.createFeeStructure(req.body, req.user.id);
    return successResponse(res, feeStructure, 'Fee structure created successfully', 201);
  } catch (err) {
    console.error('[createFeeStructure] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getAllFeeStructures = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const filters = {
      fee_type: req.query.fee_type,
      academic_year: req.query.academic_year,
      semester: req.query.semester,
      room_type_id: req.query.room_type_id,
      is_mandatory: req.query.is_mandatory,
    };

    const page = req.query.page || FEE_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || FEE_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await feeService.getAllFeeStructures(filters, page, limit);
    return successResponse(res, result, 'Fee structures retrieved successfully');
  } catch (err) {
    console.error('[getAllFeeStructures] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getFeeStructureById = async (req, res) => {
  try {
    const feeStructure = await feeService.getFeeStructureById(req.params.id);
    return successResponse(res, feeStructure, 'Fee structure retrieved successfully');
  } catch (err) {
    console.error('[getFeeStructureById] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const updateFeeStructure = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const feeStructure = await feeService.updateFeeStructure(req.params.id, req.body);
    return successResponse(res, feeStructure, 'Fee structure updated successfully');
  } catch (err) {
    console.error('[updateFeeStructure] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const deleteFeeStructure = async (req, res) => {
  try {
    const feeStructure = await feeService.deleteFeeStructure(req.params.id);
    return successResponse(res, feeStructure, 'Fee structure deleted successfully');
  } catch (err) {
    console.error('[deleteFeeStructure] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// PAYMENT CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const getAllPayments = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const filters = {
      status: req.query.status,
      student_id: req.query.student_id,
    };

    const page = req.query.page || FEE_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || FEE_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await feeService.getAllPayments(filters, page, limit);
    return successResponse(res, result, 'All payments retrieved successfully');
  } catch (err) {
    console.error('[getAllPayments] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getMyPayments = async (req, res) => {
  try {
    const page = req.query.page || FEE_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || FEE_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const studentId = await getAuthenticatedStudentId(req.user.id);
    const result = await feeService.getPaymentsForStudent(studentId, page, limit);
    return successResponse(res, result, 'Your payments retrieved successfully');
  } catch (err) {
    console.error('[getMyPayments] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getMyPaymentSummary = async (req, res) => {
  try {
    const studentId = await getAuthenticatedStudentId(req.user.id);
    const summary = await feeService.getPaymentSummary(studentId);
    return successResponse(res, summary, 'Payment summary retrieved successfully');
  } catch (err) {
    console.error('[getMyPaymentSummary] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getPaymentById = async (req, res) => {
  try {
    const payment = await feeService.getPaymentByIdForUser(req.params.id, req.user);
    return successResponse(res, payment, 'Payment retrieved successfully');
  } catch (err) {
    console.error('[getPaymentById] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const recordPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const payment = await feeService.recordPayment(req.body, req.user.id);
    return successResponse(res, payment, 'Payment recorded successfully', 201);
  } catch (err) {
    console.error('[recordPayment] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const verifyPayment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const payment = await feeService.verifyPayment(req.params.id, req.body, req.user.id);
    return successResponse(res, payment, 'Payment verified successfully');
  } catch (err) {
    console.error('[verifyPayment] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const calculateLateFees = async (req, res) => {
  try {
    const count = await feeService.calculateLateFees();
    return successResponse(res, { count }, `Late fees calculated for ${count} payments`);
  } catch (err) {
    console.error('[calculateLateFees] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getPaymentReceipt = async (req, res) => {
  try {
    const payment = await feeService.getPaymentByIdForUser(req.params.id, req.user);

    if (!payment.receipt_number) {
      return errorResponse(res, 'Payment receipt not yet generated', 404);
    }

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 60, left: 50, right: 50 } });

    const studentName = payment.student?.user?.full_name || 'N/A';
    const studentRoll = payment.student?.student_id || payment.student_id;
    const feeStructureName = payment.feeStructure?.name || 'N/A';
    const paymentDate = payment.payment_date ? new Date(payment.payment_date).toLocaleString() : 'N/A';
    const fmtMoney = (v) => `${FEE_CONSTANTS.CURRENCY} ${Number(v || 0).toFixed(2)}`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${payment.receipt_number}.pdf"`);
    doc.pipe(res);

    // Branded header
    doc.font('Helvetica-Bold').fontSize(20).fillColor('black')
      .text('Second Home — Payment Receipt', { align: 'center' });
    doc.moveDown(0.5);
    doc.font('Helvetica').fontSize(10).fillColor('grey')
      .text(`Receipt #: ${payment.receipt_number}`, { align: 'center' });
    doc.moveDown();

    // Horizontal rule
    doc.moveTo(doc.page.margins.left, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
    doc.moveDown();

    // Details
    const rows = [
      ['Receipt Number', payment.receipt_number],
      ['Student Name', studentName],
      ['Student ID', studentRoll],
      ['Fee Structure', feeStructureName],
      ['Amount Paid', fmtMoney(payment.amount_paid)],
      ['Total Amount', fmtMoney(payment.total_amount)],
      ['Payment Date', paymentDate],
      ['Status', String(payment.status || '').toUpperCase()],
    ];

    rows.forEach(([label, value]) => {
      doc.font('Helvetica-Bold').fontSize(11).fillColor('black')
        .text(`${label}: `, { continued: true });
      doc.font('Helvetica').fontSize(11).fillColor('black').text(String(value));
      doc.moveDown(0.4);
    });

    doc.moveDown();
    doc.moveTo(doc.page.margins.left, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
    doc.moveDown();
    doc.font('Helvetica').fontSize(9).fillColor('grey')
      .text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });

    doc.end();
  } catch (err) {
    console.error('[getPaymentReceipt] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// REFUND CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const createRefund = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const refund = await feeService.createRefund(req.body);
    return successResponse(res, refund, 'Refund request created successfully', 201);
  } catch (err) {
    console.error('[createRefund] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getAllRefunds = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const filters = {
      status: req.query.status,
      student_id: req.query.student_id,
    };

    const page = req.query.page || FEE_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || FEE_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await feeService.getAllRefunds(filters, page, limit);
    return successResponse(res, result, 'All refunds retrieved successfully');
  } catch (err) {
    console.error('[getAllRefunds] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getMyRefunds = async (req, res) => {
  try {
    const studentId = await getAuthenticatedStudentId(req.user.id);
    const filters = { student_id: studentId };
    const page = req.query.page || FEE_CONSTANTS.PAGINATION.DEFAULT_PAGE;
    const limit = req.query.limit || FEE_CONSTANTS.PAGINATION.DEFAULT_LIMIT;

    const result = await feeService.getAllRefunds(filters, page, limit);
    return successResponse(res, result, 'Your refunds retrieved successfully');
  } catch (err) {
    console.error('[getMyRefunds] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getRefundById = async (req, res) => {
  try {
    const refund = await feeService.getRefundByIdForUser(req.params.id, req.user);
    return successResponse(res, refund, 'Refund retrieved successfully');
  } catch (err) {
    console.error('[getRefundById] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const reviewRefund = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const refund = await feeService.reviewRefund(req.params.id, req.body, req.user.id);
    return successResponse(res, refund, 'Refund reviewed successfully');
  } catch (err) {
    console.error('[reviewRefund] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const processRefund = async (req, res) => {
  try {
    const refund = await feeService.processRefund(req.params.id);
    return successResponse(res, refund, 'Refund processed successfully');
  } catch (err) {
    console.error('[processRefund] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// PAYMENT PROOF CONTROLLERS
// ═════════════════════════════════════════════════════════════════════════════════

const uploadPaymentProof = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const proof = await feeService.uploadPaymentProof(req.params.paymentId, req.user, req.body, req.file);
    return successResponse(res, proof, 'Payment proof submitted successfully', 201);
  } catch (err) {
    console.error('[uploadPaymentProof] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const getPaymentProofs = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const proofs = await feeService.getPaymentProofs(req.params.paymentId, req.user);
    return successResponse(res, { proofs }, 'Payment proofs retrieved successfully');
  } catch (err) {
    console.error('[getPaymentProofs] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const verifyPaymentProof = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const proof = await feeService.verifyPaymentProof(req.params.proofId, req.user.id, req.body.remarks);
    return successResponse(res, proof, 'Payment proof verified successfully');
  } catch (err) {
    console.error('[verifyPaymentProof] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

const rejectPaymentProof = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return errorResponse(res, 'Validation failed', 400, errors.array());
    }

    const proof = await feeService.rejectPaymentProof(req.params.proofId, req.user.id, req.body.remarks);
    return successResponse(res, proof, 'Payment proof rejected successfully');
  } catch (err) {
    console.error('[rejectPaymentProof] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// DASHBOARD CONTROLLER
// ═════════════════════════════════════════════════════════════════════════════════

const getFeeDashboard = async (req, res) => {
  try {
    const dashboard = await feeService.getFeeDashboard();
    return successResponse(res, dashboard, 'Fee dashboard retrieved successfully');
  } catch (err) {
    console.error('[getFeeDashboard] Error:', err.message);
    return errorResponse(res, err.message, getErrorStatus(err), err.details);
  }
};

module.exports = {
  createFeeStructure,
  getAllFeeStructures,
  getFeeStructureById,
  updateFeeStructure,
  deleteFeeStructure,
  getAllPayments,
  getMyPayments,
  getMyPaymentSummary,
  getPaymentById,
  recordPayment,
  verifyPayment,
  calculateLateFees,
  getPaymentReceipt,
  createRefund,
  getAllRefunds,
  getMyRefunds,
  getRefundById,
  reviewRefund,
  processRefund,
  uploadPaymentProof,
  getPaymentProofs,
  verifyPaymentProof,
  rejectPaymentProof,
  getFeeDashboard,
};
