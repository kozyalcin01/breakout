/**
 * Input validation middleware
 */

const Constants = require('../config/constants');

/**
 * Validate stock ticker format
 */
const validateTicker = (req, res, next) => {
  const symbol = req.params.symbol?.toUpperCase();

  if (!symbol || !Constants.VALIDATION.TICKER_PATTERN.test(symbol)) {
    return res.status(400).json({
      error: Constants.ERRORS.INVALID_TICKER,
      code: 'INVALID_TICKER',
      received: req.params.symbol,
    });
  }

  // Attach validated symbol to request
  req.validatedSymbol = symbol;
  next();
};

/**
 * Validate query parameters
 */
const validateQueryParams = (req, res, next) => {
  const { days, limit } = req.query;

  if (days && (isNaN(days) || parseInt(days) < 1 || parseInt(days) > 5000)) {
    return res.status(400).json({
      error: 'Invalid days parameter. Must be between 1 and 5000.',
      code: 'INVALID_PARAM',
    });
  }

  if (limit && (isNaN(limit) || parseInt(limit) < 1 || parseInt(limit) > 500)) {
    return res.status(400).json({
      error: 'Invalid limit parameter. Must be between 1 and 500.',
      code: 'INVALID_PARAM',
    });
  }

  next();
};

module.exports = {
  validateTicker,
  validateQueryParams,
};
