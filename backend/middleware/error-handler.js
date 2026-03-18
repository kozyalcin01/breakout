/**
 * Express error handling middleware
 * Uses custom AppError classes for reliable error identification
 */

const logger = require('../utils/logger')('ErrorHandler');
const Constants = require('../config/constants');
const { AppError } = require('../utils/errors');

module.exports = (err, req, res, _next) => {
  logger.error('Error occurred', {
    message: err.message,
    code: err.code,
    path: req.path,
    method: req.method,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });

  // Handle custom AppError instances (type-safe, no string matching)
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  // Handle CORS errors
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      error: 'CORS policy violation',
      code: 'CORS_ERROR',
    });
  }

  // Generic error response (no stack trace leak in production)
  res.status(500).json({
    error: Constants.ERRORS.INTERNAL_ERROR,
    code: 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { details: err.message }),
  });
};
