/**
 * Finnhub API Service
 * Real-time stock market data
 */

const axios = require('axios');
const logger = require('../utils/logger')('FinnhubService');

class FinnhubService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseUrl = 'https://finnhub.io/api/v1';
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
    });
  }

  /**
   * Get real-time quote data
   */
  async getQuote(symbol) {
    try {
      const response = await this.client.get('/quote', {
        params: {
          symbol: symbol.toUpperCase(),
          token: this.apiKey,
        },
      });

      const data = response.data;
      return {
        symbol: symbol.toUpperCase(),
        currentPrice: data.c,
        dayHigh: data.h,
        dayLow: data.l,
        open: data.o,
        previousClose: data.pc,
        volume: data.v || 0,
        timestamp: new Date(data.t * 1000).toISOString(),
        source: 'Finnhub',
      };
    } catch (error) {
      logger.error(`Failed to fetch quote from Finnhub: ${error.message}`);
      throw new Error(`Finnhub quote error: ${error.message}`, { cause: error });
    }
  }

  /**
   * Get company profile
   */
  async getCompanyProfile(symbol) {
    try {
      const response = await this.client.get('/stock/profile2', {
        params: {
          symbol: symbol.toUpperCase(),
          token: this.apiKey,
        },
      });

      const data = response.data;
      return {
        symbol: symbol.toUpperCase(),
        name: data.name,
        exchange: data.exchange,
        industry: data.finnhubIndustry,
        marketCap: data.marketCapitalization,
        employees: data.employees,
        weburl: data.weburl,
      };
    } catch (error) {
      logger.warn(`Failed to fetch company profile: ${error.message}`);
      return {};
    }
  }

  /**
   * Get company earnings data
   */
  async getEarnings(symbol) {
    try {
      const response = await this.client.get('/stock/earnings', {
        params: {
          symbol: symbol.toUpperCase(),
          token: this.apiKey,
        },
      });

      const earnings = response.data;
      if (!earnings || earnings.length === 0) {
        return {
          eps: 0,
          surprise: 0,
          surpisePercent: 0,
        };
      }

      const latest = earnings[earnings.length - 1];
      return {
        eps: latest.epsActual || 0,
        surprise: latest.surprise || 0,
        surprisePercent: latest.surprisePercent || 0,
        quarter: latest.quarter,
        year: latest.year,
      };
    } catch (error) {
      logger.warn(`Failed to fetch earnings: ${error.message}`);
      return {};
    }
  }

  /**
   * Get company news
   */
  async getNews(symbol, limit = 5) {
    try {
      const response = await this.client.get('/company-news', {
        params: {
          symbol: symbol.toUpperCase(),
          from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split('T')[0],
          to: new Date().toISOString().split('T')[0],
          token: this.apiKey,
        },
      });

      return response.data.slice(0, limit).map((item) => ({
        headline: item.headline,
        summary: item.summary,
        source: item.source,
        url: item.url,
        image: item.image,
        datetime: new Date(item.datetime * 1000).toISOString(),
      }));
    } catch (error) {
      logger.warn(`Failed to fetch news: ${error.message}`);
      return [];
    }
  }

  /**
   * Get technical indicators (SMA, EMA, RSI, MACD, BB)
   */
  async getTechnicalIndicator(symbol, indicator = 'sma', resolution = 'D') {
    try {
      const response = await this.client.get(`/technical-indicator`, {
        params: {
          symbol: symbol.toUpperCase(),
          resolution: resolution,
          from: Math.floor(
            (Date.now() - 365 * 24 * 60 * 60 * 1000) / 1000
          ),
          to: Math.floor(Date.now() / 1000),
          indicator: indicator,
          timeperiod: 14,
          token: this.apiKey,
        },
      });

      return response.data;
    } catch (error) {
      logger.warn(`Failed to fetch technical indicator: ${error.message}`);
      return null;
    }
  }

  /**
   * Get candlestick data (OHLCV)
   */
  async getCandleSticks(symbol, resolution = 'D', fromDate = null) {
    try {
      const from = fromDate
        ? Math.floor(new Date(fromDate).getTime() / 1000)
        : Math.floor((Date.now() - 365 * 24 * 60 * 60 * 1000) / 1000);

      const to = Math.floor(Date.now() / 1000);

      const response = await this.client.get('/stock/candle', {
        params: {
          symbol: symbol.toUpperCase(),
          resolution: resolution,
          from: from,
          to: to,
          token: this.apiKey,
        },
      });

      if (response.data.s !== 'ok') {
        logger.warn(`No candle data for ${symbol}`);
        return [];
      }

      // Transform to standard format
      const candles = [];
      for (let i = 0; i < response.data.c.length; i++) {
        candles.push({
          timestamp: new Date(response.data.t[i] * 1000).toISOString(),
          open: response.data.o[i],
          high: response.data.h[i],
          low: response.data.l[i],
          close: response.data.c[i],
          volume: response.data.v[i],
        });
      }

      return candles.reverse(); // Return oldest first
    } catch (error) {
      logger.warn(`Failed to fetch candle sticks: ${error.message}`);
      return [];
    }
  }
}

module.exports = FinnhubService;
