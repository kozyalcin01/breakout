/**
 * Screener Routes
 * Batch analysis of multiple tickers for screening
 */

const express = require('express');
const router = express.Router();
const logger = require('../utils/logger')('ScreenerRoutes');
const dataAggregator = require('../services/data-aggregator');

const MAX_BATCH_SIZE = 20;

/**
 * POST /api/screener/batch
 * Analyze multiple tickers in one request
 * Body: { tickers: ["AAPL", "MSFT", ...] }
 */
router.post('/batch', async (req, res, next) => {
  try {
    const { tickers } = req.body;

    if (!Array.isArray(tickers) || tickers.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'tickers must be a non-empty array',
      });
    }

    // Validate and limit
    const tickerPattern = /^[A-Z0-9]{1,5}$/;
    const validTickers = tickers
      .map((t) => String(t).toUpperCase().trim())
      .filter((t) => tickerPattern.test(t))
      .slice(0, MAX_BATCH_SIZE);

    if (validTickers.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid ticker symbols provided',
      });
    }

    logger.info(`Screening ${validTickers.length} tickers`, { tickers: validTickers });

    // Fetch all in parallel with error tolerance
    const results = await Promise.allSettled(
      validTickers.map(async (symbol) => {
        const data = await dataAggregator.getStockAnalysisData(symbol);
        return { symbol, data };
      })
    );

    const screenResults = results.map((result, idx) => {
      if (result.status === 'fulfilled') {
        return {
          symbol: result.value.symbol,
          success: true,
          data: result.value.data,
        };
      }
      return {
        symbol: validTickers[idx],
        success: false,
        error: result.reason?.message || 'Failed to fetch data',
      };
    });

    res.json({
      success: true,
      data: screenResults,
      count: screenResults.filter((r) => r.success).length,
      total: screenResults.length,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
