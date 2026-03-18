/**
 * Stock Data Routes
 * Handles requests for raw stock data (quotes, historical, etc.)
 */

const express = require('express');
const router = express.Router();
const logger = require('../utils/logger')('StockDataRoutes');
const { validateTicker, validateQueryParams } = require('../middleware/validation');
const dataAggregator = require('../services/data-aggregator');

/**
 * GET /api/stock/:symbol/quote
 * Get current quote for a stock
 */
router.get('/:symbol/quote', validateTicker, async (req, res, next) => {
  try {
    const symbol = req.validatedSymbol;
    logger.info(`Fetching quote for ${symbol}`);

    const quote = await dataAggregator.getQuote(symbol);

    res.json({
      success: true,
      data: quote,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stock/:symbol/fundamentals
 * Get fundamental data for a stock
 */
router.get('/:symbol/fundamentals', validateTicker, async (req, res, next) => {
  try {
    const symbol = req.validatedSymbol;
    logger.info(`Fetching fundamentals for ${symbol}`);

    const fundamentals = await dataAggregator.getFundamentals(symbol);

    res.json({
      success: true,
      data: fundamentals,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stock/:symbol/history
 * Get historical OHLCV data
 */
router.get('/:symbol/history', validateTicker, validateQueryParams, async (req, res, next) => {
  try {
    const symbol = req.validatedSymbol;
    const days = parseInt(req.query.days) || 365;
    const limit = parseInt(req.query.limit) || 100;

    logger.info(`Fetching historical data for ${symbol}`, { days, limit });

    const historicalData = await dataAggregator.getHistoricalData(symbol, days);

    // Return only the requested limit
    const limited = historicalData.slice(-limit);

    res.json({
      success: true,
      data: limited,
      count: limited.length,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stock/:symbol/data
 * Get all aggregated data in one call
 */
router.get('/:symbol/data', validateTicker, async (req, res, next) => {
  try {
    const symbol = req.validatedSymbol;
    logger.info(`Fetching aggregated data for ${symbol}`);

    const aggregatedData = await dataAggregator.getStockAnalysisData(symbol);

    res.json({
      success: true,
      data: aggregatedData,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/stock/:symbol/refresh
 * Force refresh cache for a stock
 */
router.post('/:symbol/refresh', validateTicker, async (req, res, next) => {
  try {
    const symbol = req.validatedSymbol;
    logger.info(`Forcing refresh for ${symbol}`);

    const clearedCount = dataAggregator.clearCache(symbol);
    const aggregatedData = await dataAggregator.getStockAnalysisData(symbol);

    res.json({
      success: true,
      message: `Cleared ${clearedCount} cache entries and fetched fresh data`,
      data: aggregatedData,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/stock/debug/cache-stats
 * Get cache statistics (development only)
 */
if (process.env.NODE_ENV !== 'production') {
  router.get('/debug/cache-stats', (req, res) => {
    const stats = dataAggregator.getCacheStats();
    res.json({
      success: true,
      data: stats,
    });
  });
}

module.exports = router;
