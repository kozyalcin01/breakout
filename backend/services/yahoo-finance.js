/**
 * Yahoo Finance Data Service
 * Fetches historical data and fundamentals using free Yahoo Finance API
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
   * Fetch historical OHLCV data
   * @param {string} symbol - Stock ticker
   * @param {number} days - Number of days of history (default 365)
   * @returns {Array} Array of OHLCV candles
   */
  async getHistoricalData(symbol, days = 365) {
    try {
      logger.debug(`Fetching historical data for ${symbol}`, { days });

      const end = Math.floor(Date.now() / 1000);
      const start = Math.floor((Date.now() - days * 24 * 60 * 60 * 1000) / 1000);

      const url = `${this.baseUrl}/v10/finance/quoteSummary/${symbol}`;

      const response = await axios.get(url, {
        params: {
          modules: 'price,summaryDetail',
        },
        timeout: this.timeout,
      });

      if (!response.data.quoteSummary?.result?.[0]) {
        throw new Error('Invalid response from Yahoo Finance');
      }

      const data = response.data.quoteSummary.result[0];

      // Format response
      const historicalData = this.formatHistoricalResponse(data, symbol);

      logger.info(`Successfully fetched historical data for ${symbol}`);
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

      const url = `${this.baseUrl}/v10/finance/quoteSummary/${symbol}`;

      const response = await axios.get(url, {
        params: {
          modules: 'price,summaryDetail,assetProfile,financialData',
        },
        timeout: this.timeout,
      });

      if (!response.data.quoteSummary?.result?.[0]) {
        throw new Error('Invalid response from Yahoo Finance');
      }

      const data = response.data.quoteSummary.result[0];
      const quote = this.formatQuoteResponse(data);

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
   * Format historical data response
   */
  formatHistoricalResponse(data, symbol) {
    const priceData = data.price || {};
    const summaryData = data.summaryDetail || {};

    return {
      symbol,
      currentPrice: priceData.currentPrice?.raw,
      regularMarketPrice: priceData.regularMarketPrice?.raw,
      previousClose: priceData.previousClose?.raw,
      open: priceData.open?.raw,
      bid: priceData.bid?.raw,
      ask: priceData.ask?.raw,
      dayHigh: priceData.dayHigh?.raw,
      dayLow: priceData.dayLow?.raw,
      fiftyTwoWeekHigh: priceData.fiftyTwoWeekHigh?.raw,
      fiftyTwoWeekLow: priceData.fiftyTwoWeekLow?.raw,
      marketCap: summaryData.marketCap?.raw,
      volume: summaryData.volume?.raw,
      averageVolume: summaryData.averageVolume?.raw,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Format quote response
   */
  formatQuoteResponse(data) {
    return this.formatHistoricalResponse(data, data.price?.symbol);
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
      earningsGrowth: keyStats.earningsGrowth?.raw,
      revenueGrowth: keyStats.revenueGrowth?.raw,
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
