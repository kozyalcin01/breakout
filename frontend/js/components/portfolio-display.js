/**
 * Portfolio Display Component
 * Dashboard with summary cards, trade tables, and equity curve
 */

const PortfolioDisplay = (() => {
  /**
   * Render the portfolio dashboard
   */
  function render() {
    const container = document.getElementById('portfolio-content');
    if (!container) return;

    const metrics = PortfolioManager.calculateMetrics();
    const openPositions = PortfolioManager.getOpenPositions();
    const closedTrades = PortfolioManager.getClosedTrades();

    container.innerHTML = `
      <div class="portfolio-summary">
        <div class="metric-card ${metrics.totalPL >= 0 ? 'positive' : 'negative'}">
          <span class="metric-label">Total P&L</span>
          <span class="metric-value">${Formatters.currency(metrics.totalPL)}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Win Rate</span>
          <span class="metric-value">${metrics.winRate}%</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Avg R</span>
          <span class="metric-value">${metrics.avgRMultiple}R</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Profit Factor</span>
          <span class="metric-value">${metrics.profitFactor === Infinity ? '∞' : metrics.profitFactor}</span>
        </div>
      </div>

      <div class="portfolio-details">
        <div class="metric-card">
          <span class="metric-label">Total Trades</span>
          <span class="metric-value">${metrics.totalTrades}</span>
        </div>
        <div class="metric-card positive">
          <span class="metric-label">Winners</span>
          <span class="metric-value">${metrics.winners}</span>
        </div>
        <div class="metric-card negative">
          <span class="metric-label">Losers</span>
          <span class="metric-value">${metrics.losers}</span>
        </div>
        <div class="metric-card">
          <span class="metric-label">Open</span>
          <span class="metric-value">${openPositions.length}</span>
        </div>
      </div>

      ${openPositions.length > 0 ? `
      <div class="card">
        <h3>Open Positions</h3>
        <div class="trades-table-wrapper">
          <table class="trades-table">
            <thead>
              <tr>
                <th>Ticker</th><th>Entry</th><th>Shares</th><th>Stop</th><th>Target</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${openPositions.map((t) => `
                <tr>
                  <td><strong>${Formatters.escapeHtml(t.ticker)}</strong></td>
                  <td>${Formatters.currency(t.entryPrice)}<br><small>${t.entryDate}</small></td>
                  <td>${t.shares}</td>
                  <td>${Formatters.currency(t.stopLoss)}</td>
                  <td>${Formatters.currency(t.targetPrice)}</td>
                  <td>
                    <button class="btn btn-sm btn-close-trade" data-id="${t.id}">Close</button>
                    <button class="btn btn-sm btn-delete-trade" data-id="${t.id}">Del</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}

      ${closedTrades.length > 0 ? `
      <div class="card">
        <h3>Closed Trades</h3>
        <div class="trades-table-wrapper">
          <table class="trades-table">
            <thead>
              <tr>
                <th>Ticker</th><th>Entry</th><th>Exit</th><th>Shares</th><th>P&L</th><th>R</th>
              </tr>
            </thead>
            <tbody>
              ${closedTrades.map((t) => {
                const pl = PortfolioManager.calculatePL(t);
                const plPct = PortfolioManager.calculatePLPercent(t);
                const r = PortfolioManager.calculateRMultiple(t);
                return `
                <tr>
                  <td><strong>${Formatters.escapeHtml(t.ticker)}</strong></td>
                  <td>${Formatters.currency(t.entryPrice)}<br><small>${t.entryDate}</small></td>
                  <td>${Formatters.currency(t.exitPrice)}<br><small>${t.exitDate}</small></td>
                  <td>${t.shares}</td>
                  <td class="${pl >= 0 ? 'positive' : 'negative'}">
                    ${Formatters.currency(pl)}<br><small>${plPct.toFixed(1)}%</small>
                  </td>
                  <td>${r !== null ? r.toFixed(2) + 'R' : '-'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : '<p class="empty-state">No closed trades yet.</p>'}
    `;

    // Bind close/delete buttons
    container.querySelectorAll('.btn-close-trade').forEach((btn) => {
      btn.addEventListener('click', () => handleCloseTrade(btn.dataset.id));
    });
    container.querySelectorAll('.btn-delete-trade').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteTrade(btn.dataset.id));
    });
  }

  function handleCloseTrade(id) {
    const exitPrice = prompt('Exit price:');
    if (exitPrice === null) return;
    PortfolioManager.closeTrade(id, exitPrice);
    render();
  }

  function handleDeleteTrade(id) {
    if (!confirm('Delete this trade?')) return;
    PortfolioManager.deleteTrade(id);
    render();
  }

  return { render };
})();
