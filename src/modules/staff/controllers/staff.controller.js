/**
 * Staff Module Controllers
 */

const { getStaffService } = require('../services/staff.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');
const db = require('../../../models');

let staffService;

// Initialize service on first use
const initService = () => {
  if (!staffService) {
    staffService = getStaffService(db);
  }
  return staffService;
};

// ════════════════════════════════════════════════════════════
// STAFF ROLE CONTROLLERS
// ════════════════════════════════════════════════════════════

const listStaffRoles = async (req, res) => {
  try {
    const service = initService();
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await service.listStaffRoles(req.query, page, limit);
    return successResponse(res, result, 'Staff roles retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const createStaffRole = async (req, res) => {
  try {
    const service = initService();
    const role = await service.createStaffRole(req.body);
    return successResponse(res, role, 'Staff role created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getStaffRoleById = async (req, res) => {
  try {
    const service = initService();
    const role = await service.getStaffRoleById(req.params.roleId);
    return successResponse(res, role, 'Staff role retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const updateStaffRole = async (req, res) => {
  try {
    const service = initService();
    const role = await service.updateStaffRole(req.params.roleId, req.body);
    return successResponse(res, role, 'Staff role updated successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteStaffRole = async (req, res) => {
  try {
    const service = initService();
    await service.deleteStaffRole(req.params.roleId);
    return successResponse(res, { id: req.params.roleId }, 'Staff role deleted successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

// ════════════════════════════════════════════════════════════
// STAFF MEMBER CONTROLLERS
// ════════════════════════════════════════════════════════════

const listStaffMembers = async (req, res) => {
  try {
    const service = initService();
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await service.listStaffMembers(req.query, page, limit);
    return successResponse(res, result, 'Staff members retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const createStaffMember = async (req, res) => {
  try {
    const service = initService();
    const staff = await service.createStaffMember(req.body);
    return successResponse(res, staff, 'Staff member created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getStaffMemberById = async (req, res) => {
  try {
    const service = initService();
    const staff = await service.getStaffMemberById(req.params.staffId);
    return successResponse(res, staff, 'Staff member retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const updateStaffMember = async (req, res) => {
  try {
    const service = initService();
    const staff = await service.updateStaffMember(req.params.staffId, req.body);
    return successResponse(res, staff, 'Staff member updated successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteStaffMember = async (req, res) => {
  try {
    const service = initService();
    await service.deleteStaffMember(req.params.staffId);
    return successResponse(res, { id: req.params.staffId }, 'Staff member deleted successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

// ════════════════════════════════════════════════════════════
// STAFF DUTY CONTROLLERS
// ════════════════════════════════════════════════════════════

const listDuties = async (req, res) => {
  try {
    const service = initService();
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await service.listDuties(req.query, page, limit);
    return successResponse(res, result, 'Duties retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const createDuty = async (req, res) => {
  try {
    const service = initService();
    const duty = await service.createDuty(req.body);
    return successResponse(res, duty, 'Duty created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getDutyById = async (req, res) => {
  try {
    const service = initService();
    const duty = await service.getDutyById(req.params.dutyId);
    return successResponse(res, duty, 'Duty retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const updateDuty = async (req, res) => {
  try {
    const service = initService();
    const duty = await service.updateDuty(req.params.dutyId, req.body);
    return successResponse(res, duty, 'Duty updated successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteDuty = async (req, res) => {
  try {
    const service = initService();
    await service.deleteDuty(req.params.dutyId);
    return successResponse(res, { id: req.params.dutyId }, 'Duty deleted successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

// ════════════════════════════════════════════════════════════
// STAFF SCHEDULE CONTROLLERS
// ════════════════════════════════════════════════════════════

const listSchedules = async (req, res) => {
  try {
    const service = initService();
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await service.listSchedules(req.query, page, limit);
    return successResponse(res, result, 'Schedules retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const createSchedule = async (req, res) => {
  try {
    const service = initService();
    const schedule = await service.createSchedule(req.body);
    return successResponse(res, schedule, 'Schedule created successfully', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getScheduleById = async (req, res) => {
  try {
    const service = initService();
    const schedule = await service.getScheduleById(req.params.scheduleId);
    return successResponse(res, schedule, 'Schedule retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const updateSchedule = async (req, res) => {
  try {
    const service = initService();
    const schedule = await service.updateSchedule(req.params.scheduleId, req.body);
    return successResponse(res, schedule, 'Schedule updated successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteSchedule = async (req, res) => {
  try {
    const service = initService();
    await service.deleteSchedule(req.params.scheduleId);
    return successResponse(res, { id: req.params.scheduleId }, 'Schedule deleted successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

module.exports = {
  // Roles
  listStaffRoles,
  createStaffRole,
  getStaffRoleById,
  updateStaffRole,
  deleteStaffRole,
  // Staff
  listStaffMembers,
  createStaffMember,
  getStaffMemberById,
  updateStaffMember,
  deleteStaffMember,
  // Duties
  listDuties,
  createDuty,
  getDutyById,
  updateDuty,
  deleteDuty,
  // Schedules
  listSchedules,
  createSchedule,
  getScheduleById,
  updateSchedule,
  deleteSchedule,
};
