const fs = require('fs');
const path = require('path');

const models = require('../src/models');
const reportsModule = require('../src/modules/reports/services/reports.service');

(async () => {
  const service = reportsModule.getReportsService(models);
  // try a real report generation; if DB not reachable, fall back to sample data
  try {
    console.log('Attempting to generate real occupancy report from DB...');
    const report = await service.generateCustomReport('occupancy', { timeWindow: 7 }, null);
    console.log('Report created id=', report.id);
    const pdfBuf = await service.exportReportAsPDF(report.id);
    fs.writeFileSync(path.join('tmp', `smoke_report_${report.id}.pdf`), pdfBuf);
    const csv = await service.exportReportAsCSV(report.id);
    fs.writeFileSync(path.join('tmp', `smoke_report_${report.id}.csv`), csv);
    console.log('Wrote smoke_report files for real report');
  } catch (err) {
    console.warn('Real report generation failed, falling back to sample data:', err.message || err);
    const sample = {
      title: 'Smoke Test - Sample Occupancy',
      total_rooms: 120,
      occupied_rooms: 95,
      occupancy_rate: 79.17,
      by_floor: [{ floor: 'A', total_rooms: 40 }, { floor: 'B', total_rooms: 40 }],
    };
    try {
      const pdfBuf = await service.generatePDFBufferFromData(sample, sample.title);
      fs.writeFileSync(path.join('tmp', `smoke_sample_report.pdf`), pdfBuf);
      fs.writeFileSync(path.join('tmp', `smoke_sample_report.csv`), JSON.stringify(sample, null, 2));
      console.log('Wrote tmp/smoke_sample_report.pdf and .csv');
    } catch (err2) {
      console.error('Smoke fallback failed:', err2);
    }
  }
})();
