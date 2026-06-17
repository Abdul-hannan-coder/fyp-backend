const { body, param, query } = require('express-validator');
const { ATTENDANCE_STATUSES, LEAVE_REQUEST_STATUSES } = require('../constants/attendance.constants');

const idValidation = [
  param('id').isUUID().withMessage('Valid ID is required'),
];

const studentIdValidation = [
  param('studentId').isUUID().withMessage('Valid student ID is required'),
];

const markAttendanceValidation = [
  body('attendance_date').optional().isISO8601().withMessage('Valid attendance_date is required'),
  body('student_id').optional().isUUID().withMessage('Valid student_id is required'),
  body('records').optional().isArray({ min: 1 }).withMessage('records must be a non-empty array'),
  body('records.*.student_id').optional().isUUID().withMessage('Each record needs a valid student_id'),
  body('records.*.attendance_date').optional().isISO8601().withMessage('Each record needs a valid attendance_date'),
  body('records.*.status').optional().isIn(ATTENDANCE_STATUSES).withMessage('Invalid attendance status'),
  body('records.*.check_in_time').optional().isString(),
  body('records.*.check_out_time').optional().isString(),
  body('records.*.location').optional().isString(),
  body('records.*.notes').optional().isString(),
  body('status').optional().isIn(ATTENDANCE_STATUSES).withMessage('Invalid attendance status'),
  body('check_in_time').optional().isString(),
  body('check_out_time').optional().isString(),
  body('location').optional().isString(),
  body('notes').optional().isString(),
];

const requestLeaveValidation = [
  body('leave_type_id').isUUID().withMessage('Valid leave_type_id is required'),
  body('start_date').isISO8601().withMessage('Valid start_date is required'),
  body('end_date').isISO8601().withMessage('Valid end_date is required'),
  body('reason').isString().trim().isLength({ min: 5 }).withMessage('Reason is required'),
];

const reviewLeaveValidation = [
  body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected'),
  body('admin_remarks').optional().isString(),
];

const cancelLeaveValidation = [
  idValidation[0],
];

const queryFiltersValidation = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
  query('status').optional().isIn([...ATTENDANCE_STATUSES, ...LEAVE_REQUEST_STATUSES]).withMessage('Invalid status'),
  query('start_date').optional().isISO8601().withMessage('Valid start_date is required'),
  query('end_date').optional().isISO8601().withMessage('Valid end_date is required'),
  query('year').optional().isInt({ min: 2020, max: 2100 }).withMessage('year must be a valid year'),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('month must be between 1 and 12'),
];

const dateRangeValidation = [
  query('start_date').isISO8601().withMessage('Valid start_date is required'),
  query('end_date').isISO8601().withMessage('Valid end_date is required'),
];

const dateValidation = [
  query('date').isISO8601().withMessage('Valid date is required'),
];

module.exports = {
  idValidation,
  studentIdValidation,
  markAttendanceValidation,
  requestLeaveValidation,
  reviewLeaveValidation,
  cancelLeaveValidation,
  queryFiltersValidation,
  dateRangeValidation,
  dateValidation,
};
