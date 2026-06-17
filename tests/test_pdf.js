const reportsModule = require('../src/modules/reports/services/reports.service');
const service = reportsModule.getReportsService({});
const { generatePDFBufferFromData } = service;
const fs = require('fs');

(async () => {
  const sample = {
    title: 'Sample Occupancy Report',
    total_rooms: 120,
    occupied_rooms: 95,
    occupancy_rate: 79.17,
    by_floor: [{ floor_id: 'floor-1', total_rooms: 40 }, { floor_id: 'floor-2', total_rooms: 40 }],
  };

  try {
    const buf = await generatePDFBufferFromData(sample, sample.title);
    fs.writeFileSync('tmp/sample_report.pdf', buf);
    console.log('Wrote tmp/sample_report.pdf (size:', buf.length + ')');
  } catch (err) {
    console.error('PDF test failed:', err);
  }
})();
