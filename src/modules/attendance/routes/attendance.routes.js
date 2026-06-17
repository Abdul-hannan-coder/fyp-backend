const router = require('express').Router();
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const validate = require('../../../shared/middleware/validate');
const { uploadAttachment, handleMulterError } = require('../../../shared/middleware/upload');
const attendanceController = require('../controllers/attendance.controller');
const {
  markAttendanceValidation,
  requestLeaveValidation,
  reviewLeaveValidation,
  idValidation,
  queryFiltersValidation,
  dateRangeValidation,
  dateValidation,
} = require('../validations/attendance.validation');

// Student routes
router.get('/attendance/my',
  authenticate,
  queryFiltersValidation,
  validate,
  attendanceController.getMyAttendance
);

router.get('/attendance/my/summary',
  authenticate,
  attendanceController.getMyAttendanceSummary
);

router.post('/leave/requests',
  authenticate,
  uploadAttachment,
  handleMulterError,
  requestLeaveValidation,
  validate,
  attendanceController.requestLeave
);

router.get('/leave/requests/my',
  authenticate,
  queryFiltersValidation,
  validate,
  attendanceController.getMyLeaveRequests
);

router.patch('/leave/requests/:id/cancel',
  authenticate,
  idValidation,
  validate,
  attendanceController.cancelLeaveRequest
);

router.get('/leave/balance',
  authenticate,
  attendanceController.getLeaveBalance
);

// Admin / Warden routes
router.post('/admin/attendance/mark',
  authenticate,
  authorize('admin', 'warden'),
  markAttendanceValidation,
  validate,
  attendanceController.markAttendance
);

router.get('/admin/attendance',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  attendanceController.getAllAttendance
);

router.get('/admin/attendance/daily',
  authenticate,
  authorize('admin', 'warden'),
  dateValidation,
  validate,
  attendanceController.getDailyAttendance
);

router.get('/admin/attendance/export',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  attendanceController.exportAttendance
);

router.get('/admin/attendance/by-student/:id',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  validate,
  attendanceController.getAttendanceByStudent
);

router.get('/admin/leave/requests',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  attendanceController.getLeaveRequests
);

router.patch('/admin/leave/requests/:id',
  authenticate,
  authorize('admin', 'warden'),
  idValidation,
  reviewLeaveValidation,
  validate,
  attendanceController.reviewLeaveRequest
);

router.get('/admin/leave/report',
  authenticate,
  authorize('admin', 'warden'),
  queryFiltersValidation,
  validate,
  attendanceController.getLeaveReport
);

module.exports = router;
