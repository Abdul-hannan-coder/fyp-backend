const { Op } = require('sequelize');
const { Attendance, LeaveType, LeaveRequest } = require('../models');
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const ValidationError = require('../../../shared/errors/ValidationError');
const { uploadToCloudinary } = require('../../../shared/utils/cloudinary');
const ATTENDANCE_CONSTANTS = require('../constants/attendance.constants');

const studentInclude = {
  model: Student,
  as: 'student',
  attributes: ['id', 'student_id', 'user_id', 'department', 'year_of_study'],
  include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }],
};

const markerInclude = {
  model: User,
  as: 'marker',
  attributes: ['id', 'full_name', 'email'],
};

const approverInclude = {
  model: User,
  as: 'approver',
  attributes: ['id', 'full_name', 'email'],
};

const leaveTypeInclude = {
  model: LeaveType,
  as: 'leaveType',
  attributes: ['id', 'name', 'allowed_days', 'requires_attachment'],
};

const toDate = (value) => new Date(value);

const formatDate = (date) => date.toISOString().slice(0, 10);

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const getInclusiveDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff + 1;
};

const buildAttendanceWhere = (studentId, filters = {}) => {
  const where = { student_id: studentId };
  const currentYear = new Date().getFullYear();

  if (filters.status) where.status = filters.status;
  if (filters.start_date || filters.end_date) {
    where.attendance_date = {};
    if (filters.start_date) where.attendance_date[Op.gte] = filters.start_date;
    if (filters.end_date) where.attendance_date[Op.lte] = filters.end_date;
  }

  if (filters.year) {
    where.attendance_date = where.attendance_date || {};
    where.attendance_date[Op.gte] = `${filters.year}-01-01`;
    where.attendance_date[Op.lte] = `${filters.year}-12-31`;
  }

  if (filters.month && filters.year) {
    const month = String(filters.month).padStart(2, '0');
    where.attendance_date = {
      [Op.gte]: `${filters.year}-${month}-01`,
      [Op.lte]: `${filters.year}-${month}-31`,
    };
  } else if (filters.month) {
    const month = String(filters.month).padStart(2, '0');
    where.attendance_date = {
      [Op.gte]: `${currentYear}-${month}-01`,
      [Op.lte]: `${currentYear}-${month}-31`,
    };
  }

  return where;
};

const upsertAttendanceRecord = async (record, adminId = null) => {
  const where = {
    student_id: record.student_id,
    attendance_date: record.attendance_date,
  };

  const existing = await Attendance.findOne({ where });
  if (existing) {
    existing.status = record.status || existing.status;
    existing.check_in_time = record.check_in_time ?? existing.check_in_time;
    existing.check_out_time = record.check_out_time ?? existing.check_out_time;
    existing.location = record.location ?? existing.location;
    existing.notes = record.notes ?? existing.notes;
    existing.marked_by = adminId || record.marked_by || existing.marked_by;
    return existing.save();
  }

  return Attendance.create({
    ...record,
    marked_by: adminId || record.marked_by || null,
  });
};

const markAttendance = async (payload, adminId) => {
  const records = Array.isArray(payload.records)
    ? payload.records
    : [{
        student_id: payload.student_id,
        attendance_date: payload.attendance_date,
        status: payload.status,
        check_in_time: payload.check_in_time,
        check_out_time: payload.check_out_time,
        location: payload.location,
        notes: payload.notes,
      }];

  const saved = [];
  for (const record of records) {
    saved.push(await upsertAttendanceRecord(record, adminId));
  }

  return saved;
};

