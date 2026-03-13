/**
 * Data Aggregator Service
 * Combines data from multiple sources (Yahoo Finance, Alpha Vantage)
 * Handles caching, error handling, and fallback strategies
 */

const NodeCache = require('node-cache');
const logger = require('../utils/logger')('DataAggregator');
const Constants = require('../config/constants');
const YahooFinanceService = require('./yahoo-finance');
const AlphaVantageService = require('./alpha-vantage');
const FinnhubService = require('./finnhub');
const apiKeys = require('../config/api-keys');

class DataAggregator {
  constructor() {
    this.cache = new NodeCache({ stdTTL: Constants.CACHE.TTL_MINUTES * 60 });
    this.yf = YahooFinanceService;
    this.av = new AlphaVantageService(apiKeys.ALPHA_VANTAGE);
    this.finnhub = apiKeys.FINNHUB ? new FinnhubService(apiKeys.FINNHUB) : null;
    this.requestQueue = [];
    this.isProcessing = false;
  }

  /**
   * Generate cache key
   */
  getCacheKey(type, symbol, params = {}) {
    const paramStr = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join('|');
    return `${Constants.CACHE.KEY_PREFIX}${type}:${symbol}${paramStr ? ':' + paramStr : ''}`;
  }

  /**
   * Get all aggregated data for a stock
   * Primary entry point for analysis
   */
  async getStockAnalysisData(symbol, options = {}) {
    try {
      const normalizedSymbol = symbol.toUpperCase();
      logger.info(`Getting aggregated data for ${normalizedSymbol}`);

      // Check cache first
      const cacheKey = this.getCacheKey('analysis', normalizedSymbol);
      const cached = this.cache.get(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${normalizedSymbol}`);
        return cached;
      }

      // Fetch data in parallel
      const [quote, fundamentals, historicalData] = await Promise.all([
        this.getQuote(normalizedSymbol).catch((e) => {
          logger.warn(`Failed to get quote: ${e.message}`);
          return null;
        }),
        this.getFundamentals(normalizedSymbol).catch((e) => {
          logger.warn(`Failed to get fundamentals: ${e.message}`);
          return null;
        }),
        this.getHistoricalData(normalizedSymbol, 365).catch((e) => {
          logger.warn(`Failed to get historical data: ${e.message}`);
          return null;
        }),
      ]);

      if (!quote && !historicalData) {
        throw new Error(`Insufficient data for ${normalizedSymbol}`);
      }

      const aggregatedData = {
        symbol: normalizedSymbol,
        quote: quote || {},
        fundamentals: fundamentals || {},
        historicalData: historicalData || [],
        timestamp: new Date().toISOString(),
        dataQuality: {
          hasQuote: !!quote,
          hasFundamentals: !!fundamentals,
          hasHistorical: !!historicalData && historicalData.length > 0,
          sources: this.finnhub ? ['Finnhub', 'Yahoo Finance', 'Alpha Vantage'] : ['Yahoo Finance', 'Alpha Vantage'],
        },
      };

      // Cache the aggregated data
      this.cache.set(cacheKey, aggregatedData, Constants.CACHE.TECHNICAL_DATA_TTL);

      logger.info(`Successfully aggregated data for ${normalizedSymbol}`);
      return aggregatedData;
    } catch (error) {
      logger.error(`Failed to aggregate data for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Get quote data (current price and basic info)
   */
  async getQuote(symbol) {
    const cacheKey = this.getCacheKey('quote', symbol);
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      let quote = null;

      // Try Finnhub first (primary source)
      if (this.finnhub) {
        try {
          quote = await this.finnhub.getQuote(symbol);
          logger.info(`Got quote from Finnhub for ${symbol}`);
          this.cache.set(cacheKey, quote, Constants.CACHE.TECHNICAL_DATA_TTL);
          return quote;
        } catch (fError) {
          logger.warn(`Finnhub failed, trying Alpha Vantage: ${fError.message}`);
        }
      }

      // Fallback to Alpha Vantage
      quote = await this.av.getGlobalQuote(symbol);
      this.cache.set(cacheKey, quote, Constants.CACHE.TECHNICAL_DATA_TTL);
      return quote;
    } catch (error) {
      logger.error(`Failed to fetch quote: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get fundamental data (earnings, revenue, margins, etc.)
   */
  async getFundamentals(symbol) {
    const cacheKey = this.getCacheKey('fundamentals', symbol);
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const fundamentals = await this.yf.getFundamentals(symbol);
      this.cache.set(cacheKey, fundamentals, Constants.CACHE.FUNDAMENTAL_DATA_TTL);
      return fundamentals;
    } catch (error) {
      logger.error(`Failed to fetch fundamentals: ${error.message}`);
      // Return empty object rather than throwing
      return {};
    }
  }

  /**
   * Get historical OHLCV data
   */
  async getHistoricalData(symbol, days = 365) {
    const cacheKey = this.getCacheKey('historical', symbol, { days });
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      let data = null;

      // Try Finnhub first (primary source)
      if (this.finnhub) {
        try {
          data = await this.finnhub.getCandleSticks(symbol, 'D');
          if (data && data.length > 0) {
            logger.info(`Got historical data from Finnhub for ${symbol}`);
            this.cache.set(cacheKey, data, Constants.CACHE.TECHNICAL_DATA_TTL);
            return data;
          }
        } catch (fError) {
          logger.warn(`Finnhub candlesticks failed: ${fError.message}`);
        }
      }

      // Try Yahoo Finance
      try {
        data = await this.yf.getHistoricalData(symbol, days);
        if (data && data.length > 0) {
          logger.info(`Got historical data from Yahoo Finance for ${symbol}`);
          this.cache.set(cacheKey, data, Constants.CACHE.TECHNICAL_DATA_TTL);
          return data;
        }
      } catch (yError) {
        logger.warn(`Yahoo Finance failed: ${yError.message}`);
      }

      // Fallback to Alpha Vantage
      logger.info(`Trying Alpha Vantage for historical data of ${symbol}`);
      const avData = await this.av.getDailyTimeSeries(symbol);
      if (avData && avData.length > 0) {
        this.cache.set(cacheKey, avData, Constants.CACHE.TECHNICAL_DATA_TTL);
        return avData;
      }

      // Return empty array if no data found
      logger.warn(`No historical data found for ${symbol}`);
      return [];
    } catch (error) {
      logger.error(`Failed to fetch historical data: ${error.message}`);
      throw error;
    }
  }

  /**
   * Clear cache for a symbol (force refresh)
   */
  clearCache(symbol) {
    const keysToDelete = this.cache.keys().filter((key) => key.includes(symbol));
    keysToDelete.forEach((key) => this.cache.del(key));
    logger.debug(`Cleared ${keysToDelete.length} cache entries for ${symbol}`);
    return keysToDelete.length;
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      keys: this.cache.keys().length,
      stats: this.cache.getStats(),
    };
  }

  /**
   * Get data quality report for debugging
   */
  getDataQualityReport(aggregatedData) {
    const { quote, fundamentals, historicalData } = aggregatedData;

    return {
      quote: {
        hasPrice: !!quote.currentPrice,
        hasVolume: !!quote.volume,
        priceValid: quote.currentPrice > 0,
      },
      fundamentals: {
        hasEPS: !!fundamentals.earningsGrowth,
        hasRevenue: !!fundamentals.revenueGrowth,
        hasMargins: !!fundamentals.profitMargins,
        hasROE: !!fundamentals.returnOnEquity,
      },
      historical: {
        dataPoints: historicalData.length,
        spanDays: historicalData.length,
        hasVolume: historicalData.some((d) => d.volume > 0),
        pricesValid: historicalData.every((d) => d.close > 0),
      },
    };
  }
}

module.exports = new DataAggregator();
