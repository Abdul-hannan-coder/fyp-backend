const { body, param, query } = require('express-validator');

const validateListQuery = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1 }).toInt(),
];

const validateGenerateReport = [
  body('report_type').notEmpty().isIn(['occupancy','revenue','attendance','visitor','expense','staff','custom','overview']),
  body('filters').optional().isObject(),
];

const validateReportId = () => [param('reportId').isUUID(4)];

const validateDashboardType = () => [param('dashboardType').isIn(['occupancy','revenue','attendance','visitor','expense','overview'])];

const validateModuleName = () => [param('moduleName').isString().notEmpty()];

module.exports = {
  validateListQuery,
  validateGenerateReport,
  validateReportId,
  validateDashboardType,
  validateModuleName,
};
