/**
 * Staff Module Routes
 */

const express = require('express');
const { validationResult } = require('express-validator');
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const staffController = require('../controllers/staff.controller');
const staffValidations = require('../validations/staff.validation');

const router = express.Router();

// Middleware to check validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Validation failed', data: errors.array() });
  }
  next();
};

// ════════════════════════════════════════════════════════════
// STAFF ROLES - Admin Only
// ════════════════════════════════════════════════════════════

router.get(
  '/staff-roles',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateListQuery,
  handleValidationErrors,
  staffController.listStaffRoles
);

router.post(
  '/staff-roles',
  authenticate,
  authorize('admin'),
  staffValidations.validateCreateStaffRole,
  handleValidationErrors,
  staffController.createStaffRole
);

router.get(
  '/staff-roles/:roleId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateStaffRoleId(),
  handleValidationErrors,
  staffController.getStaffRoleById
);

router.put(
  '/staff-roles/:roleId',
  authenticate,
  authorize('admin'),
  staffValidations.validateStaffRoleId(),
  staffValidations.validateUpdateStaffRole,
  handleValidationErrors,
  staffController.updateStaffRole
);

router.delete(
  '/staff-roles/:roleId',
  authenticate,
  authorize('admin'),
  staffValidations.validateStaffRoleId(),
  handleValidationErrors,
  staffController.deleteStaffRole
);

// ════════════════════════════════════════════════════════════
// STAFF MEMBERS
// ════════════════════════════════════════════════════════════

router.get(
  '/staff',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateListQuery,
  handleValidationErrors,
  staffController.listStaffMembers
);

router.post(
  '/staff',
  authenticate,
  authorize('admin'),
  staffValidations.validateCreateStaff,
  handleValidationErrors,
  staffController.createStaffMember
);

router.get(
  '/staff/:staffId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateStaffId(),
  handleValidationErrors,
  staffController.getStaffMemberById
);

router.put(
  '/staff/:staffId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateStaffId(),
  staffValidations.validateUpdateStaff,
  handleValidationErrors,
  staffController.updateStaffMember
);

router.delete(
  '/staff/:staffId',
  authenticate,
  authorize('admin'),
  staffValidations.validateStaffId(),
  handleValidationErrors,
  staffController.deleteStaffMember
);

// ════════════════════════════════════════════════════════════
// STAFF DUTIES
// ════════════════════════════════════════════════════════════

router.get(
  '/staff-duties',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateListQuery,
  handleValidationErrors,
  staffController.listDuties
);

router.post(
  '/staff-duties',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateCreateDuty,
  handleValidationErrors,
  staffController.createDuty
);

router.get(
  '/staff-duties/:dutyId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateDutyId(),
  handleValidationErrors,
  staffController.getDutyById
);

router.put(
  '/staff-duties/:dutyId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateDutyId(),
  staffValidations.validateUpdateDuty,
  handleValidationErrors,
  staffController.updateDuty
);

router.delete(
  '/staff-duties/:dutyId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateDutyId(),
  handleValidationErrors,
  staffController.deleteDuty
);

// ════════════════════════════════════════════════════════════
// STAFF SCHEDULES
// ════════════════════════════════════════════════════════════

router.get(
  '/staff-schedules',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateListQuery,
  handleValidationErrors,
  staffController.listSchedules
);

router.post(
  '/staff-schedules',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateCreateSchedule,
  handleValidationErrors,
  staffController.createSchedule
);

router.get(
  '/staff-schedules/:scheduleId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateScheduleId(),
  handleValidationErrors,
  staffController.getScheduleById
);

router.put(
  '/staff-schedules/:scheduleId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateScheduleId(),
  staffValidations.validateUpdateSchedule,
  handleValidationErrors,
  staffController.updateSchedule
);

router.delete(
  '/staff-schedules/:scheduleId',
  authenticate,
  authorize('admin', 'warden'),
  staffValidations.validateScheduleId(),
  handleValidationErrors,
  staffController.deleteSchedule
);

module.exports = router;
