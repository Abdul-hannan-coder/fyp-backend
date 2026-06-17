const visitorService = require('../services/visitor.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const registerVisitor = async (req, res) => {
  try {
    const visitor = await visitorService.registerVisitor(req.user.student_id, req.body, req.user.id);
    return successResponse(res, visitor, 'Visitor registered successfully', 201);
  } catch (err) {
    console.error('[registerVisitor] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getMyVisitors = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const filters = {
      status: req.query.status,
      visit_date: req.query.visit_date,
    };
    const result = await visitorService.getMyVisitors(req.user.student_id, filters, page, limit);
    return successResponse(res, result, 'Visitors retrieved successfully');
  } catch (err) {
    console.error('[getMyVisitors] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getAllVisitors = async (req, res) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 10;
    const filters = {
      status: req.query.status,
      visit_date: req.query.visit_date,
    };
    const result = await visitorService.getAllVisitors(filters, page, limit);
    return successResponse(res, result, 'Visitors retrieved successfully');
  } catch (err) {
    console.error('[getAllVisitors] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getVisitorById = async (req, res) => {
  try {
    const visitor = await visitorService.getVisitorById(req.params.id);
    return successResponse(res, visitor, 'Visitor retrieved successfully');
  } catch (err) {
    console.error('[getVisitorById] Error:', err.message);
    return errorResponse(res, err);
  }
};

const checkoutVisitor = async (req, res) => {
  try {
    const visitor = await visitorService.checkoutVisitor(
      req.params.id,
      req.user.id,
      req.body.notes || ''
    );
    return successResponse(res, visitor, 'Visitor checked out successfully');
  } catch (err) {
    console.error('[checkoutVisitor] Error:', err.message);
    return errorResponse(res, err);
  }
};

const cancelVisit = async (req, res) => {
  try {
    const visitor = await visitorService.cancelVisit(
      req.params.id,
      req.user.id,
      req.body.reason || ''
    );
    return successResponse(res, visitor, 'Visit cancelled successfully');
  } catch (err) {
    console.error('[cancelVisit] Error:', err.message);
    return errorResponse(res, err);
  }
};

const updateVisitor = async (req, res) => {
  try {
    const visitor = await visitorService.updateVisitor(
      req.params.id,
      req.body,
      req.user.id
    );
    return successResponse(res, visitor, 'Visitor updated successfully');
  } catch (err) {
    console.error('[updateVisitor] Error:', err.message);
    return errorResponse(res, err);
  }
};

const getTodaysVisitors = async (req, res) => {
  try {
    const filters = { status: req.query.status };
    const visitors = await visitorService.getTodaysVisitors(filters);
    return successResponse(res, visitors, 'Today\'s visitors retrieved successfully');
  } catch (err) {
    console.error('[getTodaysVisitors] Error:', err.message);
    return errorResponse(res, err);
  }
};

const generateReport = async (req, res) => {
  try {
    const startDate = req.query.start_date;
    const endDate = req.query.end_date;

    if (!startDate || !endDate) {
      return errorResponse(res, 'Start date and end date required', 400);
    }

    const report = await visitorService.generateVisitorReport(startDate, endDate);
    return successResponse(res, report, 'Report generated successfully');
  } catch (err) {
    console.error('[generateReport] Error:', err.message);
    return errorResponse(res, err);
  }
};

const deleteVisitor = async (req, res) => {
  try {
    await visitorService.deleteVisitor(req.params.id);
    return successResponse(res, {}, 'Visitor record deleted successfully');
  } catch (err) {
    console.error('[deleteVisitor] Error:', err.message);
    return errorResponse(res, err);
  }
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
  generateReport,
  deleteVisitor,
};
