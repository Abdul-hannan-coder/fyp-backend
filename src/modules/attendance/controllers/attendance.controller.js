const attendanceService = require('../services/attendance.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');

const markAttendance = async (req, res) => {
  try {
    const records = await attendanceService.markAttendance(req.body, req.user.id);
    return successResponse(res, records, 'Attendance marked successfully', 201);
  } catch (err) {
    console.error('[markAttendance] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to mark attendance');
  }
};

const getMyAttendance = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      status: req.query.status,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      year: req.query.year,
      month: req.query.month,
    };
    const result = await attendanceService.getMyAttendance(req.user.student_id, filters, page, limit);
    return successResponse(res, result, 'Attendance retrieved successfully');
  } catch (err) {
    console.error('[getMyAttendance] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch attendance');
  }
};

const getMyAttendanceSummary = async (req, res) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const summary = await attendanceService.getAttendanceSummary(req.user.student_id, year);
    return successResponse(res, summary, 'Attendance summary retrieved successfully');
  } catch (err) {
    console.error('[getMyAttendanceSummary] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch attendance summary');
  }
};

const requestLeave = async (req, res) => {
  try {
    const leave = await attendanceService.requestLeave(req.user.student_id, req.body, req.file);
    return successResponse(res, leave, 'Leave request submitted successfully', 201);
  } catch (err) {
    console.error('[requestLeave] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to submit leave request');
  }
};

const getMyLeaveRequests = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = { status: req.query.status };
    const result = await attendanceService.getMyLeaveRequests(req.user.student_id, filters, page, limit);
    return successResponse(res, result, 'Leave requests retrieved successfully');
  } catch (err) {
    console.error('[getMyLeaveRequests] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch leave requests');
  }
};

const cancelLeaveRequest = async (req, res) => {
  try {
    const leave = await attendanceService.cancelLeaveRequest(req.params.id, req.user.student_id);
    return successResponse(res, leave, 'Leave request cancelled successfully');
  } catch (err) {
    console.error('[cancelLeaveRequest] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to cancel leave request');
  }
};

const getLeaveBalance = async (req, res) => {
  try {
    const studentId = req.query.student_id || req.user.student_id;
    const balance = await attendanceService.getLeaveBalance(studentId);
    return successResponse(res, balance, 'Leave balance retrieved successfully');
  } catch (err) {
    console.error('[getLeaveBalance] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch leave balance');
  }
};

const getAllAttendance = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      status: req.query.status,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      year: req.query.year,
      month: req.query.month,
    };
    const result = await attendanceService.generateAttendanceReport(filters);
    result.page = page;
    result.limit = limit;
    return successResponse(res, result, 'Attendance report retrieved successfully');
  } catch (err) {
    console.error('[getAllAttendance] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch attendance report');
  }
};

const getAttendanceByStudent = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      status: req.query.status,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      year: req.query.year,
      month: req.query.month,
    };
    const result = await attendanceService.getAttendanceByStudent(req.params.id, filters, page, limit);
    return successResponse(res, result, 'Student attendance retrieved successfully');
  } catch (err) {
    console.error('[getAttendanceByStudent] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch student attendance');
  }
};

const getDailyAttendance = async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0, 10);
    const records = await attendanceService.getDailyAttendance(date);
    return successResponse(res, records, 'Daily attendance retrieved successfully');
  } catch (err) {
    console.error('[getDailyAttendance] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch daily attendance');
  }
};

const exportAttendance = async (req, res) => {
  try {
    const report = await attendanceService.generateAttendanceReport({
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      status: req.query.status,
      student_id: req.query.student_id,
    });
    return successResponse(res, report, 'Attendance export generated successfully');
  } catch (err) {
    console.error('[exportAttendance] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to export attendance');
  }
};

const getLeaveRequests = async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const filters = {
      status: req.query.status,
      student_id: req.query.student_id,
      leave_type_id: req.query.leave_type_id,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
    };
    const result = await attendanceService.getLeaveRequests(filters, page, limit);
    return successResponse(res, result, 'Leave requests retrieved successfully');
  } catch (err) {
    console.error('[getLeaveRequests] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch leave requests');
  }
};

const reviewLeaveRequest = async (req, res) => {
  try {
    const request = await attendanceService.approveLeave(
      req.params.id,
      req.user.id,
      req.body.status,
      req.body.admin_remarks || ''
    );
    return successResponse(res, request, 'Leave request reviewed successfully');
  } catch (err) {
    console.error('[reviewLeaveRequest] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to review leave request');
  }
};

const getLeaveReport = async (req, res) => {
  try {
    const report = await attendanceService.generateAttendanceReport({
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      student_id: req.query.student_id,
    });
    return successResponse(res, report, 'Leave report retrieved successfully');
  } catch (err) {
    console.error('[getLeaveReport] Error:', err.message);
    return errorResponse(res, err.message || 'Failed to fetch leave report');
  }
};

module.exports = {
  markAttendance,
  getMyAttendance,
  getMyAttendanceSummary,
  requestLeave,
  getMyLeaveRequests,
  cancelLeaveRequest,
  getLeaveBalance,
  getAllAttendance,
  getAttendanceByStudent,
  getDailyAttendance,
  exportAttendance,
  getLeaveRequests,
  reviewLeaveRequest,
  getLeaveReport,
};
