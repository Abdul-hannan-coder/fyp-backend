'use strict';

const logger = require('../utils/logger');

const requestLoggingMiddleware = (req, res, next) => {
  const startTime = Date.now();
  const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  req.requestId = requestId;

  const userId = req.user?.id || null;
  const userRole = req.user?.role?.name || null;

  logger.info('HTTP_REQUEST', `${req.method} ${req.path}`, {
    requestId,
    method: req.method,
    path: req.path,
    query: Object.keys(req.query).length > 0 ? req.query : undefined,
    userId,
    userRole,
    ip: req.ip,
  });

  const originalSend = res.send;

  res.send = function(data) {
    const duration = Date.now() - startTime;

    logger.info('HTTP_RESPONSE', `${req.method} ${req.path}`, {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userId,
      userRole,
      size: data ? Buffer.byteLength(JSON.stringify(data)) : 0,
    });

    originalSend.call(this, data);
  };

  next();
};

module.exports = requestLoggingMiddleware;
