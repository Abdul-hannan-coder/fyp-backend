// Reports module exports the routes directly
// The app.js handles mounting: app.use('/api/v1/reports', reportsRoutes)
// So routes should be mounted at root level
module.exports = require('./routes/reports.routes');
