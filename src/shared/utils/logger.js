'use strict';

const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG',
};

const getTimestamp = () => new Date().toISOString();

const formatMessage = (level, context, message, data = null) => {
  const timestamp = getTimestamp();
  const contextStr = context ? `[${context}]` : '';
  const dataStr = data ? ` | ${JSON.stringify(data)}` : '';
  return `${timestamp} | ${level} ${contextStr} ${message}${dataStr}`;
};

const logger = {
  info: (context, message, data) => {
    console.log(formatMessage(LOG_LEVELS.INFO, context, message, data));
  },

  debug: (context, message, data) => {
    if (process.env.LOG_LEVEL === 'DEBUG' || process.env.NODE_ENV === 'development') {
      console.log(formatMessage(LOG_LEVELS.DEBUG, context, message, data));
    }
  },

  warn: (context, message, data) => {
    console.warn(formatMessage(LOG_LEVELS.WARN, context, message, data));
  },

  error: (context, message, error) => {
    const errorData = error instanceof Error ? {
      message: error.message,
      stack: error.stack,
    } : error;
    console.error(formatMessage(LOG_LEVELS.ERROR, context, message, errorData));
  },

  // Request lifecycle logging
  request: (context, method, path, userId = null) => {
    const user = userId ? `user:${userId}` : 'anonymous';
    logger.info(
      context,
      `Incoming request | ${method} ${path} | ${user}`
    );
  },

  response: (context, statusCode, method, path, duration) => {
    logger.info(
      context,
      `Response sent | ${statusCode} | ${method} ${path} | Duration: ${duration}ms`
    );
  },

  // Service lifecycle logging
  serviceStart: (context, serviceName, action, params = {}) => {
    logger.debug(
      context,
      `Service started | ${serviceName}.${action}`,
      params
    );
  },

  serviceEnd: (context, serviceName, action, result = null) => {
    logger.debug(
      context,
      `Service completed | ${serviceName}.${action}`
    );
  },

  serviceError: (context, serviceName, action, error) => {
    logger.error(
      context,
      `Service failed | ${serviceName}.${action}`,
      error
    );
  },

  // Database operations
  dbQuery: (context, operation, table, params = {}) => {
    logger.debug(
      context,
      `Database | ${operation} on ${table}`,
      params
    );
  },

  // Authentication events
  authEvent: (context, event, userId = null, details = {}) => {
    logger.info(
      context,
      `Auth event | ${event} | ${userId ? `user:${userId}` : 'anonymous'}`,
      details
    );
  },
};

module.exports = logger;
