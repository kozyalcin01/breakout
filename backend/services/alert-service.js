/**
 * Alert Service
 * Monitors a watchlist of stocks and broadcasts real-time SEPA signals using Server-Sent Events (SSE).
 */

const logger = require('../utils/logger')('AlertService');
const DataAggregator = require('./data-aggregator');

class AlertService {
  constructor() {
    this.clients = new Set();
    this.watchlist = new Set();
    this.pollingInterval = null;
    this.POLL_RATE_MS = 5 * 60 * 1000; // Poll every 5 minutes by default
    this.lastSignals = new Map(); // Store last signal to prevent duplicate spam
  }

  /**
   * Start the background polling loop
   */
  start() {
    if (this.pollingInterval) return;
    logger.info(`Starting Alert Service polling (Rate: ${this.POLL_RATE_MS}ms)`);
    this.pollingInterval = setInterval(() => this.pollWatchlist(), this.POLL_RATE_MS);
    // Initial poll
    this.pollWatchlist();
  }

  /**
   * Stop the background polling loop
   */
  stop() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
      logger.info('Stopped Alert Service polling');
    }
  }

  /**
   * Add a new SSE client
   */
  addClient(res) {
    this.clients.add(res);
    logger.debug(`Client connected. Total clients: ${this.clients.size}`);

    // Remove client on connection close
    res.on('close', () => {
      this.clients.delete(res);
      logger.debug(`Client disconnected. Total clients: ${this.clients.size}`);
    });
    
    // Send immediate state update to new client
    this.sendToClient(res, 'watchlist_update', Array.from(this.watchlist));
  }

  /**
   * Add a symbol to the watchlist
   */
  addToWatchlist(symbol) {
    const normalized = symbol.toUpperCase();
    if (!this.watchlist.has(normalized)) {
      this.watchlist.add(normalized);
      logger.info(`Added ${normalized} to alert watchlist`);
      this.broadcast('watchlist_update', Array.from(this.watchlist));
      
      // Kick off an immediate analysis for the newly added symbol
      this.analyzeSymbol(normalized);
      return true;
    }
    return false;
  }

  /**
   * Remove a symbol from the watchlist
   */
  removeFromWatchlist(symbol) {
    const normalized = symbol.toUpperCase();
    if (this.watchlist.has(normalized)) {
      this.watchlist.delete(normalized);
      this.lastSignals.delete(normalized);
      logger.info(`Removed ${normalized} from alert watchlist`);
      this.broadcast('watchlist_update', Array.from(this.watchlist));
      return true;
    }
    return false;
  }

  /**
   * Get current watchlist
   */
  getWatchlist() {
    return Array.from(this.watchlist);
  }

  /**
   * Poll all watchlisted symbols
   */
  async pollWatchlist() {
    if (this.watchlist.size === 0 || this.clients.size === 0) {
      return; // No need to poll if no one is watching or no symbols to watch
    }

    logger.debug(`Polling ${this.watchlist.size} symbols for alerts...`);
    
    for (const symbol of this.watchlist) {
      try {
        await this.analyzeSymbol(symbol);
      } catch (error) {
        logger.error(`Error polling ${symbol}: ${error.message}`);
      }
    }
  }

  /**
   * Analyze a single symbol and broadcast alerts if needed
   */
  async analyzeSymbol(symbol) {
    // 1. Force cache clear to ensure fresh data for alerts
    DataAggregator.clearCache(symbol);
    
    // 2. Fetch fresh data
    const data = await DataAggregator.getStockAnalysisData(symbol);
    
    // Use simplified backend analysis for alert detection
    const currentPrice = data.quote?.currentPrice || data.quote?.price || 0;
    
    const historicalData = data.historicalData;
    if (!historicalData || historicalData.length < 50) return;
    
    // Very simplified technical analysis for alert generation
    const closes = historicalData.map((d) => d.close || d.Close || d.adjClose || 0);
    const highs = historicalData.map((d) => d.high || d.High || 0);
    
    // Last 20 days high = resistance
    const recentHighs = highs.slice(highs.length - 20, highs.length - 1);
    const resistance = Math.max(...recentHighs);
    
    // Current price breakout check
    const isBreakout = currentPrice > resistance;
    
    // Generate an alert signal
    let signalData = null;
    
    if (isBreakout) {
      signalData = {
        symbol: symbol,
        type: 'BUY',
        severity: 'HIGH',
        price: currentPrice,
        message: `${symbol} is breaking out above recent resistance of $${resistance.toFixed(2)}`,
        timestamp: new Date().toISOString()
      };
    } else if (currentPrice < closes[closes.length - 20] * 0.95) {
      // 5% drop from 20 days ago
      signalData = {
        symbol: symbol,
        type: 'SELL',
        severity: 'MEDIUM',
        price: currentPrice,
        message: `${symbol} dropped 5% below its recent levels. Monitor for distribution.`,
        timestamp: new Date().toISOString()
      };
    }
    
    // Broadcast if signal exists and is different from the last broadcasted signal
    if (signalData) {
      const lastSignal = this.lastSignals.get(symbol);
      // Only broadcast if the signal type changed, or if it's been more than 1 hour since the last exact same signal
      if (!lastSignal || lastSignal.type !== signalData.type || (Date.now() - new Date(lastSignal.timestamp).getTime() > 3600000)) {
        this.lastSignals.set(symbol, signalData);
        logger.info(`Generated ${signalData.type} alert for ${symbol}`);
        this.broadcast('alert', signalData);
      }
    }
  }

  /**
   * Broadcast an event to all connected SSE clients
   */
  broadcast(event, data) {
    this.clients.forEach(client => {
      this.sendToClient(client, event, data);
    });
  }

  /**
   * Send event payload to a specific SSE client
   */
  sendToClient(res, event, data) {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }
}

// Export a singleton instance
module.exports = new AlertService();
