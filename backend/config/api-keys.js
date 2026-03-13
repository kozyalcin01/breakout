/**
 * API Keys Configuration
 * Load from environment variables
 */

require('dotenv').config();

module.exports = {
  ALPHA_VANTAGE: process.env.ALPHA_VANTAGE_KEY || 'demo',
  FINNHUB: process.env.FINNHUB_API_KEY || null,
  POLYGON_IO: process.env.POLYGON_IO_KEY || null,
  BACKEND_PORT: process.env.BACKEND_PORT || 3001,
  FRONTEND_URL: process.env.CORS_ORIGIN || 'http://localhost:3000',
  NODE_ENV: process.env.NODE_ENV || 'development',
};
