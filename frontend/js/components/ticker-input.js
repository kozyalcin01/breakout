/**
 * Ticker Input Component
 * Handles stock symbol input and recent tickers
 */

const TickerInput = (() => {
  const tickerInput = document.getElementById('ticker-input');
  const searchBtn = document.getElementById('search-btn');
  const refreshBtn = document.getElementById('refresh-btn');
  const recentList = document.getElementById('recent-tickers');

  /**
   * Initialize component
   */
  function init() {
    setupEventListeners();
    renderRecentTickers();
  }

  /**
   * Setup event listeners
   */
  function setupEventListeners() {
    // Search on Enter
    tickerInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        search();
      }
    });

    // Search button
    searchBtn.addEventListener('click', search);

    // Refresh button
    refreshBtn.addEventListener('click', refresh);

    // Uppercase input
    tickerInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase();
    });
  }

  /**
   * Search for stock
   */
  function search() {
    const ticker = tickerInput.value.trim();
    if (!ticker) {
      alert('Please enter a stock ticker');
      return;
    }

    if (!/^[A-Z0-9]{1,5}$/.test(ticker)) {
      alert('Invalid ticker. Use 1-5 letters.');
      return;
    }

    // Add to recent
    StorageManager.addRecentTicker(ticker);
    renderRecentTickers();

    // Trigger analysis
    document.dispatchEvent(
      new CustomEvent('ticker-selected', { detail: { ticker, refresh: false } })
    );
  }

  /**
   * Refresh analysis
   */
  function refresh() {
    const ticker = tickerInput.value.trim();
    if (!ticker) {
      alert('Please enter a stock ticker first');
      return;
    }

    document.dispatchEvent(
      new CustomEvent('ticker-selected', { detail: { ticker, refresh: true } })
    );
  }

  /**
   * Render recent tickers
   */
  function renderRecentTickers() {
    const recent = StorageManager.getRecentTickers();
    recentList.innerHTML = '';

    recent.forEach((ticker) => {
      const item = document.createElement('div');
      item.className = 'recent-item';
      item.textContent = ticker;
      item.addEventListener('click', () => {
        tickerInput.value = ticker;
        search();
      });
      recentList.appendChild(item);
    });
  }

  /**
   * Enable/disable refresh button
   */
  function setRefreshEnabled(enabled) {
    refreshBtn.disabled = !enabled;
  }

  /**
   * Set loading state
   */
  function setLoading(loading) {
    searchBtn.disabled = loading;
    refreshBtn.disabled = loading;
    tickerInput.disabled = loading;
  }

  // Public API
  return {
    init,
    setLoading,
    setRefreshEnabled,
    getTicker: () => tickerInput.value,
    setTicker: (ticker) => {
      tickerInput.value = ticker;
    },
  };
})();

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', TickerInput.init);
} else {
  TickerInput.init();
}
