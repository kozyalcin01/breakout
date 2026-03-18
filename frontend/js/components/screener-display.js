/**
 * Screener Display Component
 * Multi-ticker input, preset lists, filterable/sortable results table
 */

const ScreenerDisplay = (() => {
  let currentResults = [];
  let currentSort = { field: 'changePercent', ascending: false };

  /**
   * Render the screener form
   */
  function renderForm() {
    const container = document.getElementById('screener-form-container');
    if (!container) return;

    const presetOptions = Object.keys(ScreenerEngine.PRESETS)
      .map((name) => `<option value="${name}">${name}</option>`)
      .join('');

    container.innerHTML = `
      <div class="card">
        <h3>Stock Screener</h3>
        <form id="screener-form" class="trade-form">
          <div class="form-group">
            <label for="screener-tickers">Tickers (comma-separated, max 20)</label>
            <input type="text" id="screener-tickers" placeholder="AAPL, MSFT, GOOGL, NVDA..." />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="screener-preset">Or use preset</label>
              <select id="screener-preset" class="screener-select">
                <option value="">-- Select preset --</option>
                ${presetOptions}
              </select>
            </div>
            <div class="form-group">
              <label>&nbsp;</label>
              <button type="submit" class="btn btn-primary" id="screener-run-btn">Screen Stocks</button>
            </div>
          </div>
        </form>
      </div>
    `;

    document.getElementById('screener-form').addEventListener('submit', handleScreen);
    document.getElementById('screener-preset').addEventListener('change', (e) => {
      const preset = ScreenerEngine.PRESETS[e.target.value];
      if (preset) {
        document.getElementById('screener-tickers').value = preset.join(', ');
      }
    });
  }

  /**
   * Handle screen form submission
   */
  async function handleScreen(e) {
    e.preventDefault();

    const input = document.getElementById('screener-tickers').value.trim();
    if (!input) return;

    const tickers = input.split(/[,\s]+/).map((t) => t.trim().toUpperCase()).filter((t) => t.length > 0);
    if (tickers.length === 0) return;

    const resultsContainer = document.getElementById('screener-results');
    if (resultsContainer) {
      resultsContainer.innerHTML = '<p class="empty-state">Screening stocks...</p>';
    }

    const btn = document.getElementById('screener-run-btn');
    btn.disabled = true;
    btn.textContent = 'Screening...';

    try {
      const response = await apiService.screenStocks(tickers);

      if (!response.success) {
        throw new Error(response.error || 'Screening failed');
      }

      currentResults = ScreenerEngine.processResults(response.data);
      renderResults();
    } catch (error) {
      if (resultsContainer) {
        resultsContainer.innerHTML = `<div class="card"><p class="empty-state" style="color:var(--color-danger)">Error: ${Formatters.escapeHtml(error.message)}</p></div>`;
      }
    } finally {
      btn.disabled = false;
      btn.textContent = 'Screen Stocks';
    }
  }

  /**
   * Render screener results table
   */
  function renderResults() {
    const container = document.getElementById('screener-results');
    if (!container) return;

    if (currentResults.length === 0) {
      container.innerHTML = '<div class="card"><p class="empty-state">No results found.</p></div>';
      return;
    }

    const sorted = ScreenerEngine.sort(currentResults, currentSort.field, currentSort.ascending);
    const sortIcon = currentSort.ascending ? ' ▲' : ' ▼';

    const columns = [
      { key: 'symbol', label: 'Symbol', sortable: false },
      { key: 'price', label: 'Price', sortable: true },
      { key: 'changePercent', label: 'Change %', sortable: true },
      { key: 'volume', label: 'Volume', sortable: true },
      { key: 'epsGrowth', label: 'EPS Growth', sortable: true },
      { key: 'revenueGrowth', label: 'Rev Growth', sortable: true },
      { key: 'peRatio', label: 'P/E', sortable: true },
    ];

    container.innerHTML = `
      <div class="card">
        <h3>Results (${sorted.length} stocks)</h3>
        <div class="trades-table-wrapper">
          <table class="trades-table screener-table">
            <thead>
              <tr>
                ${columns.map((col) => `
                  <th ${col.sortable ? `class="sortable-header" data-sort="${col.key}"` : ''}>
                    ${col.label}${col.sortable && currentSort.field === col.key ? sortIcon : ''}
                  </th>
                `).join('')}
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map((row) => `
                <tr>
                  <td><strong>${Formatters.escapeHtml(row.symbol)}</strong></td>
                  <td>${Formatters.currency(row.price)}</td>
                  <td class="${row.changePercent >= 0 ? 'positive' : 'negative'}">${row.changePercent.toFixed(2)}%</td>
                  <td>${formatVolume(row.volume)}</td>
                  <td class="${row.epsGrowth >= 0 ? 'positive' : 'negative'}">${row.epsGrowth.toFixed(1)}%</td>
                  <td class="${row.revenueGrowth >= 0 ? 'positive' : 'negative'}">${row.revenueGrowth.toFixed(1)}%</td>
                  <td>${row.peRatio.toFixed(1)}</td>
                  <td><button class="btn btn-sm btn-primary screener-analyze-btn" data-symbol="${row.symbol}">Analyze</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Bind sort headers
    container.querySelectorAll('.sortable-header').forEach((th) => {
      th.addEventListener('click', () => {
        const field = th.dataset.sort;
        if (currentSort.field === field) {
          currentSort.ascending = !currentSort.ascending;
        } else {
          currentSort = { field, ascending: false };
        }
        renderResults();
      });
    });

    // Bind analyze buttons
    container.querySelectorAll('.screener-analyze-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        // Switch to analysis tab and trigger analysis
        document.querySelector('.nav-tab[data-tab="analysis"]').click();
        const tickerInput = document.getElementById('ticker-input');
        if (tickerInput) {
          tickerInput.value = btn.dataset.symbol;
          document.dispatchEvent(new CustomEvent('ticker-selected', {
            detail: { ticker: btn.dataset.symbol },
          }));
        }
      });
    });
  }

  /**
   * Format volume for display
   */
  function formatVolume(vol) {
    if (vol >= 1000000) return (vol / 1000000).toFixed(1) + 'M';
    if (vol >= 1000) return (vol / 1000).toFixed(0) + 'K';
    return String(vol);
  }

  return { renderForm, renderResults };
})();
