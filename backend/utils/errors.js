/**
 * Custom error classes for consistent error handling
 */

class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = this.constructor.name;
  }
}

class InvalidTickerError extends AppError {
  constructor(ticker) {
    super(`Invalid ticker: ${ticker}`, 400, 'INVALID_TICKER');
  }
}

class InsufficientDataError extends AppError {
  constructor(symbol) {
    super(`Insufficient data for ${symbol}`, 400, 'INSUFFICIENT_DATA');
  }
}

class RateLimitError extends AppError {
  constructor() {
    super('API rate limit reached', 429, 'RATE_LIMIT');
  }
}

class ExternalAPIError extends AppError {
  constructor(source, message) {
    super(`${source}: ${message}`, 502, 'EXTERNAL_API_ERROR');
  }
}

module.exports = {
  AppError,
  InvalidTickerError,
  InsufficientDataError,
  RateLimitError,
  ExternalAPIError,
};
