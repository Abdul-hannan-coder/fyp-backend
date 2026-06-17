/**
 * Standard API Response Utility
 * Shared across all modules
 */

const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const normalizeError = (message, statusCode, errors) => {
  if (message instanceof Error) {
    return {
      message: message.message || 'Error occurred',
      statusCode: message.statusCode || message.status || statusCode || 500,
      errors: errors || message.errors || null,
    };
  }

  if (message && typeof message === 'object') {
    return {
      message: message.message || JSON.stringify(message),
      statusCode: message.statusCode || message.status || statusCode || 500,
      errors: errors || message.errors || null,
    };
  }

  return {
    message: message || 'Error occurred',
    statusCode: statusCode || 500,
    errors,
  };
};

const errorResponse = (res, message = 'Error occurred', statusCode = 500, errors = null, code = null) => {
  const normalized = normalizeError(message, statusCode, errors);

  return res.status(normalized.statusCode).json({
    success: false,
    message: normalized.message,
    errors: normalized.errors,
    ...(code ? { code } : {}),
  });
};

const validationErrorResponse = (res, errors) => {
  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors,
  });
};

module.exports = { successResponse, errorResponse, validationErrorResponse };
