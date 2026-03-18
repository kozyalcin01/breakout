/**
 * API Key authentication middleware
 * Protects API endpoints with a simple API key mechanism
 */

const logger = require('../utils/logger')('Auth');

/**
 * Validate API key from X-API-Key header
 * Skips auth if API_KEY is not configured (development mode)
 */
const apiKeyAuth = (req, res, next) => {
  const configuredKey = process.env.API_KEY;

  // Skip auth if no API key is configured (development)
  if (!configuredKey) {
    return next();
  }

  const providedKey = req.headers['x-api-key'];

  if (!providedKey) {
    logger.warn(`Unauthorized request: missing API key from ${req.ip}`);
    return res.status(401).json({
      error: 'Authentication required',
      code: 'MISSING_API_KEY',
      message: 'Provide an API key via X-API-Key header',
    });
  }

  if (providedKey !== configuredKey) {
    logger.warn(`Unauthorized request: invalid API key from ${req.ip}`);
    return res.status(403).json({
      error: 'Invalid API key',
      code: 'INVALID_API_KEY',
    });
  }

  next();
};

module.exports = { apiKeyAuth };
