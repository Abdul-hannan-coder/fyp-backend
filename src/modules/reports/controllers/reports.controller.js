const { getReportsService } = require('../services/reports.service');
const { successResponse, errorResponse } = require('../../../shared/utils/response');
const db = require('../../../models');

let reportsService;
const initService = () => {
  if (!reportsService) reportsService = getReportsService(db);
  return reportsService;
};

const listReports = async (req, res) => {
  try {
    const service = initService();
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '10', 10);
    const result = await service.listReports(req.query, page, limit);
    return successResponse(res, result, 'Reports retrieved successfully');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const generateReport = async (req, res) => {
  try {
    const service = initService();
    const reportType = req.body.report_type;
    const filters = req.body.filters || {};
    const report = await service.generateCustomReport(reportType, filters, req.user ? req.user.id : null);
    return successResponse(res, report, 'Report generated', 201);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getReport = async (req, res) => {
  try {
    const service = initService();
    const report = await service.getReportById(req.params.reportId);
    return successResponse(res, report, 'Report retrieved');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const deleteReport = async (req, res) => {
  try {
    const service = initService();
    await service.deleteReport(req.params.reportId);
    return successResponse(res, { id: req.params.reportId }, 'Report deleted');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const exportReport = async (req, res) => {
  try {
    const service = initService();
    const format = req.query.format || 'csv';
    if (format === 'pdf') {
      const buf = await service.exportReportAsPDF(req.params.reportId);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="report-${req.params.reportId}.pdf"`);
      return res.send(buf);
    }
    const csv = await service.exportReportAsCSV(req.params.reportId);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="report-${req.params.reportId}.csv"`);
    return res.send(csv);
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getDashboard = async (req, res) => {
  try {
    const service = initService();
    const metrics = await service.getDashboardMetrics(req.params.dashboardType || 'overview');
    return successResponse(res, metrics, 'Dashboard metrics retrieved');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

const getKPIs = async (req, res) => {
  try {
    const service = initService();
    const kpis = await service.getKPIMetrics(req.params.moduleName);
    return successResponse(res, kpis, 'KPIs retrieved');
  } catch (err) {
    return errorResponse(res, err.message, err.status || 500);
  }
};

module.exports = {
  listReports,
  generateReport,
  getReport,
  deleteReport,
  exportReport,
  getDashboard,
  getKPIs,
};