const getMyAttendance = async (studentId, filters = {}, page = 1, limit = 10) => {
  const where = buildAttendanceWhere(studentId, filters);
  const offset = (page - 1) * limit;

  const { count, rows } = await Attendance.findAndCountAll({
    where,
    include: [
      studentInclude,
      markerInclude,
    ],
    order: [['attendance_date', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    records: rows,
  };
};

const getAttendanceByStudent = async (studentId, filters = {}, page = 1, limit = 10) => {
  return getMyAttendance(studentId, filters, page, limit);
};

const getAttendanceSummary = async (studentId, year = ATTENDANCE_CONSTANTS.DEFAULT_YEAR) => {
  const baseWhere = {
    student_id: studentId,
    attendance_date: {
      [Op.gte]: `${year}-01-01`,
      [Op.lte]: `${year}-12-31`,
    },
  };

  const total = await Attendance.count({ where: baseWhere });
  const present = await Attendance.count({ where: { ...baseWhere, status: 'present' } });
  const absent = await Attendance.count({ where: { ...baseWhere, status: 'absent' } });
  const leave = await Attendance.count({ where: { ...baseWhere, status: 'leave' } });
  const medical = await Attendance.count({ where: { ...baseWhere, status: 'medical' } });

  return {
    year,
    total,
    present,
    absent,
    leave,
    medical,
    present_percentage: total ? Number(((present / total) * 100).toFixed(2)) : 0,
  };
};

const requestLeave = async (studentId, leaveData, file = null) => {
  const leaveType = await LeaveType.findByPk(leaveData.leave_type_id);
  if (!leaveType || !leaveType.is_active) {
    throw new NotFoundError('LeaveType', 'id', leaveData.leave_type_id);
  }

  if (leaveType.requires_attachment && !file) {
    throw new Error('Attachment is required for this leave type');
  }

  // Reject if it overlaps an existing pending/approved leave for this student
  const overlapping = await LeaveRequest.findOne({
    where: {
      student_id: studentId,
      status: { [Op.in]: ['pending', 'approved'] },
      start_date: { [Op.lte]: leaveData.end_date },
      end_date: { [Op.gte]: leaveData.start_date },
    },
  });
  if (overlapping) {
    throw new ValidationError('This leave request overlaps an existing pending or approved leave');
  }

  let attachmentUrl = null;
  if (file) {
    const uploaded = await uploadToCloudinary(file.buffer, file.originalname, 'attendance/leave-requests');
    attachmentUrl = uploaded.secure_url;
  }

  return LeaveRequest.create({
    student_id: studentId,
    leave_type_id: leaveData.leave_type_id,
    start_date: leaveData.start_date,
    end_date: leaveData.end_date,
    reason: leaveData.reason,
    attachment_url: attachmentUrl,
    status: 'pending',
  });
};

const getMyLeaveRequests = async (studentId, filters = {}, page = 1, limit = 10) => {
  const where = { student_id: studentId };
  if (filters.status) where.status = filters.status;

  const offset = (page - 1) * limit;
  const { count, rows } = await LeaveRequest.findAndCountAll({
    where,
    include: [
      leaveTypeInclude,
      approverInclude,
    ],
    order: [['created_at', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    requests: rows,
  };
};

const getLeaveRequests = async (filters = {}, page = 1, limit = 10) => {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.student_id) where.student_id = filters.student_id;
  if (filters.leave_type_id) where.leave_type_id = filters.leave_type_id;
  if (filters.start_date || filters.end_date) {
    where.start_date = {};
    if (filters.start_date) where.start_date[Op.gte] = filters.start_date;
    if (filters.end_date) where.start_date[Op.lte] = filters.end_date;
  }

  const offset = (page - 1) * limit;
  const { count, rows } = await LeaveRequest.findAndCountAll({
    where,
    include: [
      studentInclude,
      leaveTypeInclude,
      approverInclude,
    ],
    order: [['created_at', 'DESC']],
    offset,
    limit,
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    requests: rows,
  };
};

const getLeaveRequestById = async (leaveRequestId) => {
  const request = await LeaveRequest.findByPk(leaveRequestId, {
    include: [
      studentInclude,
      leaveTypeInclude,
      approverInclude,
    ],
  });

  if (!request) throw new NotFoundError('LeaveRequest', 'id', leaveRequestId);
  return request;
};

const cancelLeaveRequest = async (leaveRequestId, studentId) => {
  const request = await getLeaveRequestById(leaveRequestId);
  if (request.student_id !== studentId) {
    throw new Error('You are not allowed to cancel this leave request');
  }
  if (request.status !== 'pending') {
    throw new Error('Only pending leave requests can be cancelled');
  }

  request.status = 'cancelled';
  return request.save();
};

const getLeaveBalance = async (studentId) => {
  const types = await LeaveType.findAll({ where: { is_active: true } });
  const currentYear = new Date().getFullYear();
  const balances = [];

  for (const type of types) {
    const approvedRequests = await LeaveRequest.findAll({
      where: {
        student_id: studentId,
        leave_type_id: type.id,
        status: 'approved',
        start_date: { [Op.gte]: `${currentYear}-01-01` },
      },
    });

    const usedDays = approvedRequests.reduce((total, request) => {
      const requestStart = request.start_date;
      const requestEnd = request.end_date;
      return total + getInclusiveDays(requestStart, requestEnd);
    }, 0);

    balances.push({
      leave_type_id: type.id,
      leave_type: type.name,
      allowed_days: type.allowed_days,
      used_days: usedDays,
      remaining_days: Math.max(type.allowed_days - usedDays, 0),
    });
  }

  return balances;
};

const approveLeave = async (leaveRequestId, adminId, status, remarks = '') => {
  const request = await getLeaveRequestById(leaveRequestId);
  if (request.status !== 'pending') {
    throw new Error('Only pending leave requests can be reviewed');
  }

  request.status = status;
  request.approved_by = adminId;
  request.admin_remarks = remarks;
  request.reviewed_at = new Date();
  await request.save();

  if (status === 'approved') {
    const current = new Date(request.start_date);
    const end = new Date(request.end_date);
    const records = [];

    while (current <= end) {
      records.push({
        student_id: request.student_id,
        attendance_date: formatDate(current),
        status: 'leave',
        notes: `Approved leave request ${request.id}`,
        marked_by: adminId,
      });
      current.setDate(current.getDate() + 1);
    }

    for (const record of records) {
      await upsertAttendanceRecord(record, adminId);
    }
  }

  return request;
};

const getDailyAttendance = async (date) => {
  const records = await Attendance.findAll({
    where: { attendance_date: date },
    include: [
      studentInclude,
      markerInclude,
    ],
    order: [['created_at', 'DESC']],
  });

  return records;
};

const generateAttendanceReport = async (filters = {}) => {
  const where = {};
  if (filters.start_date || filters.end_date) {
    where.attendance_date = {};
    if (filters.start_date) where.attendance_date[Op.gte] = filters.start_date;
    if (filters.end_date) where.attendance_date[Op.lte] = filters.end_date;
  }
  if (filters.student_id) where.student_id = filters.student_id;

  const attendance = await Attendance.findAll({ where });
  const leaveRequests = await LeaveRequest.findAll({
    where: filters.student_id ? { student_id: filters.student_id } : {},
    include: [{ model: LeaveType, as: 'leaveType', attributes: ['id', 'name'] }],
  });

  const totals = attendance.reduce((acc, record) => {
    acc[record.status] = (acc[record.status] || 0) + 1;
    return acc;
  }, {});

  return {
    filters,
    attendance_total: attendance.length,
    attendance_by_status: totals,
    leave_requests_total: leaveRequests.length,
    leave_by_status: leaveRequests.reduce((acc, request) => {
      acc[request.status] = (acc[request.status] || 0) + 1;
      return acc;
    }, {}),
  };
};

module.exports = {
  markAttendance,
  getMyAttendance,
  getAttendanceByStudent,
  getAttendanceSummary,
  requestLeave,
  getMyLeaveRequests,
  getLeaveRequests,
  getLeaveRequestById,
  cancelLeaveRequest,
  getLeaveBalance,
  approveLeave,
  getDailyAttendance,
  generateAttendanceReport,
};
