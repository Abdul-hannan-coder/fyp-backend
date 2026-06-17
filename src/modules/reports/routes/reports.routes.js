const express = require('express');
const { validationResult } = require('express-validator');
const { authenticate, authorize } = require('../../../modules/auth/middleware/auth.middleware');
const reportsController = require('../controllers/reports.controller');
const reportsValidation = require('../validations/reports.validation');

const router = express.Router();

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation failed', data: errors.array() });
  next();
};

// ═══════════════════════════════════════════════════════════════════════
// REPORT ENDPOINTS: /api/v1/reports/*
// ═══════════════════════════════════════════════════════════════════════

// List all reports
router.get('/', authenticate, authorize('admin','warden'), reportsValidation.validateListQuery, handleValidationErrors, reportsController.listReports);

// Generate new report
router.post('/', authenticate, authorize('admin','warden'), reportsValidation.validateGenerateReport, handleValidationErrors, reportsController.generateReport);

// Get specific report
router.get('/:reportId', authenticate, authorize('admin','warden'), reportsValidation.validateReportId(), handleValidationErrors, reportsController.getReport);

// Delete report
router.delete('/:reportId', authenticate, authorize('admin','warden'), reportsValidation.validateReportId(), handleValidationErrors, reportsController.deleteReport);

// Export report (CSV/PDF)
router.post('/:reportId/export', authenticate, authorize('admin','warden'), reportsValidation.validateReportId(), handleValidationErrors, reportsController.exportReport);

// ═══════════════════════════════════════════════════════════════════════
// DASHBOARD ENDPOINTS: /api/v1/reports/dashboards/...
// (Note: Dashboards are mounted under reports for organizational simplicity)
// ═══════════════════════════════════════════════════════════════════════

// Get dashboard metrics for specific type
// Supports: occupancy, revenue, attendance, visitor, expense, overview
router.get('/dashboards/:dashboardType', authenticate, authorize('admin','warden'), reportsValidation.validateDashboardType(), handleValidationErrors, reportsController.getDashboard);

// Get KPI metrics for specific module
router.get('/dashboards/kpi/:moduleName', authenticate, authorize('admin','warden'), reportsValidation.validateModuleName(), handleValidationErrors, reportsController.getKPIs);

module.exports = router;
