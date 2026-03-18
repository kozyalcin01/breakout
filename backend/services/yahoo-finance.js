/**
 * Yahoo Finance Data Service
 * Fetches historical OHLCV data and fundamentals using free Yahoo Finance API
 */

const axios = require('axios');
const logger = require('../utils/logger')('YahooFinance');
const Constants = require('../config/constants');

class YahooFinanceService {
  constructor() {
    this.baseUrl = 'https://query1.finance.yahoo.com';
    this.timeout = Constants.DATA_SOURCES.YAHOO_FINANCE.TIMEOUT;
  }

  /**
   * Fetch historical OHLCV data using chart endpoint
   * @param {string} symbol - Stock ticker
   * @param {number} days - Number of days of history (default 365)
   * @returns {Array} Array of OHLCV candles
   */
  async getHistoricalData(symbol, days = 365) {
    try {
      logger.debug(`Fetching historical data for ${symbol}`, { days });

      const period2 = Math.floor(Date.now() / 1000);
      const period1 = Math.floor((Date.now() - days * 24 * 60 * 60 * 1000) / 1000);

      const url = `${this.baseUrl}/v8/finance/chart/${symbol}`;

      const response = await axios.get(url, {
        params: {
          period1,
          period2,
          interval: '1d',
          includePrePost: false,
          events: 'div,splits',
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        },
        timeout: this.timeout,
      });

      const result = response.data?.chart?.result?.[0];
      if (!result) {
        throw new Error('Invalid response from Yahoo Finance chart API');
      }

      const timestamps = result.timestamp || [];
      const quotes = result.indicators?.quote?.[0] || {};
      const adjClose = result.indicators?.adjclose?.[0]?.adjclose || [];

      if (timestamps.length === 0) {
        throw new Error(`No historical data available for ${symbol}`);
      }

      // Build OHLCV array
      const historicalData = timestamps.map((ts, i) => ({
        date: new Date(ts * 1000).toISOString().split('T')[0],
        timestamp: ts,
        open: quotes.open?.[i] ?? null,
        high: quotes.high?.[i] ?? null,
        low: quotes.low?.[i] ?? null,
        close: quotes.close?.[i] ?? null,
        adjClose: adjClose[i] ?? quotes.close?.[i] ?? null,
        volume: quotes.volume?.[i] ?? 0,
      })).filter(d => d.close !== null && d.open !== null);

      logger.info(`Successfully fetched ${historicalData.length} candles for ${symbol}`);
      return historicalData;
    } catch (error) {
      logger.error(`Failed to fetch historical data for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Fetch current quote and basic info
   * @param {string} symbol - Stock ticker
   * @returns {Object} Current quote data
   */
  async getQuote(symbol) {
    try {
      logger.debug(`Fetching quote for ${symbol}`);

      const url = `${this.baseUrl}/v8/finance/chart/${symbol}`;

      const response = await axios.get(url, {
        params: {
          interval: '1d',
          range: '5d',
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        },
        timeout: this.timeout,
      });

      const result = response.data?.chart?.result?.[0];
      if (!result) {
        throw new Error('Invalid response from Yahoo Finance');
      }

      const meta = result.meta || {};
      const quotes = result.indicators?.quote?.[0] || {};
      const timestamps = result.timestamp || [];
      const lastIdx = timestamps.length - 1;

      const quote = {
        symbol: meta.symbol || symbol,
        currentPrice: meta.regularMarketPrice || quotes.close?.[lastIdx],
        regularMarketPrice: meta.regularMarketPrice || quotes.close?.[lastIdx],
        previousClose: meta.previousClose || meta.chartPreviousClose,
        open: quotes.open?.[lastIdx],
        dayHigh: quotes.high?.[lastIdx],
        dayLow: quotes.low?.[lastIdx],
        fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh,
        fiftyTwoWeekLow: meta.fiftyTwoWeekLow,
        volume: quotes.volume?.[lastIdx],
        averageVolume: meta.averageDailyVolume3Month,
        marketCap: null, // Not available from chart endpoint
        timestamp: new Date().toISOString(),
      };

      logger.info(`Successfully fetched quote for ${symbol}`);
      return quote;
    } catch (error) {
      logger.error(`Failed to fetch quote for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Fetch fundamental data
   * @param {string} symbol - Stock ticker
   * @returns {Object} Fundamental metrics
   */
  async getFundamentals(symbol) {
    try {
      logger.debug(`Fetching fundamentals for ${symbol}`);

      const url = `${this.baseUrl}/v10/finance/quoteSummary/${symbol}`;

      const response = await axios.get(url, {
        params: {
          modules: 'financialData,defaultKeyStatistics,earnings',
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        },
        timeout: this.timeout,
      });

      if (!response.data.quoteSummary?.result?.[0]) {
        throw new Error('Invalid response from Yahoo Finance');
      }

      const data = response.data.quoteSummary.result[0];
      const fundamentals = this.formatFundamentalsResponse(data);

      logger.info(`Successfully fetched fundamentals for ${symbol}`);
      return fundamentals;
    } catch (error) {
      logger.error(`Failed to fetch fundamentals for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Format fundamentals response
   */
  formatFundamentalsResponse(data) {
    const financialData = data.financialData || {};
    const keyStats = data.defaultKeyStatistics || {};
    const earnings = data.earnings || {};

    return {
      revenuePerShare: financialData.revenuePerShare?.raw,
      profitMargins: financialData.profitMargins?.raw,
      grossMargins: financialData.grossMargins?.raw,
      operatingMargins: financialData.operatingMargins?.raw,
      returnOnAssets: financialData.returnOnAssets?.raw,
      returnOnEquity: financialData.returnOnEquity?.raw,
      debtToEquity: keyStats.debtToEquity?.raw,
      currentRatio: keyStats.currentRatio?.raw,
      quickRatio: keyStats.quickRatio?.raw,
      earningsGrowth: financialData.earningsGrowth?.raw,
      revenueGrowth: financialData.revenueGrowth?.raw,
      earnings: earnings.earningsChart?.quarterly?.map((q) => ({
        period: q.date,
        estimate: q.estimate?.raw,
        actual: q.actual?.raw,
      })),
      timestamp: new Date().toISOString(),
    };
  }
}

module.exports = new YahooFinanceService();
