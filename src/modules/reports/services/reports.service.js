/**
 * Reports Service
 */

const { Op } = require('sequelize');

const getReportsService = (db) => {
  const {
    Room,
    Allocation,
    RoomType,
    Floor,
    Payment,
    Refund,
    SupportTicket,
    Visitor,
    Attendance,
    LeaveRequest,
    MessBilling,
    AssetMaintenance,
    StaffDuty,
    Report,
    KPI,
    AuditSnapshot,
    User,
  } = db;

  const generateOccupancyReport = async (timeWindow = 30) => {
    const totalRooms = await Room.count();
    const allocated = await Allocation.count({ where: { status: { [Op.in]: ['active'] } } });
    const occupied = allocated;

    // group by floor and room type
    const byFloor = await Room.findAll({
      attributes: ['floor_id', [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'total_rooms']],
      group: ['floor_id'],
      raw: true,
    });

    const byType = await Room.findAll({
      attributes: ['room_type_id', [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'total_rooms']],
      group: ['room_type_id'],
      raw: true,
    });

    const occupancy_rate = totalRooms ? (occupied / totalRooms) * 100 : 0;

    return {
      total_rooms: totalRooms,
      occupied_rooms: occupied,
      occupancy_rate: parseFloat(occupancy_rate.toFixed(2)),
      by_floor: byFloor,
      by_type: byType,
    };
  };

  const generateRevenueReport = async (timeWindow = 30) => {
    const since = new Date();
    since.setDate(since.getDate() - timeWindow);

    const collected = await Payment.sum('amount_paid', { where: { payment_date: { [Op.gte]: since } } });
    const totalDue = await Payment.sum('amount_due', { where: { payment_date: { [Op.gte]: since } } });
    const pending = await Payment.count({ where: { status: { [Op.in]: ['pending', 'partial', 'overdue'] }, payment_date: { [Op.gte]: since } } });

    const collection_rate = totalDue ? (collected / totalDue) * 100 : 0;

    return {
      total_due: parseFloat((totalDue || 0).toFixed(2)),
      collected: parseFloat((collected || 0).toFixed(2)),
      pending_payments: pending,
      collection_rate: parseFloat(collection_rate.toFixed(2)),
    };
  };

  const generateStaffDutiesReport = async (timeWindow = 30) => {
    const since = new Date();
    since.setDate(since.getDate() - timeWindow);

    const total = await StaffDuty.count({ where: { createdAt: { [Op.gte]: since } } });
    const completed = await StaffDuty.count({ where: { status: 'completed', createdAt: { [Op.gte]: since } } });
    const completion_rate = total ? (completed / total) * 100 : 0;

    const by_type = await StaffDuty.findAll({
      attributes: ['duty_type', [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count']],
      where: { createdAt: { [Op.gte]: since } },
      group: ['duty_type'],
      raw: true,
    });

    return {
      total_duties: total,
      completed,
      completion_rate: parseFloat(completion_rate.toFixed(2)),
      by_type,
    };
  };

  const generateAttendanceReport = async (timeWindow = 30) => {
    const since = new Date();
    since.setDate(since.getDate() - timeWindow);

    const totalMarks = await Attendance.count({ where: { attendance_date: { [Op.gte]: since } } });
    const present = await Attendance.count({ where: { status: 'present', attendance_date: { [Op.gte]: since } } });

    const attendance_rate = totalMarks ? (present / totalMarks) * 100 : 0;

    return {
      total_marks: totalMarks,
      present,
      attendance_rate: parseFloat(attendance_rate.toFixed(2)),
    };
  };

  const generateVisitorReport = async (timeWindow = 30) => {
    const since = new Date();
    since.setDate(since.getDate() - timeWindow);

    const total = await Visitor.count({ where: { createdAt: { [Op.gte]: since } } });
    const checked_out = await Visitor.count({ where: { status: 'checked_out', createdAt: { [Op.gte]: since } } });
    const cancelled = await Visitor.count({ where: { status: 'cancelled', createdAt: { [Op.gte]: since } } });
    const currently_inside = await Visitor.count({ where: { status: 'checked_in' } });
    const checkout_rate = total ? (checked_out / total) * 100 : 0;

    return {
      total_visitors: total,
      checked_out,
      cancelled,
      currently_inside,
      checkout_rate: parseFloat(checkout_rate.toFixed(2)),
    };
  };

  const getDashboardMetrics = async (dashboardType) => {
    switch (dashboardType) {
      case 'occupancy':
        return generateOccupancyReport();
      case 'revenue':
        return generateRevenueReport();
      case 'attendance':
        return generateAttendanceReport();
      case 'visitor':
        return generateVisitorReport();
      case 'staff':
        return generateStaffDutiesReport();
      default:
        return {
          occupancy: await generateOccupancyReport(),
          revenue: await generateRevenueReport(),
          attendance: await generateAttendanceReport(),
          visitor: await generateVisitorReport(),
        };
    }
  };

  const listReports = async (filters = {}, page = 1, limit = 10) => {
    const where = {};
    if (filters.report_type) where.report_type = filters.report_type;
    if (filters.generated_by) where.generated_by = filters.generated_by;
    if (filters.from || filters.to) {
      where.generated_at = {};
      if (filters.from) where.generated_at[Op.gte] = new Date(filters.from);
      if (filters.to) where.generated_at[Op.lte] = new Date(filters.to);
    }

    const offset = (page - 1) * limit;
    const { count, rows } = await Report.findAndCountAll({ where, offset, limit, order: [['generated_at', 'DESC']] });
    return { total: count, page, limit, pages: Math.ceil(count / limit), reports: rows };
  };

  const getReportById = async (reportId) => {
    const report = await Report.findByPk(reportId);
    if (!report) throw new Error('Report not found');
    return report;
  };

  const generateCustomReport = async (reportType, filters = {}, userId = null) => {
    let data = {};
    switch (reportType) {
      case 'occupancy':
        data = await generateOccupancyReport(filters.timeWindow || 30);
        break;
      case 'revenue':
        data = await generateRevenueReport(filters.timeWindow || 30);
        break;
      case 'attendance':
        data = await generateAttendanceReport(filters.timeWindow || 30);
        break;
      case 'visitor':
        data = await generateVisitorReport(filters.timeWindow || 30);
        break;
      case 'staff':
        data = await generateStaffDutiesReport(filters.timeWindow || 30);
        break;
      default:
        data = await getDashboardMetrics('overview');
    }

    const report = await Report.create({ report_type: reportType, filters, data, generated_by: userId });
    return report;
  };

  // Escape a single CSV cell value. Wraps in double quotes and doubles any
  // internal quotes when the value contains a comma, quote, or newline.
  const escapeCSVValue = (value) => {
    if (value === null || value === undefined) return '';
    let str;
    if (typeof value === 'object') {
      str = JSON.stringify(value);
    } else {
      str = String(value);
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  // Serialize an array of flat objects into CSV (header row from union of keys).
  const arrayToCSV = (rows) => {
    const headerSet = [];
    rows.forEach((row) => {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        Object.keys(row).forEach((k) => { if (!headerSet.includes(k)) headerSet.push(k); });
      }
    });

    // Rows that aren't objects (e.g. array of primitives) -> single "value" column.
    if (headerSet.length === 0) {
      const lines = ['value'];
      rows.forEach((row) => { lines.push(escapeCSVValue(row)); });
      return lines.join('\n');
    }

    const lines = [headerSet.map((h) => escapeCSVValue(h)).join(',')];
    rows.forEach((row) => {
      const cells = headerSet.map((key) => escapeCSVValue(row && typeof row === 'object' ? row[key] : ''));
      lines.push(cells.join(','));
    });
    return lines.join('\n');
  };

  // Serialize a flat object of summary key/values into a two-column CSV.
  const summaryToCSV = (obj) => {
    const lines = ['Field,Value'];
    Object.keys(obj).forEach((key) => {
      lines.push(`${escapeCSVValue(key)},${escapeCSVValue(obj[key])}`);
    });
    return lines.join('\n');
  };

  // Convert report.data of various shapes into a CSV string.
  const dataToCSV = (data) => {
    if (data === null || data === undefined) return '';

    // Shape 1: already an array of rows.
    if (Array.isArray(data)) {
      return arrayToCSV(data);
    }

    if (typeof data === 'object') {
      // Shape 2: object containing a primary array under a known key, or the
      // first array-valued property.
      const preferredKeys = ['rows', 'items', 'records', 'data'];
      for (const key of preferredKeys) {
        if (Array.isArray(data[key])) return arrayToCSV(data[key]);
      }
      const firstArrayKey = Object.keys(data).find((k) => Array.isArray(data[k]));
      if (firstArrayKey) return arrayToCSV(data[firstArrayKey]);

      // Shape 3: flat object of summary key/values.
      return summaryToCSV(data);
    }

    // Primitive fallback.
    return escapeCSVValue(data);
  };

  const exportReportAsCSV = async (reportId) => {
    const report = await getReportById(reportId);
    return dataToCSV(report.data);
  };

  const generatePDFBufferFromData = async (data, title = 'Report', options = {}) => {
    try {
      const PDFDocument = require('pdfkit');
      const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 60, left: 50, right: 50 } });
      const buffers = [];
      doc.on('data', (chunk) => buffers.push(chunk));

      // Metadata
      doc.info.Title = title;
      if (options.author) doc.info.Author = options.author;

      const generatedAt = new Date();

      // Footer helper (draws page number and generated timestamp)
      const drawFooter = (d) => {
        const bottomY = d.page.height - d.page.margins.bottom + 10;
        d.font('Helvetica').fontSize(9).fillColor('grey')
          .text(`Generated: ${generatedAt.toLocaleString()}${options.by ? ' • By: ' + options.by : ''} • Page ${d.page.number}`, d.page.margins.left, bottomY, {
            align: 'center', width: d.page.width - d.page.margins.left - d.page.margins.right,
          });
      };

      // Ensure footer is drawn for each new page
      doc.on('pageAdded', () => drawFooter(doc));

      // Header
      if (options.logoPath) {
        try {
          doc.image(options.logoPath, doc.page.margins.left, 52, { height: 40 });
        } catch (e) {
          // ignore if logo not found
        }
      }

      doc.font('Helvetica-Bold').fontSize(20).fillColor('black').text(title, { align: 'center' });
      doc.moveDown(0.5);
      doc.font('Helvetica').fontSize(10).fillColor('grey').text(`Generated: ${generatedAt.toLocaleString()}${options.by ? ' • By: ' + options.by : ''}`, { align: 'center' });
      doc.moveDown();

      // Horizontal rule
      doc.moveTo(doc.page.margins.left, doc.y).lineTo(doc.page.width - doc.page.margins.right, doc.y).stroke();
      doc.moveDown();

      // Summary cards for top-level numeric KPIs
      const summaryKeys = ['total_rooms', 'occupied_rooms', 'occupancy_rate', 'collected', 'total_due', 'collection_rate', 'total_visitors', 'present', 'attendance_rate', 'total_duties', 'completed'];
      const summary = {};
      summaryKeys.forEach((k) => { if (data && typeof data === 'object' && data[k] !== undefined) summary[k] = data[k]; });

      if (Object.keys(summary).length > 0) {
        const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const cardCount = Math.min(3, Object.keys(summary).length);
        const cardWidth = (usableWidth - (cardCount - 1) * 10) / cardCount;
        let col = 0;
        const startY = doc.y;
        Object.entries(summary).forEach(([k, v], idx) => {
          const x = doc.page.margins.left + col * (cardWidth + 10);
          const y = doc.y;
          doc.save();
          doc.roundedRect(x, y, cardWidth, 54, 4).stroke();
          doc.font('Helvetica-Bold').fontSize(14).fillColor('black').text(typeof v === 'number' ? (Number.isInteger(v) ? v : v) : String(v), x + 8, y + 8, { width: cardWidth - 16 });
          doc.font('Helvetica').fontSize(9).fillColor('grey').text(k.replace(/_/g, ' '), x + 8, y + 30, { width: cardWidth - 16 });
          doc.restore();
          col += 1;
          if (col === cardCount) {
            col = 0;
            doc.y = y + 64; // move below cards
          }
        });
        doc.moveDown();
      }

      // Helper to render tables
      const renderTable = (rows, columns, titleText) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        doc.moveDown(0.5);
        doc.font('Helvetica-Bold').fontSize(12).fillColor('black').text(titleText);
        doc.moveDown(0.2);
        const tableTop = doc.y;
        const colCount = columns.length;
        const usableWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const colWidth = usableWidth / colCount;

        // header
        columns.forEach((col, i) => {
          doc.font('Helvetica-Bold').fontSize(10).fillColor('black').text(col.header, doc.page.margins.left + i * colWidth, tableTop, { width: colWidth });
        });
        doc.moveDown(0.7);

        rows.forEach((r) => {
          const rowY = doc.y;
          columns.forEach((col, i) => {
            const text = (typeof col.key === 'function') ? col.key(r) : (r[col.key] !== undefined ? r[col.key] : '');
            doc.font('Helvetica').fontSize(9).fillColor('black').text(String(text), doc.page.margins.left + i * colWidth, rowY, { width: colWidth });
          });
          doc.moveDown(0.6);
          if (doc.y > doc.page.height - doc.page.margins.bottom - 60) doc.addPage();
        });
        doc.moveDown();
      };

      if (data && Array.isArray(data.by_floor) && data.by_floor.length > 0) {
        renderTable(data.by_floor, [{ header: 'Floor', key: 'floor_id' }, { header: 'Total Rooms', key: 'total_rooms' }], 'Rooms by Floor');
      }
      if (data && Array.isArray(data.by_type) && data.by_type.length > 0) {
        renderTable(data.by_type, [{ header: 'Room Type', key: 'room_type_id' }, { header: 'Total Rooms', key: 'total_rooms' }], 'Rooms by Type');
      }

      // Generic key-value pairs for remaining simple fields
      const skipKeys = ['by_floor', 'by_type'];
      if (data && typeof data === 'object') {
        Object.keys(data).forEach((k) => {
          if (skipKeys.includes(k)) return;
          const val = data[k];
          if (typeof val === 'object') return; // skip complex objects here
          doc.font('Helvetica-Bold').fontSize(10).fillColor('black').text(k.replace(/_/g, ' ') + ':', { continued: true });
          doc.font('Helvetica').fontSize(10).fillColor('black').text(' ' + String(val));
        });
      }

      // Draw footer on the current (and future) pages
      drawFooter(doc);

      doc.end();
      await new Promise((resolve) => doc.on('end', resolve));
      return Buffer.concat(buffers);
    } catch (err) {
      return Buffer.from(typeof data === 'string' ? data : JSON.stringify(data));
    }
  };

  const exportReportAsPDF = async (reportId) => {
    const report = await getReportById(reportId);
    return generatePDFBufferFromData(report.data, report.title || `Report-${report.id}`);
  };

  const deleteReport = async (reportId) => {
    const report = await Report.findByPk(reportId);
    if (!report) throw new Error('Report not found');
    await report.destroy();
    return true;
  };

  const getKPIMetrics = async (moduleName) => {
    const where = {};
    if (moduleName) where.module_name = moduleName;
    const kpis = await KPI.findAll({ where });
    return kpis;
  };

  return {
    generateOccupancyReport,
    generateRevenueReport,
    generateStaffDutiesReport,
    generateAttendanceReport,
    generateVisitorReport,
    getDashboardMetrics,
    listReports,
    generateCustomReport,
    exportReportAsCSV,
    exportReportAsPDF,
    generatePDFBufferFromData,
    deleteReport,
    getReportById,
    getKPIMetrics,
  };
};

module.exports = {
  getReportsService,
};
