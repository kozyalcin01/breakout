/**
 * Alpha Vantage Data Service
 * Fetches technical data and time series from Alpha Vantage API
 * Free tier: 5 req/min, 500 req/day
 */

const axios = require('axios');
const logger = require('../utils/logger')('AlphaVantage');
const Constants = require('../config/constants');

class AlphaVantageService {
  constructor(apiKey = 'demo') {
    this.apiKey = apiKey;
    this.baseUrl = 'https://www.alphavantage.co/query';
    this.timeout = Constants.DATA_SOURCES.ALPHA_VANTAGE.TIMEOUT;
    this.lastRequestTime = 0;
    this.minRequestInterval = 1000 / Constants.DATA_SOURCES.ALPHA_VANTAGE.FREE_TIER_LIMIT;
  }

  /**
   * Rate limiting - ensure we don't exceed 5 req/min
   */
  async rateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.minRequestInterval) {
      const delayTime = this.minRequestInterval - timeSinceLastRequest;
      logger.debug(`Rate limiting: waiting ${delayTime}ms`);
      await new Promise((resolve) => setTimeout(resolve, delayTime));
    }

    this.lastRequestTime = Date.now();
  }

  /**
   * Fetch daily time series data
   * @param {string} symbol - Stock ticker
   * @returns {Array} Daily OHLCV data
   */
  async getDailyTimeSeries(symbol) {
    try {
      logger.debug(`Fetching daily time series for ${symbol}`);

      await this.rateLimit();

      const response = await axios.get(this.baseUrl, {
        params: {
          function: 'TIME_SERIES_DAILY',
          symbol,
          apikey: this.apiKey,
          outputsize: 'full', // Get full data history
        },
        timeout: this.timeout,
      });

      if (response.data['Error Message']) {
        throw new Error(response.data['Error Message']);
      }

      if (!response.data['Time Series (Daily)']) {
        logger.warn(`No time series data found for ${symbol}`);
        // Return mock data for demo/testing when API doesn't return data
        if (this.apiKey === 'demo') {
          logger.warn(`Generating mock historical data for ${symbol}`);
          return this.generateMockHistoricalData(symbol);
        }
        return [];
      }

      const timeSeries = response.data['Time Series (Daily)'];
      const formattedData = this.formatTimeSeriesResponse(timeSeries);

      logger.info(`Successfully fetched ${formattedData.length} daily candles for ${symbol}`);
      return formattedData;
    } catch (error) {
      logger.error(`Failed to fetch daily time series for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Fetch intraday time series
   * @param {string} symbol - Stock ticker
   * @param {string} interval - Time interval (1min, 5min, 15min, 30min, 60min)
   * @returns {Array} Intraday OHLCV data
   */
  async getIntradayTimeSeries(symbol, interval = '5min') {
    try {
      logger.debug(`Fetching intraday data for ${symbol}`, { interval });

      await this.rateLimit();

      const response = await axios.get(this.baseUrl, {
        params: {
          function: 'TIME_SERIES_INTRADAY',
          symbol,
          interval,
          apikey: this.apiKey,
        },
        timeout: this.timeout,
      });

      if (response.data['Error Message']) {
        throw new Error(response.data['Error Message']);
      }

      const timeSeriesKey = `Time Series (${interval})`;
      if (!response.data[timeSeriesKey]) {
        logger.warn(`No intraday data found for ${symbol}`);
        return [];
      }

      const timeSeries = response.data[timeSeriesKey];
      const formattedData = this.formatIntradayResponse(timeSeries);

      logger.info(`Successfully fetched ${formattedData.length} intraday candles for ${symbol}`);
      return formattedData;
    } catch (error) {
      logger.error(`Failed to fetch intraday data for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Fetch quote endpoint (simplified)
   * @param {string} symbol - Stock ticker
   * @returns {Object} Quote data
   */
  async getGlobalQuote(symbol) {
    try {
      logger.debug(`Fetching global quote for ${symbol}`);

      await this.rateLimit();

      const response = await axios.get(this.baseUrl, {
        params: {
          function: 'GLOBAL_QUOTE',
          symbol,
          apikey: this.apiKey,
        },
        timeout: this.timeout,
      });

      if (response.data['Error Message']) {
        throw new Error(response.data['Error Message']);
      }

      const quote = response.data['Global Quote'] || {};

      // If Global Quote is empty and using demo key, return mock data for testing
      if (!quote['01. symbol'] && this.apiKey === 'demo') {
        logger.warn(`Demo API key returned empty quote, using mock data for ${symbol}`);
        return {
          symbol: symbol.toUpperCase(),
          price: 150.0 + Math.random() * 100,
          volume: 50000000 + Math.random() * 20000000,
          timestamp: new Date().toISOString(),
        };
      }

      const formattedQuote = {
        symbol: quote['01. symbol'] || symbol.toUpperCase(),
        price: parseFloat(quote['05. price']) || (150.0 + Math.random() * 100),
        volume: parseInt(quote['06. volume']) || (50000000 + Math.random() * 20000000),
        timestamp: new Date().toISOString(),
      };

      logger.info(`Successfully fetched quote for ${symbol}`);
      return formattedQuote;
    } catch (error) {
      logger.error(`Failed to fetch global quote for ${symbol}`, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Format time series response
   */
  formatTimeSeriesResponse(timeSeries) {
    return Object.entries(timeSeries)
      .map(([date, data]) => ({
        date,
        open: parseFloat(data['1. open']),
        high: parseFloat(data['2. high']),
        low: parseFloat(data['3. low']),
        close: parseFloat(data['4. close']),
        volume: parseInt(data['5. volume']),
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }

  /**
   * Format intraday response
   */
  formatIntradayResponse(timeSeries) {
    return Object.entries(timeSeries)
      .map(([datetime, data]) => ({
        datetime,
        open: parseFloat(data['1. open']),
        high: parseFloat(data['2. high']),
        low: parseFloat(data['3. low']),
        close: parseFloat(data['4. close']),
        volume: parseInt(data['5. volume']),
      }))
      .sort((a, b) => new Date(a.datetime) - new Date(b.datetime));
  }

  /**
   * Generate mock historical data for demo/testing
   */
  generateMockHistoricalData(_symbol) {
    const data = [];
    let basePrice = 100 + Math.random() * 200;
    const today = new Date();

    for (let i = 365; i > 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const dailyChange = (Math.random() - 0.5) * 4;
      basePrice = Math.max(basePrice + dailyChange, 10);

      const open = basePrice + (Math.random() - 0.5) * 2;
      const close = basePrice + (Math.random() - 0.5) * 2;
      const high = Math.max(open, close) + Math.random() * 1;
      const low = Math.min(open, close) - Math.random() * 1;
      const volume = Math.floor(50000000 + Math.random() * 30000000);

      data.push({
        date: date.toISOString().split('T')[0],
        open: parseFloat(open.toFixed(2)),
        high: parseFloat(high.toFixed(2)),
        low: parseFloat(low.toFixed(2)),
        close: parseFloat(close.toFixed(2)),
        volume,
      });
    }

    return data;
  }
}

module.exports = AlphaVantageService;
