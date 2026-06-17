const { SupportTicket, TicketComment } = require('../models');
const { Student } = require('../../student/models');
const { User } = require('../../auth/models');
const SUPPORT_CONSTANTS = require('../constants/support.constants');
const NotFoundError = require('../../../shared/errors/NotFoundError');
const AppError = require('../../../shared/errors/AppError');
const { uploadToCloudinary } = require('../../../shared/utils/cloudinary');

// Ensure a student can only access their own tickets. Admins/wardens bypass.
const assertTicketAccess = (ticket, user) => {
  if (!user || !user.role || user.role.name !== 'student') return;
  if (!user.student_id || ticket.student_id !== user.student_id) {
    throw new AppError('You do not have permission to access this ticket', 403, 'FORBIDDEN');
  }
};

const studentInclude = {
  model: Student,
  as: 'student',
  attributes: ['id', 'student_id', 'user_id', 'department', 'year_of_study'],
  include: [{ model: User, as: 'user', attributes: ['id', 'full_name', 'email'] }],
};

const commentUserInclude = {
  model: User,
  as: 'user',
  attributes: ['id', 'full_name', 'email'],
};

const createTicket = async (studentId, ticketData, file = null) => {
  let attachmentUrl = null;

  // If file is provided, upload to Cloudinary
  if (file) {
    try {
      const cloudinaryResult = await uploadToCloudinary(file.buffer, file.originalname, 'support/tickets');
      attachmentUrl = cloudinaryResult.secure_url;
    } catch (error) {
      throw new Error(`Failed to upload attachment: ${error.message}`);
    }
  }

  const ticket = await SupportTicket.create({
    ...ticketData,
    student_id: studentId,
    attachments: attachmentUrl ? [attachmentUrl] : null,
  });
  return ticket;
};

const getMyTickets = async (studentId, filters = {}, page = 1, limit = 10) => {
  const where = { student_id: studentId };
  if (filters.status) where.status = filters.status;
  if (filters.category) where.category = filters.category;

  const offset = (page - 1) * limit;
  const { count, rows: tickets } = await SupportTicket.findAndCountAll({
    where,
    include: [
      { model: TicketComment, as: 'comments', include: [commentUserInclude] },
    ],
    offset,
    limit,
    order: [['created_at', 'DESC']],
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    tickets,
  };
};

const getAllTickets = async (filters = {}, page = 1, limit = 10) => {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.category) where.category = filters.category;
  if (filters.priority) where.priority = filters.priority;

  const offset = (page - 1) * limit;
  const { count, rows: tickets } = await SupportTicket.findAndCountAll({
    where,
    include: [
      studentInclude,
      { model: TicketComment, as: 'comments' },
    ],
    offset,
    limit,
    order: [['updated_at', 'DESC']],
  });

  return {
    total: count,
    page,
    limit,
    pages: Math.ceil(count / limit),
    tickets,
  };
};

const getTicketById = async (ticketId, user = null) => {
  const ticket = await SupportTicket.findByPk(ticketId, {
    include: [
      studentInclude,
      { model: TicketComment, as: 'comments', include: [commentUserInclude] },
    ],
  });
  if (!ticket) throw new NotFoundError('Ticket', 'id', ticketId);
  assertTicketAccess(ticket, user);
  return ticket;
};

const updateTicketStatus = async (ticketId, newStatus, adminId, remarks = '') => {
  const ticket = await getTicketById(ticketId);
  ticket.status = newStatus;
  ticket.admin_id = adminId;
  if (remarks) ticket.admin_remarks = remarks;
  if (newStatus === 'resolved') {
    ticket.resolved_at = new Date();
  }
  return ticket.save();
};

const assignTicket = async (ticketId, adminId) => {
  const ticket = await getTicketById(ticketId);
  ticket.admin_id = adminId;
  ticket.status = 'in_progress';
  return ticket.save();
};

const addComment = async (ticketId, userId, commentText, file = null, user = null) => {
  const ticket = await getTicketById(ticketId, user);
  let attachmentUrl = null;

  // If file is provided, upload to Cloudinary
  if (file) {
    try {
      const cloudinaryResult = await uploadToCloudinary(file.buffer, file.originalname, 'support/comments');
      attachmentUrl = cloudinaryResult.secure_url;
    } catch (error) {
      throw new Error(`Failed to upload attachment: ${error.message}`);
    }
  }

  const comment = await TicketComment.create({
    ticket_id: ticketId,
    user_id: userId,
    comment: commentText,
    attachment_url: attachmentUrl,
  });
  return comment;
};

const getTicketComments = async (ticketId, user = null) => {
  // Loads the ticket first to enforce ownership for students.
  await getTicketById(ticketId, user);
  const comments = await TicketComment.findAll({
    where: { ticket_id: ticketId },
    include: [commentUserInclude],
    order: [['created_at', 'ASC']],
  });
  return comments;
};

const getTicketStats = async () => {
  const stats = {
    total: await SupportTicket.count(),
    open: await SupportTicket.count({ where: { status: 'open' } }),
    in_progress: await SupportTicket.count({ where: { status: 'in_progress' } }),
    resolved: await SupportTicket.count({ where: { status: 'resolved' } }),
    closed: await SupportTicket.count({ where: { status: 'closed' } }),
    by_category: {},
    by_priority: {},
  };

  for (const cat of SUPPORT_CONSTANTS.CATEGORIES) {
    stats.by_category[cat] = await SupportTicket.count({ where: { category: cat } });
  }
  for (const pri of SUPPORT_CONSTANTS.PRIORITIES) {
    stats.by_priority[pri] = await SupportTicket.count({ where: { priority: pri } });
  }

  return stats;
};

module.exports = {
  createTicket,
  getMyTickets,
  getAllTickets,
  getTicketById,
  updateTicketStatus,
  assignTicket,
  addComment,
  getTicketComments,
  getTicketStats,
};
