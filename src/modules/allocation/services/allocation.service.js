'use strict';

// Import local allocation models
const { Allocation, AllocationRequest, RoomTransfer } = require('../models');
// Import related models from their respective modules
const { Block, Floor, Room, RoomType, Amenity, RoomPackage } = require('../../room/models');
const { decorateRoom } = require('../../room/utils/pricing');
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const { FeeStructure, Payment } = require('../../fee/models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const DuplicateError = require('../../../shared/errors/DuplicateError');
const ValidationError = require('../../../shared/errors/ValidationError');
const { Op } = require('sequelize');
const { sequelize } = require('../../../config/database');
const ALLOCATION_CONSTANTS = require('../constants/allocation.constants');
const { sendAllocationReservedEmail } = require('../../../shared/utils/email');

const getStudentIdByUserId = async (userId) => {
  const student = await Student.findOne({
    where: { user_id: userId, is_active: true },
    attributes: ['id'],
  });

  if (!student) throw new NotFoundError('Student profile', userId);
  return student.id;
};

const findRoomWithType = (roomId, transaction = null, lock = false) => Room.findByPk(roomId, {
  include: [{ model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity'] }],
  transaction,
  // Pessimistic row lock to prevent concurrent occupancy mutations (double-allocation).
  // Scope the lock to the Room table only (`of: Room`); Postgres rejects FOR UPDATE
  // that would touch the nullable side of the roomType outer join.
  ...(lock && transaction ? { lock: { level: transaction.LOCK.UPDATE, of: Room } } : {}),
});

const getRoomCapacity = (room) => {
  // spec 002 flatten: capacity lives on the room; fall back to legacy room type.
  let capacity = Number(room?.capacity);
  if (!Number.isInteger(capacity) || capacity < 1) {
    capacity = Number(room?.roomType?.capacity);
  }
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new ValidationError('Room capacity is not configured', 'capacity');
  }
  return capacity;
};

const ensureRoomHasCapacity = (room) => {
  if (['maintenance', 'reserved'].includes(room.status)) {
    throw new ValidationError(`Room is ${room.status} and cannot be allocated`, 'status');
  }

  const capacity = getRoomCapacity(room);
  if (room.current_occupancy >= capacity) {
    throw new ValidationError('Room is at full capacity', 'current_occupancy');
  }

  return capacity;
};

// Derive the current academic year/semester for auto-reservations (spec 002).
const currentAcademicTerm = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-11
  // Aug-Dec → Fall of (year/year+1); Jan-Jul → Spring of (year-1/year)
  if (month >= 7) return { academic_year: `${year}-${year + 1}`, semester: `Fall ${year}` };
  return { academic_year: `${year - 1}-${year}`, semester: `Spring ${year}` };
};

// A room is the bookable unit: when an admin approves a signup that selected a
// room, reserve it (allocation pending_payment) and raise a single payment for
// the room's all-inclusive price (base + effective amenities). Requires an
// existing student profile; otherwise the reservation is deferred and we report why.
const reserveRoomOnApproval = async (user, adminId) => {
  if (!user.selected_room_id) return { reserved: false, reason: 'no_room_selected' };

  const student = await Student.findOne({ where: { user_id: user.id } });
  if (!student) return { reserved: false, reason: 'no_student_profile', room_id: user.selected_room_id };

  const term = currentAcademicTerm();
  const transaction = await sequelize.transaction();
  try {
    const room = await findRoomWithType(user.selected_room_id, transaction, true);
    if (!room) { await transaction.rollback(); return { reserved: false, reason: 'room_missing', room_id: user.selected_room_id }; }
    ensureRoomHasCapacity(room);

    const existing = await Allocation.findOne({
      where: {
        student_id: student.id,
        status: { [Op.in]: ['active', 'pending_payment'] },
      },
      transaction,
    });
    if (existing) {
      await transaction.rollback();
      return { reserved: false, reason: 'already_has_allocation', allocation_id: existing.id };
    }

    const allocation = await Allocation.create({
      student_id: student.id,
      room_id: room.id,
      academic_year: term.academic_year,
      semester: term.semester,
      allocated_by: adminId,
      allocation_date: new Date(),
      status: 'pending_payment',
    }, { transaction });

    room.current_occupancy += 1;
    await syncRoomStatusWithOccupancy(room, transaction);

    // Price the room with its effective amenities (own override, else type's).
    const pricedRoom = await Room.findByPk(room.id, {
      include: [
        { model: RoomType, as: 'roomType', include: [{ model: Amenity, as: 'amenities', through: { attributes: [] } }] },
        { model: Amenity, as: 'amenities', through: { attributes: [] } },
      ],
      transaction,
    });
    const amount = Number(decorateRoom(pricedRoom).total_price);
    const payment = await Payment.create({
      student_id: student.id,
      allocation_id: allocation.id,
      fee_structure_id: null,
      amount_due: amount,
      total_amount: amount,
      due_date: new Date(),
      status: 'pending',
      remarks: `Room ${room.room_number}`,
    }, { transaction });

    await transaction.commit();

    try {
      const resident = await User.findByPk(user.id, { attributes: ['email', 'full_name'] });
      if (resident?.email) {
        sendAllocationReservedEmail(resident.email, resident.full_name, {
          roomNumber: room.room_number,
          amountDue: amount,
        }).catch(() => {});
      }
    } catch { /* email must never break reservation */ }

    return { reserved: true, allocation_id: allocation.id, payment_id: payment.id, amount_due: amount };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const syncRoomStatusWithOccupancy = async (room, transaction) => {
  const capacity = getRoomCapacity(room);

  if (!['maintenance', 'reserved'].includes(room.status)) {
    room.status = room.current_occupancy >= capacity ? 'occupied' : 'available';
  }

  await room.save({ transaction });
};

const generatePaymentsForAllocation = async (allocation, room, transaction) => {
  const mandatoryFees = await FeeStructure.findAll({
    where: {
      academic_year: allocation.academic_year,
      semester: allocation.semester,
      is_mandatory: true,
      is_active: true,
      [Op.or]: [
        { room_type_id: null },
        { room_type_id: room.room_type_id },
      ],
    },
    transaction,
  });

  // Priced amenities raise the rent: load the room's effective amenities
  // (its own override set, or its room type's defaults) and sum their price.
  const fullRoom = await Room.findByPk(room.id, {
    include: [
      { model: RoomType, as: 'roomType', include: [{ model: Amenity, as: 'amenities', through: { attributes: [] } }] },
      { model: Amenity, as: 'amenities', through: { attributes: [] } },
    ],
    transaction,
  });
  const { amenities_price } = decorateRoom(fullRoom);

  const payments = [];

  for (const fee of mandatoryFees) {
    // Add-on charges fold into the hostel rent line.
    const amount = fee.fee_type === 'hostel_rent'
      ? Number(fee.amount) + Number(amenities_price || 0)
      : fee.amount;

    const [payment, created] = await Payment.findOrCreate({
      where: {
        student_id: allocation.student_id,
        allocation_id: allocation.id,
        fee_structure_id: fee.id,
      },
      defaults: {
        amount_due: amount,
        total_amount: amount,
        due_date: fee.due_date || new Date(),
        status: 'pending',
        remarks: fee.fee_type === 'hostel_rent' && amenities_price > 0
          ? `Includes add-ons: ₨${Number(amenities_price).toLocaleString()}`
          : null,
      },
      transaction,
    });

    if (created) payments.push(payment);
  }

  return payments;
};

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION REQUEST FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const createAllocationRequest = async (studentId, requestData) => {
  // Check if student has active pending request for same academic year/semester
  const existing = await AllocationRequest.findOne({
    where: {
      student_id: studentId,
      academic_year: requestData.academic_year,
      semester: requestData.semester,
      status: { [Op.in]: ['pending', 'approved'] },
    },
  });

  if (existing) {
    throw new DuplicateError('AllocationRequest', 'student_academic_semester', 
      `Student already has an active request for ${requestData.academic_year} ${requestData.semester}`);
  }

  return AllocationRequest.create({
    student_id: studentId,
    preferred_room_type_id: requestData.preferred_room_type_id,
    preferred_block_id: requestData.preferred_block_id,
    academic_year: requestData.academic_year,
    semester: requestData.semester,
    priority: requestData.priority || 0,
    reason: requestData.reason,
    special_requirements: requestData.special_requirements,
    status: 'pending',
  });
};

const getMyRequests = async (studentId, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);

  const { count, rows: requests } = await AllocationRequest.findAndCountAll({
    where: { student_id: studentId, is_active: true },
    include: [
      { model: RoomType, as: 'preferredRoomType', attributes: ['id', 'name', 'capacity'] },
      { model: Block, as: 'preferredBlock', attributes: ['id', 'name'] },
      { model: Room, as: 'allocatedRoom', attributes: ['id', 'room_number', 'floor_id'] },
      { model: User, as: 'reviewer', attributes: ['id', 'email', 'full_name'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']],
  });

  return {
    requests,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getAllRequests = async (filters = {}, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = { is_active: true };

  if (filters.status) where.status = filters.status;
  if (filters.academic_year) where.academic_year = filters.academic_year;
  if (filters.semester) where.semester = filters.semester;
  if (filters.priority !== undefined) where.priority = { [Op.gte]: filters.priority };

  const { count, rows: requests } = await AllocationRequest.findAndCountAll({
    where,
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['id', 'email'] }] },
      { model: RoomType, as: 'preferredRoomType', attributes: ['id', 'name'] },
      { model: Block, as: 'preferredBlock', attributes: ['id', 'name'] },
      { model: Room, as: 'allocatedRoom', attributes: ['id', 'room_number'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['priority', 'DESC'], ['created_at', 'ASC']],
  });

  return {
    requests,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getRequestById = async (requestId) => {
  const request = await AllocationRequest.findByPk(requestId, {
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user' }] },
      { model: RoomType, as: 'preferredRoomType' },
      { model: Block, as: 'preferredBlock' },
      { model: Room, as: 'allocatedRoom' },
      { model: User, as: 'reviewer' },
    ],
  });

  if (!request) throw new NotFoundError('AllocationRequest', 'id', requestId);
  return request;
};

const reviewRequest = async (requestId, reviewData, adminId) => {
  const request = await getRequestById(requestId);

  if (request.status !== 'pending') {
    throw new ValidationError(`Request status is ${request.status}, cannot review`, 'status');
  }

  const updatedStatus = reviewData.status === 'approved' ? 'approved' : 'rejected';

  request.status = updatedStatus;
  request.reviewed_by = adminId;
  request.reviewed_at = new Date();
  request.admin_remarks = reviewData.admin_remarks;

  return request.save();
};

// ═════════════════════════════════════════════════════════════════════════════════
// ALLOCATION FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const allocateRoom = async (allocationData, adminId) => {
  // Start transaction for data consistency
  const transaction = await sequelize.transaction();

  try {
    // Check if room exists and has availability (locked for update to prevent double-allocation)
    const room = await findRoomWithType(allocationData.room_id, transaction, true);
    if (!room) throw new NotFoundError('Room', 'id', allocationData.room_id);

    const roomCapacity = ensureRoomHasCapacity(room);
    if (allocationData.bed_number && allocationData.bed_number > roomCapacity) {
      throw new ValidationError(`Bed number cannot exceed room capacity (${roomCapacity})`, 'bed_number');
    }

    // Check if student exists
    const student = await Student.findByPk(allocationData.student_id, { transaction });
    if (!student) throw new NotFoundError('Student', 'id', allocationData.student_id);

    // Check for duplicate active/reserved allocation in same academic year/semester
    const existingAllocation = await Allocation.findOne({
      where: {
        student_id: allocationData.student_id,
        academic_year: allocationData.academic_year,
        semester: allocationData.semester,
        status: { [Op.in]: ['active', 'pending_payment'] },
      },
      transaction,
    });

    if (existingAllocation) {
      throw new DuplicateError('Allocation', 'student_academic_semester',
        `Student already has a ${existingAllocation.status === 'pending_payment' ? 'reserved' : 'an active'} allocation for ${allocationData.academic_year} ${allocationData.semester}`);
    }

    // Create allocation as RESERVED — the room is held but not active until payment is verified.
    const allocation = await Allocation.create({
      student_id: allocationData.student_id,
      room_id: allocationData.room_id,
      bed_number: allocationData.bed_number,
      academic_year: allocationData.academic_year,
      semester: allocationData.semester,
      allocated_by: adminId,
      allocation_date: new Date(),
      status: 'pending_payment',
    }, { transaction });

    // Update room occupancy
    room.current_occupancy += 1;
    await syncRoomStatusWithOccupancy(room, transaction);

    // Update allocation request if it exists
    const allocationRequest = await AllocationRequest.findOne({
      where: {
        student_id: allocationData.student_id,
        academic_year: allocationData.academic_year,
        semester: allocationData.semester,
      },
      transaction,
    });

    if (allocationRequest) {
      allocationRequest.status = 'allocated';
      allocationRequest.allocated_room_id = allocationData.room_id;
      await allocationRequest.save({ transaction });
    }

    const generatedPayments = await generatePaymentsForAllocation(allocation, room, transaction);
    allocation.setDataValue('generated_payments', generatedPayments);

    await transaction.commit();

    // Best-effort: email the resident that their room is reserved and payment is due.
    try {
      const amountDue = (generatedPayments || []).reduce(
        (sum, p) => sum + Number(p.total_amount ?? p.amount_due ?? 0),
        0
      );
      const resident = await User.findByPk(student.user_id, { attributes: ['email', 'full_name'] });
      if (resident?.email) {
        sendAllocationReservedEmail(resident.email, resident.full_name, {
          roomNumber: room.room_number,
          amountDue,
        }).catch(() => {});
      }
    } catch {
      /* email failures must never break allocation */
    }

    return allocation;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

const getAllAllocations = async (filters = {}, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = { is_active: true };

  if (filters.status) where.status = filters.status;
  if (filters.academic_year) where.academic_year = filters.academic_year;
  if (filters.semester) where.semester = filters.semester;
  if (filters.room_id) where.room_id = filters.room_id;

  const { count, rows: allocations } = await Allocation.findAndCountAll({
    where,
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['id', 'email'] }] },
      { model: Room, as: 'room', include: [{ model: RoomType, as: 'roomType' }] },
      { model: User, as: 'allocator', attributes: ['id', 'email', 'full_name'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['allocation_date', 'DESC']],
  });

  return {
    allocations,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getAllocationById = async (allocationId) => {
  const allocation = await Allocation.findByPk(allocationId, {
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user' }] },
      { model: Room, as: 'room', include: [{ model: RoomType, as: 'roomType' }, { model: Floor, as: 'floor', include: [{ model: Block, as: 'block' }] }] },
      { model: User, as: 'allocator' },
    ],
  });

  if (!allocation) throw new NotFoundError('Allocation', 'id', allocationId);
  return allocation;
};

const getMyAllocation = async (studentId) => {
  const allocation = await Allocation.findOne({
    where: {
      student_id: studentId,
      status: 'active',
      is_active: true,
    },
    include: [
      { model: Room, as: 'room', include: [{ model: RoomType, as: 'roomType' }, { model: Floor, as: 'floor', include: [{ model: Block, as: 'block' }] }] },
    ],
  });

  if (!allocation) throw new NotFoundError('Allocation', 'student_id_active', studentId);
  return allocation;
};

const checkout = async (allocationId, checkoutData) => {
  const transaction = await sequelize.transaction();

  try {
    const allocation = await Allocation.findByPk(allocationId, { transaction });
    if (!allocation) throw new NotFoundError('Allocation', 'id', allocationId);
    if (allocation.status !== 'active') {
      throw new ValidationError(`Cannot checkout allocation with status: ${allocation.status}`, 'status');
    }

    const room = await findRoomWithType(allocation.room_id, transaction);
    if (!room) throw new NotFoundError('Room', 'id', allocation.room_id);

    // Update allocation
    allocation.status = 'checked_out';
    allocation.actual_checkout_date = new Date();
    allocation.checkout_reason = checkoutData.checkout_reason;
    allocation.checkout_condition_rating = checkoutData.checkout_condition_rating;
    allocation.checkout_notes = checkoutData.checkout_notes;
    await allocation.save({ transaction });

    // Update room occupancy
    room.current_occupancy = Math.max(0, room.current_occupancy - 1);
    await syncRoomStatusWithOccupancy(room, transaction);

    await transaction.commit();
    return allocation;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// ROOM TRANSFER FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const createTransferRequest = async (studentId, transferData) => {
  // Get current active allocation
  const allocation = await Allocation.findOne({
    where: {
      student_id: studentId,
      status: 'active',
      is_active: true,
    },
  });

  if (!allocation) {
    throw new ValidationError('Student does not have an active allocation', 'student_id');
  }

  // Check for existing pending transfer
  const existingTransfer = await RoomTransfer.findOne({
    where: {
      student_id: studentId,
      status: 'pending',
      is_active: true,
    },
  });

  if (existingTransfer) {
    throw new DuplicateError('RoomTransfer', 'student_pending', 'Student already has a pending transfer request');
  }

  return RoomTransfer.create({
    student_id: studentId,
    current_allocation_id: allocation.id,
    from_room_id: allocation.room_id,
    to_room_id: transferData.to_room_id,
    preferred_room_type_id: transferData.preferred_room_type_id,
    reason: transferData.reason,
    status: 'pending',
  });
};

const getAllTransfers = async (filters = {}, page = 1, limit = 10) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const where = { is_active: true };

  if (filters.status) where.status = filters.status;
  if (filters.student_id) where.student_id = filters.student_id;

  const { count, rows: transfers } = await RoomTransfer.findAndCountAll({
    where,
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user', attributes: ['id', 'email'] }] },
      { model: Allocation, as: 'currentAllocation' },
      { model: Room, as: 'fromRoom', attributes: ['id', 'room_number'] },
      { model: Room, as: 'toRoom', attributes: ['id', 'room_number'] },
    ],
    limit: parseInt(limit),
    offset,
    order: [['created_at', 'DESC']],
  });

  return {
    transfers,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / parseInt(limit)),
    },
  };
};

const getTransferById = async (transferId) => {
  const transfer = await RoomTransfer.findByPk(transferId, {
    include: [
      { model: Student, as: 'student', include: [{ model: User, as: 'user' }] },
      { model: Allocation, as: 'currentAllocation' },
      { model: Room, as: 'fromRoom' },
      { model: Room, as: 'toRoom' },
      { model: User, as: 'reviewer' },
    ],
  });

  if (!transfer) throw new NotFoundError('RoomTransfer', 'id', transferId);
  return transfer;
};

const reviewTransfer = async (transferId, reviewData, adminId) => {
  const transfer = await getTransferById(transferId);

  if (transfer.status !== 'pending') {
    throw new ValidationError(`Transfer status is ${transfer.status}, cannot review`, 'status');
  }

  const newStatus = reviewData.status === 'approved' ? 'approved' : 'rejected';

  transfer.status = newStatus;
  transfer.reviewed_by = adminId;
  transfer.reviewed_at = new Date();
  transfer.admin_remarks = reviewData.admin_remarks;

  return transfer.save();
};

const completeTransfer = async (transferId) => {
  const transaction = await sequelize.transaction();

  try {
    const transfer = await RoomTransfer.findByPk(transferId, { transaction });
    if (!transfer) throw new NotFoundError('RoomTransfer', 'id', transferId);
    if (transfer.status !== 'approved') {
      throw new ValidationError(`Transfer status is ${transfer.status}, cannot complete`, 'status');
    }

    // Determine target room (locked for update to prevent double-allocation)
    let targetRoom = null;
    if (transfer.to_room_id) {
      targetRoom = await findRoomWithType(transfer.to_room_id, transaction, true);
      if (!targetRoom) throw new NotFoundError('Room', 'id', transfer.to_room_id);
    }

    // Get allocation
    const allocation = await Allocation.findByPk(transfer.current_allocation_id, { transaction });
    if (!allocation) throw new NotFoundError('Allocation', 'id', transfer.current_allocation_id);

    const fromRoom = await findRoomWithType(transfer.from_room_id, transaction, true);
    if (!fromRoom) throw new NotFoundError('Room', 'id', transfer.from_room_id);

    // If no specific target room, find available room of same type (locked for update)
    if (!targetRoom && transfer.preferred_room_type_id) {
      const candidateRooms = await Room.findAll({
        where: {
          room_type_id: transfer.preferred_room_type_id,
          status: 'available',
          is_active: true,
        },
        include: [{ model: RoomType, as: 'roomType', attributes: ['id', 'name', 'capacity'] }],
        transaction,
        lock: { level: transaction.LOCK.UPDATE, of: Room },
        order: [['room_number', 'ASC']],
      });

      targetRoom = candidateRooms.find((room) => room.current_occupancy < getRoomCapacity(room));

      if (!targetRoom) {
        throw new ValidationError('No available rooms matching preferences', 'preferred_room_type_id');
      }
    }

    if (!targetRoom) {
      throw new ValidationError('No target room specified or found', 'to_room_id');
    }
    // Capacity check immediately before increment, inside the locked transaction
    ensureRoomHasCapacity(targetRoom);

    // Create a new allocation for the destination room and mark the old one transferred,
    // so "GET my allocation" (status: 'active') returns the new destination allocation.
    const newAllocation = await Allocation.create({
      student_id: allocation.student_id,
      room_id: targetRoom.id,
      bed_number: transfer.to_room_id ? null : allocation.bed_number,
      academic_year: allocation.academic_year,
      semester: allocation.semester,
      allocated_by: allocation.allocated_by,
      allocation_date: new Date(),
      status: 'active',
    }, { transaction });

    // Mark the original/source allocation as transferred and close it out
    allocation.status = 'transferred';
    allocation.actual_checkout_date = new Date();
    await allocation.save({ transaction });

    // Update room occupancies
    fromRoom.current_occupancy = Math.max(0, fromRoom.current_occupancy - 1);
    await syncRoomStatusWithOccupancy(fromRoom, transaction);

    targetRoom.current_occupancy += 1;
    await syncRoomStatusWithOccupancy(targetRoom, transaction);

    // Update transfer
    transfer.status = 'completed';
    transfer.to_room_id = targetRoom.id;
    transfer.transfer_date = new Date();
    await transfer.save({ transaction });

    await transaction.commit();
    return transfer;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
};

// ═════════════════════════════════════════════════════════════════════════════════
// DASHBOARD FUNCTIONS
// ═════════════════════════════════════════════════════════════════════════════════

const getAllocationDashboard = async () => {
  const totalAllocated = await Allocation.count({
    where: { status: 'active', is_active: true },
  });

  const pendingRequests = await AllocationRequest.count({
    where: { status: 'pending', is_active: true },
  });

  const pendingTransfers = await RoomTransfer.count({
    where: { status: 'pending', is_active: true },
  });

  const checkedOut = await Allocation.count({
    where: { status: 'checked_out', is_active: true },
  });

  const totalRequests = await AllocationRequest.count({
    where: { is_active: true },
  });

  return {
    totalAllocated,
    pendingRequests,
    pendingTransfers,
    checkedOut,
    totalRequests,
  };
};

module.exports = {
  getStudentIdByUserId,
  // Allocation Requests
  createAllocationRequest,
  getMyRequests,
  getAllRequests,
  getRequestById,
  reviewRequest,
  // Allocations
  allocateRoom,
  reserveRoomOnApproval,
  getAllAllocations,
  getAllocationById,
  getMyAllocation,
  checkout,
  // Room Transfers
  createTransferRequest,
  getAllTransfers,
  getTransferById,
  reviewTransfer,
  completeTransfer,
  // Dashboard
  getAllocationDashboard,
};
