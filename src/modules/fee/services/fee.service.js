'use strict';

// Import local fee models
const { FeeStructure, Payment, Refund, PaymentProof } = require('../models');
// Import related models from their respective modules
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const { Allocation } = require('../../allocation/models');
const { RoomType, Room } = require('../../room/models');
const { sendAllocationConfirmedEmail } = require('../../../shared/utils/email');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const DuplicateError = require('../../../shared/errors/DuplicateError');
const ValidationError = require('../../../shared/errors/ValidationError');
const AppError = require('../../../shared/errors/AppError');
const { Op } = require('sequelize');
const { sequelize } = require('../../../config/database');
const { uploadToCloudinary } = require('../../../shared/utils/cloudinary');
const FEE_CONSTANTS = require('../constants/fee.constants');

const getStudentIdByUserId = async (userId) => {
  const student = await Student.findOne({
    where: { user_id: userId, is_active: true },
    attributes: ['id'],
  });

  if (!student) throw new NotFoundError('Student profile', userId);
  return student.id;
};

const uploadBufferToCloudinary = (file, folder) =>
  uploadToCloudinary(file.buffer, file.originalname, folder);

// Round money to 2 decimals to avoid floating-point drift
const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

const assertPaymentAccess = async (payment, user) => {
  if (['admin', 'warden'].includes(user.role.name)) return;

  if (user.role.name !== 'student') {
    throw new AppError('You do not have permission to access this payment', 403, 'FORBIDDEN');
  }

  const studentId = await getStudentIdByUserId(user.id);
  if (payment.student_id !== studentId) {
    throw new AppError('You do not have permission to access this payment', 403, 'FORBIDDEN');
  }
};

