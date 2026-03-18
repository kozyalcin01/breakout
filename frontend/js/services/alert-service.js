/**
 * Alert Service (Frontend)
 * Handles SSE connection to backend for real-time alerts
 */

const AlertServiceClient = (() => {
  let eventSource = null;
  let watchlist = [];
  let reconnectAttempts = 0;
  const maxReconnectAttempts = 5;

  function getBaseUrl() {
    return (window.CONFIG && CONFIG.API && CONFIG.API.BASE_URL) || 'http://localhost:3000';
  }

  function getApiKey() {
    return (window.CONFIG && CONFIG.API && CONFIG.API.KEYS && CONFIG.API.KEYS.DEFAULT) || '';
  }

  /**
   * Initialize SSE connection
   */
  function connect() {
    if (eventSource) {
      eventSource.close();
    }

    try {
      const url = getBaseUrl() + '/alerts/stream';
      eventSource = new EventSource(url);

      eventSource.onopen = () => {
        console.log('[AlertService] SSE connection established');
        reconnectAttempts = 0;
        dispatchStatus('connected');
      };

      eventSource.addEventListener('alert', (e) => {
        try {
          const data = JSON.parse(e.data);
          handleAlert(data);
        } catch (err) {
          console.error('[AlertService] Error parsing alert data', err);
        }
      });

      eventSource.addEventListener('watchlist_update', (e) => {
        try {
          const data = JSON.parse(e.data);
          watchlist = data;
          dispatchWatchlistUpdate(data);
        } catch (err) {
          console.error('[AlertService] Error parsing watchlist data', err);
        }
      });

      eventSource.onerror = () => {
        console.error('[AlertService] SSE connection error');
        dispatchStatus('disconnected');
        eventSource.close();
        attemptReconnect();
      };
    } catch (error) {
      console.error('[AlertService] Failed to create EventSource:', error);
      attemptReconnect();
    }
  }

  /**
   * Exponential backoff reconnect
   */
  function attemptReconnect() {
    if (reconnectAttempts < maxReconnectAttempts) {
      reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
      console.log(`[AlertService] Reconnecting in ${delay}ms (attempt ${reconnectAttempts})`);
      setTimeout(connect, delay);
    } else {
      console.error('[AlertService] Max reconnection attempts reached. Alerts are offline.');
      dispatchStatus('failed');
    }
  }

  /**
   * Disconnect
   */
  function disconnect() {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
      dispatchStatus('disconnected');
    }
  }

  /**
   * Add a symbol to watchlist via API
   */
  async function addToWatchlist(symbol) {
    try {
      const response = await fetch(getBaseUrl() + '/alerts/watchlist/' + symbol, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': getApiKey() }
      });
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('[AlertService] Error adding to watchlist:', error);
      return false;
    }
  }

  /**
   * Remove a symbol from watchlist via API
   */
  async function removeFromWatchlist(symbol) {
    try {
      const response = await fetch(getBaseUrl() + '/alerts/watchlist/' + symbol, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'X-API-Key': getApiKey() }
      });
      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('[AlertService] Error removing from watchlist:', error);
      return false;
    }
  }

  function handleAlert(data) {
    document.dispatchEvent(new CustomEvent('sepa:alert', { detail: data }));
  }

  function dispatchWatchlistUpdate(list) {
    document.dispatchEvent(new CustomEvent('sepa:watchlist_update', { detail: list }));
  }

  function dispatchStatus(status) {
    document.dispatchEvent(new CustomEvent('sepa:alert_status', { detail: { status } }));
  }

  return {
    connect,
    disconnect,
    addToWatchlist,
    removeFromWatchlist,
    getWatchlist: () => watchlist
  };
})();
