/**
 * API Service
 * Handles all communication with backend
 * Provides clean interface for data fetching
 */

class APIService {
  constructor(baseURL = CONFIG.API.BASE_URL) {
    this.baseURL = baseURL;
    this.timeout = CONFIG.API.TIMEOUT;
  }

  /**
   * Generic fetch wrapper with timeout and error handling
   */
  async fetch(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timeout. Please try again.');
      }
      throw error;
    }
  }

  /**
   * Get stock quote (current price)
   */
  async getQuote(symbol) {
    return this.fetch(`/stock/${symbol.toUpperCase()}/quote`);
  }

  /**
   * Get fundamental data
   */
  async getFundamentals(symbol) {
    return this.fetch(`/stock/${symbol.toUpperCase()}/fundamentals`);
  }

  /**
   * Get historical data
   */
  async getHistoricalData(symbol, days = 365, limit = 100) {
    return this.fetch(`/stock/${symbol.toUpperCase()}/history?days=${days}&limit=${limit}`);
  }

  /**
   * Get aggregated analysis data (all-in-one call)
   */
  async getStockAnalysisData(symbol) {
    return this.fetch(`/stock/${symbol.toUpperCase()}/data`);
  }

  /**
   * Force refresh cache for a stock
   */
  async refreshStock(symbol) {
    return this.fetch(`/stock/${symbol.toUpperCase()}/refresh`, {
      method: 'POST',
    });
  }

  /**
   * Get extended historical data for backtesting
   */
  async getBacktestData(symbol, days = 730) {
    return this.fetch(`/backtest/${symbol.toUpperCase()}?days=${days}`);
  }

  /**
   * Screen multiple stocks in batch
   */
  async screenStocks(tickers) {
    return this.fetch('/screener/batch', {
      method: 'POST',
      body: { tickers },
    });
  }

  /**
   * Get health status of backend
   */
  async getHealth() {
    return fetch(`${this.baseURL.replace('/api', '')}/health`).then((r) => r.json());
  }
}

// Create singleton instance
const apiService = new APIService();
