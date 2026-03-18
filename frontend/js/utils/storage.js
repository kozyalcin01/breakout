/**
 * Local Storage Management Utilities
 */

const StorageManager = {
  /**
   * Get recent tickers
   */
  getRecentTickers: () => {
    const stored = localStorage.getItem(CONFIG.STORAGE.RECENT_TICKERS);
    return stored ? JSON.parse(stored) : [];
  },

  /**
   * Add ticker to recent
   */
  addRecentTicker: (ticker) => {
    let recent = StorageManager.getRecentTickers();
    recent = recent.filter((t) => t !== ticker.toUpperCase());
    recent.unshift(ticker.toUpperCase());
    recent = recent.slice(0, 10); // Keep only 10
    localStorage.setItem(CONFIG.STORAGE.RECENT_TICKERS, JSON.stringify(recent));
  },

  /**
   * Get user preferences
   */
  getPreferences: () => {
    const stored = localStorage.getItem(CONFIG.STORAGE.USER_PREFERENCES);
    return stored
      ? JSON.parse(stored)
      : {
          accountSize: 100000,
          riskPercent: 2,
          theme: 'light',
        };
  },

  /**
   * Save user preferences
   */
  savePreferences: (prefs) => {
    localStorage.setItem(CONFIG.STORAGE.USER_PREFERENCES, JSON.stringify(prefs));
  },

  /**
   * Get watchlist
   */
  getWatchlist: () => {
    const stored = localStorage.getItem(CONFIG.STORAGE.WATCHLIST);
    return stored ? JSON.parse(stored) : [];
  },

  /**
   * Add to watchlist
   */
  addToWatchlist: (ticker) => {
    let watchlist = StorageManager.getWatchlist();
    if (!watchlist.includes(ticker.toUpperCase())) {
      watchlist.push(ticker.toUpperCase());
      localStorage.setItem(CONFIG.STORAGE.WATCHLIST, JSON.stringify(watchlist));
    }
  },

  /**
   * Remove from watchlist
   */
  removeFromWatchlist: (ticker) => {
    let watchlist = StorageManager.getWatchlist();
    watchlist = watchlist.filter((t) => t !== ticker.toUpperCase());
    localStorage.setItem(CONFIG.STORAGE.WATCHLIST, JSON.stringify(watchlist));
  },

  getPortfolio: () => {
    const stored = localStorage.getItem(CONFIG.STORAGE.PORTFOLIO);
    return stored ? JSON.parse(stored) : [];
  },

  savePortfolio: (portfolio) => {
    localStorage.setItem(CONFIG.STORAGE.PORTFOLIO, JSON.stringify(portfolio));
  },

  getJournal: () => {
    const stored = localStorage.getItem(CONFIG.STORAGE.JOURNAL);
    return stored ? JSON.parse(stored) : [];
  },

  saveJournal: (journal) => {
    localStorage.setItem(CONFIG.STORAGE.JOURNAL, JSON.stringify(journal));
  },
};
