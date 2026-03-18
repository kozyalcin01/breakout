/**
 * Express Server Setup
 * Main entry point for SEPA Trading Tool backend
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const logger = require('./utils/logger')('Server');
const apiKeys = require('./config/api-keys');
const errorHandler = require('./middleware/error-handler');
const { apiKeyAuth } = require('./middleware/auth');
const stockDataRoutes = require('./routes/stock-data');
const alertRoutes = require('./routes/alerts');
const backtestRoutes = require('./routes/backtest');
const screenerRoutes = require('./routes/screener');
const alertService = require('./services/alert-service');

const app = express();
const PORT = apiKeys.BACKEND_PORT;

// ============================================================
// MIDDLEWARE SETUP
// ============================================================

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'", apiKeys.FRONTEND_URL],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS Configuration with whitelist
const allowedOrigins = (process.env.CORS_ORIGINS || apiKeys.FRONTEND_URL)
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, health checks)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-API-Key'],
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: process.env.RATE_LIMIT_WINDOW_MS || 60000, // 1 minute
  max: process.env.RATE_LIMIT_MAX_REQUESTS || 10, // max requests per window
  message: 'Too many requests, please try again later.',
  standardHeaders: true, // Return rate limit info in RateLimit-* headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
  skip: (req) => {
    // Skip rate limiting for debug endpoints in development
    return process.env.NODE_ENV === 'development' && req.path.includes('/debug');
  },
});

if (process.env.RATE_LIMIT_ENABLED !== 'false') {
  app.use(limiter);
}

// ============================================================
// LOGGING & HEALTH CHECK
// ============================================================

// Request logging
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API version info
app.get('/api', (req, res) => {
  res.json({
    name: 'SEPA Trading Tool API',
    version: '0.1.0',
    documentation: '/api/docs',
    endpoints: {
      stock: '/api/stock/:symbol',
      data: '/api/stock/:symbol/data',
      quote: '/api/stock/:symbol/quote',
      fundamentals: '/api/stock/:symbol/fundamentals',
      history: '/api/stock/:symbol/history',
      alerts: '/api/alerts/stream',
      backtest: '/api/backtest/:symbol',
      screener: '/api/screener/batch',
    },
  });
});

// ============================================================
// API ROUTES
// ============================================================

app.use('/api/stock', apiKeyAuth, stockDataRoutes);
app.use('/api/alerts', apiKeyAuth, alertRoutes);
app.use('/api/backtest', apiKeyAuth, backtestRoutes);
app.use('/api/screener', apiKeyAuth, screenerRoutes);

// ============================================================
// 404 HANDLER
// ============================================================

app.use((req, res) => {
  logger.warn(`Not found: ${req.method} ${req.path}`);
  res.status(404).json({
    error: 'Not Found',
    path: req.path,
    message: 'This endpoint does not exist. Check /api for available endpoints.',
  });
});

// ============================================================
// ERROR HANDLING
// ============================================================

app.use(errorHandler);

// ============================================================
// START SERVER
// ============================================================

// Only start listening when not imported as a module (i.e., not in tests)
let server;
if (process.env.NODE_ENV !== 'test') {
  server = app.listen(PORT, () => {
    logger.info(`SEPA Trading Tool Server started`);
    logger.info(`Server running on http://localhost:${PORT}`);
    logger.info(`Health check: http://localhost:${PORT}/health`);
    logger.info(`API info: http://localhost:${PORT}/api`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.info(`CORS Origin: ${apiKeys.FRONTEND_URL}`);
    
    // Start Alert Polling Engine
    alertService.start();
  });
}

// ============================================================
// GRACEFUL SHUTDOWN
// ============================================================

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  alertService.stop();
  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  }
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  alertService.stop();
  if (server) {
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  }
});

module.exports = app;
