/**
 * Express error handling middleware
 */

const logger = require('../utils/logger')('ErrorHandler');
const Constants = require('../config/constants');

module.exports = (err, req, res, next) => {
  logger.error('Error occurred', {
    message: err.message,
    path: req.path,
    method: req.method,
    stack: err.stack,
  });

  // Handle known error types
  if (err.message.includes('Invalid ticker')) {
    return res.status(400).json({
      error: Constants.ERRORS.INVALID_TICKER,
      code: 'INVALID_TICKER',
    });
  }

  if (err.message.includes('Insufficient data')) {
    return res.status(400).json({
      error: Constants.ERRORS.INSUFFICIENT_DATA,
      code: 'INSUFFICIENT_DATA',
    });
  }

  if (err.message.includes('rate limit')) {
    return res.status(429).json({
      error: Constants.ERRORS.API_RATE_LIMIT,
      code: 'RATE_LIMIT',
    });
  }

  // Generic error response
  res.status(500).json({
    error: Constants.ERRORS.INTERNAL_ERROR,
    code: 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { details: err.message }),
  });
};
