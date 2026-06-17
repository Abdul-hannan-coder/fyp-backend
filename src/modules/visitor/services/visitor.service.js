const { Visitor, VisitorLog } = require('../models');
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const VISITOR_CONSTANTS = require('../constants/visitor.constants');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const logger = require('../../../shared/utils/logger');

const studentInclude = {
  model: Student,
  as: 'student',
  attributes: ['id', 'student_id', 'user_id', 'department', 'year_of_study'],
  include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }],
};

const visitorLogInclude = {
  model: VisitorLog,
  as: 'logs',
  include: [{ model: User, as: 'performedBy', attributes: ['id', 'full_name', 'email'] }],
};

const registerVisitor = async (studentId, visitorData, userId) => {
  try {
    const checkInTime = new Date().toTimeString().split(' ')[0];
    const visitor = await Visitor.create({
      ...visitorData,
      student_id: studentId,
      status: 'checked_in',
      check_in_time: checkInTime,
    });

    // Log the check-in action
    await VisitorLog.create({
      visitor_id: visitor.id,
      action: 'check_in',
      performed_by: userId,
      description: 'Visitor checked in',
    });

    logger.info('VISITOR', 'Visitor registered', { visitorId: visitor.id, studentId });
    return visitor;
  } catch (error) {
    logger.error('VISITOR', 'Failed to register visitor', { error: error.message });
    throw error;
  }
};

const getMyVisitors = async (studentId, filters = {}, page = 1, limit = 10) => {
  const where = { student_id: studentId };
  if (filters.status) where.status = filters.status;
  if (filters.visit_date) where.visit_date = filters.visit_date;

  const offset = (page - 1) * limit;
  const { count, rows: visitors } = await Visitor.findAndCountAll({
    where,
    include: [
      visitorLogInclude,
    ],
    offset,
    limit,
    order: [['visit_date', 'DESC'], ['check_in_time', 'DESC']],
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    visitors,
  };
};

const getAllVisitors = async (filters = {}, page = 1, limit = 10) => {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.visit_date) where.visit_date = filters.visit_date;

  const offset = (page - 1) * limit;
  const { count, rows: visitors } = await Visitor.findAndCountAll({
    where,
    include: [
      studentInclude,
      visitorLogInclude,
    ],
    offset,
    limit,
    order: [['visit_date', 'DESC'], ['check_in_time', 'DESC']],
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    visitors,
  };
};

const getVisitorById = async (visitorId) => {
  const visitor = await Visitor.findByPk(visitorId, {
    include: [
      studentInclude,
      visitorLogInclude,
    ],
  });
  if (!visitor) throw new NotFoundError('Visitor', 'id', visitorId);
  return visitor;
};

const checkoutVisitor = async (visitorId, userId, notes = '') => {
  const visitor = await getVisitorById(visitorId);
  
  if (visitor.status === 'checked_out') {
    throw new Error('Visitor already checked out');
  }
  if (visitor.status === 'cancelled') {
    throw new Error('Cannot check out a cancelled visit');
  }

  const checkoutTime = new Date().toTimeString().split(' ')[0];
  visitor.check_out_time = checkoutTime;
  visitor.status = 'checked_out';
  visitor.documented_by = userId;
  await visitor.save();

  // Log the checkout action
  await VisitorLog.create({
    visitor_id: visitorId,
    action: 'check_out',
    performed_by: userId,
    description: notes || 'Visitor checked out',
  });

  logger.info('VISITOR', 'Visitor checked out', { visitorId, userId });
  return visitor;
};

const cancelVisit = async (visitorId, userId, reason = '') => {
  const visitor = await getVisitorById(visitorId);

  if (visitor.status === 'cancelled') {
    throw new Error('Visit already cancelled');
  }

  visitor.status = 'cancelled';
  await visitor.save();

  // Log the cancellation
  await VisitorLog.create({
    visitor_id: visitorId,
    action: 'cancelled',
    performed_by: userId,
    description: reason || 'Visit cancelled',
  });

  logger.info('VISITOR', 'Visit cancelled', { visitorId, userId });
  return visitor;
};

const updateVisitor = async (visitorId, updateData, userId) => {
  const visitor = await getVisitorById(visitorId);

  const updates = {};
  if (updateData.name) updates.name = updateData.name;
  if (updateData.phone) updates.phone = updateData.phone;
  if (updateData.email) updates.email = updateData.email;
  if (updateData.purpose) updates.purpose = updateData.purpose;
  if (updateData.room_number) updates.room_number = updateData.room_number;
  if (updateData.notes) updates.notes = updateData.notes;

  await visitor.update(updates);

  // Log the update
  await VisitorLog.create({
    visitor_id: visitorId,
    action: 'updated',
    performed_by: userId,
    description: `Updated: ${Object.keys(updates).join(', ')}`,
  });

  logger.info('VISITOR', 'Visitor updated', { visitorId, userId });
  return visitor;
};

const getTodaysVisitors = async (filters = {}) => {
  const today = new Date().toISOString().split('T')[0];
  const where = { visit_date: today };
  if (filters.status) where.status = filters.status;

  const visitors = await Visitor.findAll({
    where,
    include: [
      studentInclude,
    ],
    order: [['check_in_time', 'DESC']],
  });

  return visitors;
};

const generateVisitorReport = async (startDate, endDate) => {
  const where = {
    visit_date: {
      [require('sequelize').Op.between]: [startDate, endDate],
    },
  };

  const stats = {
    total_visitors: await Visitor.count({ where }),
    checked_in: await Visitor.count({ where: { ...where, status: 'checked_in' } }),
    checked_out: await Visitor.count({ where: { ...where, status: 'checked_out' } }),
    cancelled: await Visitor.count({ where: { ...where, status: 'cancelled' } }),
    by_date: {},
  };

  // Get daily breakdown
  const dailyData = await Visitor.findAll({
    attributes: [
      'visit_date',
      [require('sequelize').fn('count', require('sequelize').col('id')), 'count'],
    ],
    where,
    group: ['visit_date'],
    raw: true,
  });

  dailyData.forEach(row => {
    stats.by_date[row.visit_date] = parseInt(row.count);
  });

  logger.info('VISITOR', 'Report generated', { startDate, endDate, total: stats.total_visitors });
  return stats;
};

const deleteVisitor = async (visitorId) => {
  const visitor = await getVisitorById(visitorId);
  await visitor.destroy();
  logger.info('VISITOR', 'Visitor record deleted', { visitorId });
  return { success: true };
};

module.exports = {
  registerVisitor,
  getMyVisitors,
  getAllVisitors,
  getVisitorById,
  checkoutVisitor,
  cancelVisit,
  updateVisitor,
  getTodaysVisitors,
  generateVisitorReport,
  deleteVisitor,
};
