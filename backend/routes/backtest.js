/**
 * Backtest Routes
 * Provides extended historical data for backtesting
 */

const express = require('express');
const router = express.Router();
const logger = require('../utils/logger')('BacktestRoutes');
const { validateTicker } = require('../middleware/validation');
const dataAggregator = require('../services/data-aggregator');

/**
 * GET /api/backtest/:symbol
 * Get extended historical data for backtesting (up to 730 days)
 */
router.get('/:symbol', validateTicker, async (req, res, next) => {
  try {
    const symbol = req.validatedSymbol;
    const days = Math.min(parseInt(req.query.days) || 730, 730);

    logger.info(`Fetching backtest data for ${symbol}`, { days });

    const historicalData = await dataAggregator.getHistoricalData(symbol, days);

    if (!historicalData || historicalData.length < 200) {
      return res.status(400).json({
        success: false,
        error: 'Insufficient historical data for backtesting. Need at least 200 days.',
      });
    }

    res.json({
      success: true,
      data: {
        symbol,
        historicalData,
        count: historicalData.length,
        dateRange: {
          start: historicalData[0]?.date || null,
          end: historicalData[historicalData.length - 1]?.date || null,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
