const supportService = require('../services/support.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const createTicket = async (req, res) => {
  try {
    const ticket = await supportService.createTicket(req.user.student_id, req.body, req.file);
    return successResponse(res, ticket, 'Ticket created successfully', 201);
  } catch (err) {
    console.error('[createTicket] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMyTickets = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const filters = {
      status: req.query.status,
      category: req.query.category,
    };
    const result = await supportService.getMyTickets(req.user.student_id, filters, page, limit);
    return successResponse(res, result, 'Tickets retrieved successfully');
  } catch (err) {
    console.error('[getMyTickets] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getAllTickets = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const filters = {
      status: req.query.status,
      category: req.query.category,
      priority: req.query.priority,
    };
    const result = await supportService.getAllTickets(filters, page, limit);
    return successResponse(res, result, 'Tickets retrieved successfully');
  } catch (err) {
    console.error('[getAllTickets] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getTicketById = async (req, res) => {
  try {
    const ticket = await supportService.getTicketById(req.params.id, req.user);
    return successResponse(res, ticket, 'Ticket retrieved successfully');
  } catch (err) {
    console.error('[getTicketById] Error:', err.message);
    return errorResponse(res, err);
  }
};

const updateStatus = async (req, res) => {
  try {
    const ticket = await supportService.updateTicketStatus(
      req.params.id,
      req.body.status,
      req.user.id,
      req.body.admin_remarks || ''
    );
    return successResponse(res, ticket, 'Ticket status updated successfully');
  } catch (err) {
    console.error('[updateStatus] Error:', err.message);
    return errorResponse(res, err);
  }
};

const assignTicket = async (req, res) => {
  try {
    const ticket = await supportService.assignTicket(req.params.id, req.user.id);
    return successResponse(res, ticket, 'Ticket assigned successfully');
  } catch (err) {
    console.error('[assignTicket] Error:', err.message);
    return errorResponse(res, err);
  }
};

const addComment = async (req, res) => {
  try {
    const comment = await supportService.addComment(
      req.params.id,
      req.user.id,
      req.body.comment,
      req.file,
      req.user
    );
    return successResponse(res, comment, 'Comment added successfully', 201);
  } catch (err) {
    console.error('[addComment] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getComments = async (req, res) => {
  try {
    const comments = await supportService.getTicketComments(req.params.id, req.user);
    return successResponse(res, comments, 'Comments retrieved successfully');
  } catch (err) {
    console.error('[getComments] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getDashboard = async (req, res) => {
  try {
    const stats = await supportService.getTicketStats();
    return successResponse(res, stats, 'Dashboard data retrieved successfully');
  } catch (err) {
    console.error('[getDashboard] Error:', err.message);
    return errorResponse(res, err);
  }
};

module.exports = {
  createTicket,
  getMyTickets,
  getAllTickets,
  getTicketById,
  updateStatus,
  assignTicket,
  addComment,
  getComments,
  getDashboard,
};
