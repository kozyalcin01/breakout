/**
 * Frontend Configuration
 * Constants and settings for the client-side application
 */

const CONFIG = {
  // API Configuration
  API: {
    BASE_URL: 'http://localhost:3001/api',
    TIMEOUT: 30000, // milliseconds
  },

  // SEPA Strategy Parameters
  SEPA: {
    RS_THRESHOLDS: {
      MARKET_LEADER: 70,
      TOP_COMPETITOR: 60,
      AVERAGE: 40,
    },
    EPS_GROWTH: {
      EXCEPTIONAL: 50,
      STRONG: 25,
      MODERATE: 10,
    },
    MIN_REWARD_RATIO: 2, // 1:2 risk/reward minimum
    TECHNICAL: {
      MIN_VOLUME_MULTIPLE: 1.5, // Volume must be 1.5x average
    },
  },

  // Technical Analysis
  TECHNICAL: {
    MA_FAST: 50,
    MA_SLOW: 200,
    VOLUME_WINDOW: 20,
  },

  // UI Configuration
  UI: {
    DEFAULT_CHART_PERIOD: 365, // days
    CHART_HEIGHT: 400,
    COLOR_BUY: '#10b981', // green
    COLOR_SELL: '#ef4444', // red
    COLOR_NEUTRAL: '#6b7280', // gray
    COLOR_POSITIVE: '#3b82f6', // blue
    COLOR_NEGATIVE: '#f97316', // orange
  },

  // Stock Categories
  CATEGORIES: {
    MARKET_LEADER: 'Market Leader',
    TOP_COMPETITOR: 'Top Competitor',
    INSTITUTIONAL_FAVORITE: 'Institutional Favorite',
    TURNAROUND: 'Turnaround',
    CYCLICAL: 'Cyclical',
    LAGGARD: 'Laggard',
  },

  // Lifecycle Stages
  LIFECYCLE: {
    ACCUMULATION: 'Accumulation',
    MARKUP: 'Markup',
    DISTRIBUTION: 'Distribution',
    MARKDOWN: 'Markdown',
  },

  // Storage Keys
  STORAGE: {
    RECENT_TICKERS: 'sepa_recent_tickers',
    USER_PREFERENCES: 'sepa_preferences',
    WATCHLIST: 'sepa_watchlist',
    PORTFOLIO: 'sepa_portfolio',
    JOURNAL: 'sepa_journal',
  },

  // Signal Confidence Levels
  SIGNAL_CONFIDENCE: {
    STRONG_BUY: 90,
    BUY: 70,
    HOLD: 50,
    SELL: 30,
  },
};

// Export for both ES6 modules and global scope
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
window.CONFIG = CONFIG;
