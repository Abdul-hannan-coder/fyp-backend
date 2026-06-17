/**
 * Staff Module Validations
 */

const { body, param, query } = require('express-validator');

const validateStaffRoleId = () => param('roleId').isUUID().withMessage('Invalid staff role ID');
const validateStaffId = () => param('staffId').isUUID().withMessage('Invalid staff ID');
const validateDutyId = () => param('dutyId').isUUID().withMessage('Invalid duty ID');
const validateScheduleId = () => param('scheduleId').isUUID().withMessage('Invalid schedule ID');

const validateCreateStaffRole = [
  body('name').trim().notEmpty().withMessage('Role name is required').isLength({ min: 2, max: 100 }).withMessage('Role name must be 2-100 characters'),
  body('description').optional().trim(),
  body('permissions').optional().isArray().withMessage('Permissions must be an array'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
];

const validateUpdateStaffRole = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Role name must be 2-100 characters'),
  body('description').optional().trim(),
  body('permissions').optional().isArray().withMessage('Permissions must be an array'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
];

const validateCreateStaff = [
  body('user_id').isUUID().withMessage('Valid user ID is required'),
  body('staff_role_id').isUUID().withMessage('Valid staff role ID is required'),
  body('phone').optional().trim().isLength({ min: 7, max: 20 }).withMessage('Phone must be 7-20 characters'),
  body('assigned_floor_id').optional().isUUID().withMessage('Invalid floor ID'),
  body('assigned_block_id').optional().isUUID().withMessage('Invalid block ID'),
  body('employment_date').optional().isISO8601().withMessage('Invalid employment date'),
  body('employment_status').optional().isIn(['active', 'inactive', 'on_leave', 'terminated']).withMessage('Invalid employment status'),
  body('salary_grade').optional().trim().isLength({ max: 50 }).withMessage('Salary grade max 50 characters'),
  body('bio').optional().trim(),
  body('profile_photo_url').optional().trim().isURL().withMessage('Invalid photo URL'),
];

const validateUpdateStaff = [
  body('staff_role_id').optional().isUUID().withMessage('Invalid staff role ID'),
  body('phone').optional().trim().isLength({ min: 7, max: 20 }).withMessage('Phone must be 7-20 characters'),
  body('assigned_floor_id').optional().isUUID().withMessage('Invalid floor ID'),
  body('assigned_block_id').optional().isUUID().withMessage('Invalid block ID'),
  body('employment_date').optional().isISO8601().withMessage('Invalid employment date'),
  body('employment_status').optional().isIn(['active', 'inactive', 'on_leave', 'terminated']).withMessage('Invalid employment status'),
  body('salary_grade').optional().trim().isLength({ max: 50 }).withMessage('Salary grade max 50 characters'),
  body('bio').optional().trim(),
  body('profile_photo_url').optional().trim().isURL().withMessage('Invalid photo URL'),
];

const validateCreateDuty = [
  body('staff_id').isUUID().withMessage('Valid staff ID is required'),
  body('duty_type').isIn(['floor_patrol', 'visitor_management', 'maintenance_supervision', 'complaint_handling', 'general']).withMessage('Invalid duty type'),
  body('description').optional().trim(),
  body('end_date').optional().isISO8601().withMessage('Invalid end date'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid priority'),
  body('status').optional().isIn(['pending', 'assigned', 'in_progress', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('notes').optional().trim(),
];

const validateUpdateDuty = [
  body('duty_type').optional().isIn(['floor_patrol', 'visitor_management', 'maintenance_supervision', 'complaint_handling', 'general']).withMessage('Invalid duty type'),
  body('description').optional().trim(),
  body('end_date').optional().isISO8601().withMessage('Invalid end date'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'critical']).withMessage('Invalid priority'),
  body('status').optional().isIn(['pending', 'assigned', 'in_progress', 'completed', 'cancelled']).withMessage('Invalid status'),
  body('notes').optional().trim(),
];

const validateCreateSchedule = [
  body('staff_id').isUUID().withMessage('Valid staff ID is required'),
  body('day_of_week').isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']).withMessage('Invalid day of week'),
  body('shift_start').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('Invalid shift start time (HH:MM or HH:MM:SS)'),
  body('shift_end').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('Invalid shift end time (HH:MM or HH:MM:SS)'),
  body('shift_type').isIn(['morning', 'afternoon', 'evening', 'night', 'full_day']).withMessage('Invalid shift type'),
  body('is_off_day').optional().isBoolean().withMessage('is_off_day must be boolean'),
  body('effective_from').optional().isISO8601().withMessage('Invalid effective_from date'),
  body('effective_until').optional().isISO8601().withMessage('Invalid effective_until date'),
  body('notes').optional().trim(),
];

const validateUpdateSchedule = [
  body('shift_start').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('Invalid shift start time'),
  body('shift_end').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('Invalid shift end time'),
  body('shift_type').optional().isIn(['morning', 'afternoon', 'evening', 'night', 'full_day']).withMessage('Invalid shift type'),
  body('is_off_day').optional().isBoolean().withMessage('is_off_day must be boolean'),
  body('effective_from').optional().isISO8601().withMessage('Invalid effective_from date'),
  body('effective_until').optional().isISO8601().withMessage('Invalid effective_until date'),
  body('notes').optional().trim(),
];

const validateListQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be >= 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  query('status').optional().isIn(['active', 'inactive', 'on_leave', 'terminated']).withMessage('Invalid status filter'),
  query('search').optional().trim(),
];

module.exports = {
  validateStaffRoleId,
  validateStaffId,
  validateDutyId,
  validateScheduleId,
  validateCreateStaffRole,
  validateUpdateStaffRole,
  validateCreateStaff,
  validateUpdateStaff,
  validateCreateDuty,
  validateUpdateDuty,
  validateCreateSchedule,
  validateUpdateSchedule,
  validateListQuery,
};
