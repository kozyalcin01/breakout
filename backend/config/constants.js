/**
 * Application Constants
 * Centralized configuration for all strategy parameters
 */

module.exports = {
  // SEPA Strategy Parameters
  SEPA: {
    // Relative Strength thresholds
    RS_THRESHOLDS: {
      MARKET_LEADER: 70,
      TOP_COMPETITOR: 60,
      AVERAGE: 40,
      LAGGARD: 0,
    },

    // EPS Growth thresholds
    EPS_GROWTH: {
      EXCEPTIONAL: 50,
      STRONG: 25,
      MODERATE: 10,
      WEAK: 0,
    },

    // Fundamental requirements
    FUNDAMENTALS: {
      MIN_REVENUE_GROWTH: 5, // percent
      MIN_EPS_GROWTH: 10, // percent
      MIN_MARGIN_EXPANSION: true, // boolean - margins should be improving
    },

    // Technical confirmation rules
    TECHNICAL: {
      MIN_VOLUME_MULTIPLE: 1.5, // Volume should be 1.5x average
      BREAKOUT_VOLUME_THRESHOLD: 20, // days to compare against
      MA50_ABOVE_MA200: true, // Required for uptrend
      PIVOT_BREAK_REQUIRED: true,
    },

    // Risk management
    RISK: {
      MAX_RISK_PER_TRADE: 2, // percent of account
      MIN_REWARD_RATIO: 2, // minimum 1:2 risk/reward
      MAX_POSITION_RISK: 3, // percent of account
      DEFAULT_ACCOUNT_SIZE: 100000, // dollars
    },
  },

  // Technical Analysis Constants
  TECHNICAL: {
    // Moving averages
    MA_FAST: 50,
    MA_SLOW: 200,

    // Support/Resistance
    MAX_RESISTANCE_LEVELS: 3,
    MAX_SUPPORT_LEVELS: 3,

    // Volume analysis
    VOLUME_WINDOW: 20, // days for averaging
    VOLUME_SURGE_MULTIPLE: 1.5,
  },

  // Data source configuration
  DATA_SOURCES: {
    YAHOO_FINANCE: {
      NAME: 'Yahoo Finance',
      DELAY_MS: 1000, // Rate limiting
      TIMEOUT: 10000,
    },
    ALPHA_VANTAGE: {
      NAME: 'Alpha Vantage',
      FREE_TIER_LIMIT: 5, // requests per minute
      DAILY_LIMIT: 500,
      DELAY_MS: 1000,
      TIMEOUT: 10000,
    },
  },

  // Cache settings
  CACHE: {
    TTL_MINUTES: 5,
    KEY_PREFIX: 'sepa:',
    TECHNICAL_DATA_TTL: 5 * 60, // seconds
    FUNDAMENTAL_DATA_TTL: 60 * 60, // seconds (less frequent updates)
  },

  // API Response defaults
  API: {
    TIMEOUT: 30000, // milliseconds
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000,
    MAX_RESPONSE_TIME: 5000,
  },

  // Stock lifecycle stages
  STOCK_LIFECYCLE: {
    ACCUMULATION: 'Accumulation',
    MARKUP: 'Markup',
    DISTRIBUTION: 'Distribution',
    MARKDOWN: 'Markdown',
  },

  // Stock categories
  STOCK_CATEGORIES: {
    MARKET_LEADER: 'Market Leader',
    TOP_COMPETITOR: 'Top Competitor',
    INSTITUTIONAL_FAVORITE: 'Institutional Favorite',
    TURNAROUND: 'Turnaround',
    CYCLICAL: 'Cyclical',
    LAGGARD: 'Laggard',
  },

  // Signal types and confidence thresholds
  SIGNALS: {
    TYPES: {
      STRONG_BUY: 'STRONG_BUY',
      BUY: 'BUY',
      HOLD: 'HOLD',
      SELL: 'SELL',
      STRONG_SELL: 'STRONG_SELL',
    },

    CONFIDENCE_THRESHOLDS: {
      STRONG_BUY: 90,
      BUY: 70,
      HOLD: 50,
      SELL: 30,
    },
  },

  // Validation rules
  VALIDATION: {
    TICKER_PATTERN: /^[A-Z0-9]{1,5}$/,
    MIN_PRICE: 0.01,
    MAX_PRICE: 1000000,
    MIN_VOLUME: 100000, // shares per day
  },

  // Time periods
  PERIODS: {
    INTRADAY: '1d',
    WEEKLY: '1wk',
    MONTHLY: '1mo',
    ONE_YEAR: '1y',
  },

  // Error messages
  ERRORS: {
    INVALID_TICKER: 'Invalid ticker symbol. Use 1-5 uppercase letters.',
    DATA_FETCH_FAILED: 'Failed to fetch stock data. Please try again.',
    INSUFFICIENT_DATA: 'Insufficient historical data for analysis.',
    API_RATE_LIMIT: 'API rate limit reached. Please try again later.',
    INTERNAL_ERROR: 'Internal server error. Please contact support.',
  },
};
