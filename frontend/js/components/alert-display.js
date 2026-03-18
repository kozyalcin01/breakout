/**
 * Alert Display Component
 * Renders real-time Toast notifications and Watchlist Manager
 */

const AlertDisplay = (() => {
  let toastContainer = null;

  function init() {
    const container = document.getElementById('alert-manager-container');
    if (!container) return;

    container.innerHTML = [
      '<div class="alert-manager card">',
      '  <h3>🔔 Live Alerts & Watchlist</h3>',
      '  <div class="alert-status">',
      '    <span class="status-indicator alert-status-dot offline"></span>',
      '    <span class="alert-status-text">Disconnected</span>',
      '  </div>',
      '  <div class="watchlist-form">',
      '    <input type="text" id="watchlist-input" placeholder="e.g. AAPL" class="ticker-input" autocomplete="off" />',
      '    <button id="watchlist-add-btn" class="btn btn-primary">Add</button>',
      '  </div>',
      '  <div class="watchlist-container">',
      '    <h4>Active Watchlist</h4>',
      '    <div id="watchlist-items" class="watchlist-items">',
      '      <span class="text-secondary">No tickers watched</span>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    // Create toast container appended to body
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);

    setupEventListeners();
  }

  function setupEventListeners() {
    var input = document.getElementById('watchlist-input');
    var addBtn = document.getElementById('watchlist-add-btn');

    function handleAdd() {
      var val = input ? input.value.trim().toUpperCase() : '';
      if (!val) return;
      AlertServiceClient.addToWatchlist(val);
      if (input) input.value = '';
    }

    if (addBtn) addBtn.addEventListener('click', handleAdd);
    if (input) input.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') handleAdd();
    });

    // Listen for custom events
    document.addEventListener('sepa:alert', function(e) { showToast(e.detail); });
    document.addEventListener('sepa:watchlist_update', function(e) { updateWatchlist(e.detail); });
    document.addEventListener('sepa:alert_status', function(e) { updateStatus(e.detail.status); });
  }

  function updateStatus(status) {
    var dot = document.querySelector('.alert-status-dot');
    var text = document.querySelector('.alert-status-text');
    if (!dot || !text) return;

    dot.className = 'status-indicator alert-status-dot';
    if (status === 'connected') {
      dot.classList.add('online');
      text.textContent = 'Live';
    } else if (status === 'disconnected') {
      dot.classList.add('offline');
      text.textContent = 'Disconnected';
    } else if (status === 'failed') {
      dot.classList.add('error');
      text.textContent = 'Connection Failed';
    }
  }

  function updateWatchlist(watchlist) {
    var container = document.getElementById('watchlist-items');
    if (!container) return;

    if (!watchlist || watchlist.length === 0) {
      container.innerHTML = '<span class="text-secondary">No tickers watched</span>';
      return;
    }

    container.innerHTML = watchlist.map(function(symbol) {
      var safe = escapeHtml(symbol);
      return '<div class="watchlist-item">' +
        '<span>' + safe + '</span>' +
        '<button class="remove-btn" data-symbol="' + safe + '">&times;</button>' +
        '</div>';
    }).join('');

    // Attach remove listeners
    container.querySelectorAll('.remove-btn').forEach(function(btn) {
      btn.addEventListener('click', function(e) {
        var symbol = e.target.getAttribute('data-symbol');
        AlertServiceClient.removeFromWatchlist(symbol);
      });
    });
  }

  function showToast(alertData) {
    if (!toastContainer) return;

    var symbol = alertData.symbol || '';
    var type = alertData.type || 'INFO';
    var severity = (alertData.severity || 'medium').toLowerCase();
    var message = alertData.message || '';
    var timestamp = alertData.timestamp || new Date().toISOString();

    var toast = document.createElement('div');
    toast.className = 'toast toast-' + severity + ' toast-enter';

    var timeString = new Date(timestamp).toLocaleTimeString();

    toast.innerHTML = '<div class="toast-header">' +
      '<strong>' + escapeHtml(symbol) + ' ' + escapeHtml(type) + ' Signal</strong>' +
      '<small>' + timeString + '</small>' +
      '</div>' +
      '<div class="toast-body">' + escapeHtml(message) + '</div>' +
      '<button class="toast-close">&times;</button>';

    toastContainer.appendChild(toast);

    // Auto-remove after 8 seconds
    var timeout = setTimeout(function() { removeToast(toast); }, 8000);

    // Manual close
    var closeBtn = toast.querySelector('.toast-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function() {
        clearTimeout(timeout);
        removeToast(toast);
      });
    }
  }

  function removeToast(toast) {
    toast.classList.remove('toast-enter');
    toast.classList.add('toast-exit');
    setTimeout(function() {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }

  return { init: init };
})();