const assertRefundAccess = async (refund, user) => {
  if (['admin', 'warden'].includes(user.role.name)) return;

  if (user.role.name !== 'student') {
    throw new AppError('You do not have permission to access this refund', 403, 'FORBIDDEN');
  }

  const studentId = await getStudentIdByUserId(user.id);
  if (refund.student_id !== studentId) {
    throw new AppError('You do not have permission to access this refund', 403, 'FORBIDDEN');
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// FEE STRUCTURE FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const createFeeStructure = async (feeData, adminId) => {
  return FeeStructure.create({
    ...feeData,
    currency: feeData.currency || FEE_CONSTANTS.CURRENCY,
    created_by: adminId,
  });
};

const getAllFeeStructures = async (filters = {}, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = { is_active: true };

  if (filters.fee_type) where.fee_type = filters.fee_type;
  if (filters.academic_year) where.academic_year = filters.academic_year;
  if (filters.semester) where.semester = filters.semester;
  if (filters.room_type_id) where.room_type_id = filters.room_type_id;
  if (filters.is_mandatory !== undefined) {
    where.is_mandatory = filters.is_mandatory === true || filters.is_mandatory === 'true';
  }

  const { count, rows: feeStructures } = await FeeStructure.findAndCountAll({
    where,
    include: [
      { model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity'] },
      { model: User, as: 'creator', attributes: ['id', 'email', 'full_name'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']],
  });

  return {
    feeStructures,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getFeeStructureById = async (feeStructureId) => {
  const feeStructure = await FeeStructure.findByPk(feeStructureId, {
    include: [
      { model: RoomType, as: 'roomType' },
      { model: User, as: 'creator', attributes: ['id', 'email', 'full_name'] },
    ],
  });

  if (!feeStructure) throw new NotFoundError('FeeStructure', 'id', feeStructureId);
  return feeStructure;
};

const updateFeeStructure = async (feeStructureId, updateData) => {
  const feeStructure = await getFeeStructureById(feeStructureId);

  Object.assign(feeStructure, updateData);
  return feeStructure.save();
};

const deleteFeeStructure = async (feeStructureId) => {
  const feeStructure = await getFeeStructureById(feeStructureId);
  feeStructure.is_active = false;
  return feeStructure.save();
};

// ═════════════════════════════════════════════════════════════════════════════════
// PAYMENT FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const generatePaymentsForAllocation = async (allocationId, transaction = null) => {
  try {
    const allocation = await Allocation.findByPk(allocationId);
    if (!allocation) throw new NotFoundError('Allocation', 'id', allocationId);

    // Find mandatory fees for allocation's academic year/semester
    const mandatoryFees = await FeeStructure.findAll({
      where: {
        academic_year: allocation.academic_year,
        semester: allocation.semester,
        is_mandatory: true,
        is_active: true,
      },
    });

    if (mandatoryFees.length === 0) {
      console.warn(`No mandatory fees found for ${allocation.academic_year} ${allocation.semester}`);
      return [];
    }

    const payments = [];
    for (const fee of mandatoryFees) {
      const existingPayment = await Payment.findOne({
        where: {
          student_id: allocation.student_id,
          allocation_id: allocationId,
          fee_structure_id: fee.id,
        },
      });

      if (existingPayment) continue; // Skip if already exists

      const payment = await Payment.create({
        student_id: allocation.student_id,
        allocation_id: allocationId,
        fee_structure_id: fee.id,
        amount_due: fee.amount,
        total_amount: fee.amount,
        due_date: fee.due_date || new Date(),
        status: 'pending',
      }, { transaction });

      payments.push(payment);
    }

    return payments;
  } catch (error) {
    console.error('Error in generatePaymentsForAllocation:', error);
    throw error;
  }
};

const getPaymentsForStudent = async (studentId, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const { count, rows: payments } = await Payment.findAndCountAll({
    where: { student_id: studentId, is_active: true },
    include: [
      { model: FeeStructure, as: 'feeStructure', attributes: ['id', 'name', 'fee_type', 'amount'] },
      { model: Allocation, as: 'allocation', attributes: ['id', 'academic_year', 'semester'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['due_date', 'ASC']],
  });

  return {
    payments,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getAllPayments = async (filters = {}, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = { is_active: true };

  if (filters.status) where.status = filters.status;
  if (filters.student_id) where.student_id = filters.student_id;

  const { count, rows: payments } = await Payment.findAndCountAll({
    where,
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['id', 'email'] }] },
      { model: FeeStructure, as: 'feeStructure', attributes: ['id', 'name', 'fee_type'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['due_date', 'ASC']],
  });

  return {
    payments,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getPaymentById = async (paymentId) => {
  const payment = await Payment.findByPk(paymentId, {
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user' }] },
      { model: FeeStructure, as: 'feeStructure' },
      { model: Allocation, as: 'allocation' },
      { model: User, as: 'verifier', attributes: ['id', 'email', 'full_name'] },
    ],
  });

  if (!payment) throw new NotFoundError('Payment', 'id', paymentId);
  return payment;
};

const getPaymentByIdForUser = async (paymentId, user) => {
  const payment = await getPaymentById(paymentId);
  await assertPaymentAccess(payment, user);
  return payment;
};

const generateReceiptNumber = async () => {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
  const randomSuffix = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  return `${FEE_CONSTANTS.RECEIPT_PREFIX}-${dateStr}-${randomSuffix}`;
};

// When every mandatory due for a RESERVED allocation is cleared, activate it
// (room confirmed / move-in). Returns the activated allocation, or null.
const activateAllocationIfCleared = async (allocationId, transaction = null) => {
  if (!allocationId) return null;

  const allocation = await Allocation.findByPk(allocationId, { transaction });
  if (!allocation || allocation.status !== 'pending_payment') return null;

  const outstanding = await Payment.count({
    where: {
      allocation_id: allocationId,
      is_active: true,
      status: { [Op.in]: ['pending', 'partial', 'overdue'] },
    },
    transaction,
  });
  if (outstanding > 0) return null;

  allocation.status = 'active';
  if (!allocation.check_in_date) allocation.check_in_date = new Date();
  await allocation.save({ transaction });
  return allocation;
};

// Best-effort "your room is confirmed" email for a newly-activated allocation.
const notifyAllocationConfirmed = async (allocation) => {
  try {
    const student = await Student.findByPk(allocation.student_id, {
      include: [{ model: User, as: 'user', attributes: ['email', 'full_name'] }],
    });
    const room = await Room.findByPk(allocation.room_id, { attributes: ['room_number'] });
    if (student?.user?.email) {
      sendAllocationConfirmedEmail(student.user.email, student.user.full_name, {
        roomNumber: room?.room_number,
      }).catch(() => {});
    }
  } catch {
    /* email must never break the payment flow */
  }
};

const recordPayment = async (paymentData, adminId) => {
  const transaction = await sequelize.transaction();

  try {
    const paymentId = paymentData.payment_id || paymentData.id;
    const payment = await Payment.findByPk(paymentId, { transaction });
    if (!payment) throw new NotFoundError('Payment', paymentId);

    // Update payment amount
    payment.amount_paid = roundMoney(parseFloat(paymentData.amount_paid));
    payment.payment_date = new Date();
    payment.payment_method = paymentData.payment_method;
    payment.transaction_reference = paymentData.transaction_reference;
    payment.remarks = paymentData.remarks;

    // Calculate new status
    if (payment.amount_paid >= roundMoney(payment.total_amount)) {
      payment.status = 'paid';
    } else if (payment.amount_paid > 0) {
      payment.status = 'partial';
    }

    // Generate receipt if not exists
    if (!payment.receipt_number) {
      payment.receipt_number = await generateReceiptNumber();
    }

    await payment.save({ transaction });
    const activated = await activateAllocationIfCleared(payment.allocation_id, transaction);
    await transaction.commit();

    if (activated) notifyAllocationConfirmed(activated);
    return payment;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const verifyPayment = async (paymentId, verificationData, adminId) => {
  const payment = await getPaymentById(paymentId);

  // Rejecting a payment = the submitted proof is not accepted. "rejected" is not
  // a Payment status, so mark any pending proof rejected and leave the payment
  // unpaid (overdue if past its due date, else pending). Allocation stays inactive.
  if (verificationData.status === 'rejected') {
    await PaymentProof.update(
      { status: 'rejected', verified_by: adminId, verified_at: new Date(), remarks: verificationData.remarks || null },
      { where: { payment_id: paymentId, status: 'pending' } },
    );
    const overdue = payment.due_date && new Date(payment.due_date) < new Date();
    payment.status = overdue ? 'overdue' : 'pending';
    payment.verified_by = adminId;
    payment.verified_at = new Date();
    payment.remarks = verificationData.remarks;
    return payment.save();
  }

  payment.status = verificationData.status;
  payment.verified_by = adminId;
  payment.verified_at = new Date();
  payment.remarks = verificationData.remarks;

  const saved = await payment.save();
  const activated = await activateAllocationIfCleared(payment.allocation_id, null);
  if (activated) notifyAllocationConfirmed(activated);
  return saved;
};

const calculateLateFees = async () => {
  const now = new Date();
  const overduePayments = await Payment.findAll({
    where: {
      status: { [Op.notIn]: ['paid', 'waived', 'refunded'] },
      due_date: { [Op.lt]: now },
      is_active: true,
    },
    include: [{ model: FeeStructure, as: 'feeStructure' }],
  });

  const transaction = await sequelize.transaction();

  try {
    for (const payment of overduePayments) {
      const feeStructure = payment.feeStructure;
      if (!feeStructure.late_fee_per_day) continue;

      const daysOverdue = Math.floor((now - new Date(payment.due_date)) / (1000 * 60 * 60 * 24));
      let lateFee = roundMoney(daysOverdue * parseFloat(feeStructure.late_fee_per_day));

      if (feeStructure.max_late_fee) {
        lateFee = Math.min(lateFee, roundMoney(parseFloat(feeStructure.max_late_fee)));
      }

      payment.late_fee = lateFee;
      payment.total_amount = roundMoney(parseFloat(payment.amount_due) + lateFee);
      payment.status = 'overdue';

      await payment.save({ transaction });
    }

    await transaction.commit();
    return overduePayments.length;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// PAYMENT PROOF FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const uploadPaymentProof = async (paymentId, user, proofData = {}, file = null) => {
  const payment = await getPaymentById(paymentId);
  await assertPaymentAccess(payment, user);

  if (user.role.name !== 'student') {
    throw new ValidationError('Only students can submit payment proofs');
  }

  if (!file && !proofData.transaction_id) {
    throw new ValidationError('Upload a proof file or provide a transaction ID');
  }

  let uploadResult = null;
  if (file) {
    uploadResult = await uploadBufferToCloudinary(
      file,
      `hostel-management/payments/proofs/${paymentId}`
    );
  }

  const proofType = proofData.proof_type || (file ? 'receipt_image' : 'transaction_id');

  const proof = await PaymentProof.create({
    payment_id: payment.id,
    student_id: payment.student_id,
    proof_type: proofType,
    transaction_id: proofData.transaction_id,
    amount: proofData.amount !== undefined && proofData.amount !== null && proofData.amount !== ''
      ? roundMoney(parseFloat(proofData.amount))
      : null,
    proof_url: uploadResult?.secure_url || null,
    proof_public_id: uploadResult?.public_id || null,
    file_name: file?.originalname || null,
    file_size: file?.size || null,
    mime_type: file?.mimetype || null,
    status: 'pending',
    remarks: proofData.remarks,
  });

  return proof;
};

const getPaymentProofs = async (paymentId, user) => {
  const payment = await getPaymentById(paymentId);
  await assertPaymentAccess(payment, user);

  return PaymentProof.findAll({
    where: { payment_id: payment.id, is_active: true },
    include: [
      { model: User, as: 'verifier', attributes: ['id', 'email', 'full_name'] },
    ],
    order: [['created_at', 'DESC']],
  });
};

const getPaymentProofById = async (proofId) => {
  const proof = await PaymentProof.findByPk(proofId, {
    include: [
      { model: Payment, as: 'payment' },
      { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['id', 'email', 'full_name'] }] },
      { model: User, as: 'verifier', attributes: ['id', 'email', 'full_name'] },
    ],
  });

  if (!proof) throw new NotFoundError('PaymentProof', proofId);
  return proof;
};

const verifyPaymentProof = async (proofId, adminId, remarks = null) => {
  const transaction = await sequelize.transaction();

  try {
    const proof = await PaymentProof.findByPk(proofId, {
      include: [{ model: Payment, as: 'payment' }],
      transaction,
    });

    if (!proof || !proof.is_active) throw new NotFoundError('PaymentProof', proofId);
    if (proof.status !== 'pending') {
      throw new ValidationError(`Payment proof is already ${proof.status}`, 'status');
    }

    proof.status = 'verified';
    proof.verified_by = adminId;
    proof.verified_at = new Date();
    proof.remarks = remarks;
    await proof.save({ transaction });

    const payment = proof.payment;
    const totalAmount = roundMoney(payment.total_amount);
    const remainingDue = roundMoney(totalAmount - parseFloat(payment.amount_paid));
    // A proof may represent a partial payment; fall back to remaining due if not set
    const proofAmount = proof.amount !== null && proof.amount !== undefined
      ? roundMoney(proof.amount)
      : remainingDue;

    payment.amount_paid = roundMoney(parseFloat(payment.amount_paid) + proofAmount);
    payment.payment_date = payment.payment_date || new Date();
    payment.payment_method = payment.payment_method || (proof.transaction_id ? 'bank_transfer' : 'online');
    payment.transaction_reference = payment.transaction_reference || proof.transaction_id;
    payment.status = payment.amount_paid >= totalAmount ? 'paid' : 'partial';
    payment.verified_by = adminId;
    payment.verified_at = new Date();
    if (!payment.receipt_number) {
      payment.receipt_number = await generateReceiptNumber();
    }
    await payment.save({ transaction });

    const activated = await activateAllocationIfCleared(payment.allocation_id, transaction);

    await transaction.commit();
    if (activated) notifyAllocationConfirmed(activated);
    return getPaymentProofById(proofId);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const rejectPaymentProof = async (proofId, adminId, remarks) => {
  if (!remarks) throw new ValidationError('Rejection remarks are required', 'remarks');

  const proof = await getPaymentProofById(proofId);
  if (proof.status !== 'pending') {
    throw new ValidationError(`Payment proof is already ${proof.status}`, 'status');
  }

  proof.status = 'rejected';
  proof.verified_by = adminId;
  proof.verified_at = new Date();
  proof.remarks = remarks;

  return proof.save();
};

const getPaymentSummary = async (studentId) => {
  const payments = await Payment.findAll({
    where: { student_id: studentId, is_active: true },
  });

  const summary = {
    total_due: 0,
    total_paid: 0,
    total_pending: 0,
    total_overdue: 0,
    payment_count: payments.length,
  };

  for (const payment of payments) {
    summary.total_due += parseFloat(payment.total_amount);
    summary.total_paid += parseFloat(payment.amount_paid);

    if (payment.status === 'overdue') {
      summary.total_overdue += (parseFloat(payment.total_amount) - parseFloat(payment.amount_paid));
    } else if (payment.status === 'pending' || payment.status === 'partial') {
      summary.total_pending += (parseFloat(payment.total_amount) - parseFloat(payment.amount_paid));
    }
  }

  return summary;
};

// ═════════════════════════════════════════════════════════════════════════════════
// REFUND FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const createRefund = async (refundData) => {
  const payment = await Payment.findByPk(refundData.payment_id);
  if (!payment) throw new NotFoundError('Payment', 'id', refundData.payment_id);

  if (payment.amount_paid === 0) {
    throw new ValidationError('Refund', 'Cannot refund a payment with no paid amount');
  }

  if (refundData.amount > payment.amount_paid) {
    throw new ValidationError('Refund', `Refund amount cannot exceed paid amount (${payment.amount_paid})`);
  }

  return Refund.create({
    payment_id: refundData.payment_id,
    student_id: refundData.student_id,
    amount: refundData.amount,
    reason: refundData.reason,
    status: 'pending',
  });
};

const getAllRefunds = async (filters = {}, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = { is_active: true };

  if (filters.status) where.status = filters.status;
  if (filters.student_id) where.student_id = filters.student_id;

  const { count, rows: refunds } = await Refund.findAndCountAll({
    where,
    include: [
      { model: Payment, as: 'payment', attributes: ['id', 'receipt_number', 'amount_paid'] },
      { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['id', 'email'] }] },
      { model: User, as: 'approver', attributes: ['id', 'email', 'full_name'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']],
  });

  return {
    refunds,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getRefundById = async (refundId) => {
  const refund = await Refund.findByPk(refundId, {
    include: [
      { model: Payment, as: 'payment' },
      { model: Student, as: 'student', include: [{ model: User, as: 'user' }] },
      { model: User, as: 'approver' },
    ],
  });

  if (!refund) throw new NotFoundError('Refund', 'id', refundId);
  return refund;
};

const getRefundByIdForUser = async (refundId, user) => {
  const refund = await getRefundById(refundId);
  await assertRefundAccess(refund, user);
  return refund;
};

const reviewRefund = async (refundId, reviewData, adminId) => {
  const refund = await getRefundById(refundId);

  if (refund.status !== 'pending') {
    throw new ValidationError('Refund', `Refund status is ${refund.status}, cannot review`);
  }

  const newStatus = reviewData.status === 'approved' ? 'approved' : 'rejected';

  refund.status = newStatus;
  refund.approved_by = adminId;
  refund.approved_at = new Date();
  refund.remarks = reviewData.remarks;

  return refund.save();
};

const processRefund = async (refundId) => {
  const refund = await getRefundById(refundId);

  if (refund.status !== 'approved') {
    throw new ValidationError('Refund', `Refund status is ${refund.status}, cannot process`);
  }

  const transaction = await sequelize.transaction();

  try {
    refund.status = 'processed';
    refund.processed_at = new Date();
    await refund.save({ transaction });

    // Mark the related payment as refunded
    const payment = refund.payment || await Payment.findByPk(refund.payment_id, { transaction });
    if (payment) {
      payment.status = 'refunded';
      await payment.save({ transaction });
    }

    await transaction.commit();
    return refund;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// DASHBOARD FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const getFeeDashboard = async () => {
  const totalCollected = await sequelize.query(`
    SELECT COALESCE(SUM(CAST(amount_paid AS DECIMAL(10,2))), 0) as total
    FROM payments
    WHERE is_active = true AND status = 'paid'
  `, { type: sequelize.QueryTypes.SELECT });

  const totalPending = await sequelize.query(`
    SELECT COALESCE(SUM(CAST(total_amount AS DECIMAL(10,2)) - CAST(amount_paid AS DECIMAL(10,2))), 0) as total
    FROM payments
    WHERE is_active = true AND status IN ('pending', 'partial', 'overdue')
  `, { type: sequelize.QueryTypes.SELECT });

  const totalOverdue = await sequelize.query(`
    SELECT COALESCE(SUM(CAST(total_amount AS DECIMAL(10,2)) - CAST(amount_paid AS DECIMAL(10,2))), 0) as total
    FROM payments
    WHERE is_active = true AND status = 'overdue'
  `, { type: sequelize.QueryTypes.SELECT });

  const paymentCount = await Payment.count({ where: { is_active: true } });
  const paidCount = await Payment.count({ where: { is_active: true, status: 'paid' } });
  const refundCount = await Refund.count({ where: { is_active: true } });

  return {
    total_collected: parseFloat(totalCollected[0]?.total || 0),
    total_pending: parseFloat(totalPending[0]?.total || 0),
    total_overdue: parseFloat(totalOverdue[0]?.total || 0),
    payment_count: paymentCount,
    paid_count: paidCount,
    pending_count: paymentCount - paidCount,
    refund_count: refundCount,
    collection_rate: paymentCount > 0 ? Math.round((paidCount / paymentCount) * 100) : 0,
  };
};

module.exports = {
  getStudentIdByUserId,
  // Fee Structures
  createFeeStructure,
  getAllFeeStructures,
  getFeeStructureById,
  updateFeeStructure,
  deleteFeeStructure,
  // Payments
  generatePaymentsForAllocation,
  getPaymentsForStudent,
  getAllPayments,
  getPaymentById,
  getPaymentByIdForUser,
  recordPayment,
  verifyPayment,
  calculateLateFees,
  getPaymentSummary,
  generateReceiptNumber,
  // Payment Proofs
  uploadPaymentProof,
  getPaymentProofs,
  getPaymentProofById,
  verifyPaymentProof,
  rejectPaymentProof,
  // Refunds
  createRefund,
  getAllRefunds,
  getRefundById,
  getRefundByIdForUser,
  reviewRefund,
  processRefund,
  // Dashboard
  getFeeDashboard,
};
