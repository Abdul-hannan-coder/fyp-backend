const app = require('./src/app');
const { sequelize, syncDatabase } = require('./src/models');
const { testConnection } = require('./src/config/database');
const logger = require('./src/shared/utils/logger');

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();
    logger.info('SERVER', 'Database connection verified');

    // Sync database (set force: true to drop and recreate tables)
    await syncDatabase(false);

    // Start listening
    app.listen(PORT, '0.0.0.0', () => {
      logger.info('SERVER', `Server initialized on port ${PORT}`, {
        port: PORT,
        environment: process.env.NODE_ENV,
        apiVersion: process.env.API_VERSION || 'v1',
      });
      logger.info('SERVER', `API Base URL: http://localhost:${PORT}/api/${process.env.API_VERSION || 'v1'}`);
      logger.info('SERVER', `Health Check: http://localhost:${PORT}/health`);
      logger.info('SERVER', `API Documentation: http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    logger.error('SERVER', 'Failed to start server', error);
    process.exit(1);
  }
};

startServer();
