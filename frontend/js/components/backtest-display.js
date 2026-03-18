/**
 * Backtest Display Component
 * Form, results table, and equity curve chart
 */

const BacktestDisplay = (() => {
  let equityChart = null;

  /**
   * Render the backtest form
   */
  function renderForm() {
    const container = document.getElementById('backtest-form-container');
    if (!container) return;

    container.innerHTML = `
      <div class="card">
        <h3>Backtest Settings</h3>
        <form id="backtest-form" class="trade-form">
          <div class="form-row">
            <div class="form-group">
              <label for="bt-ticker">Ticker</label>
              <input type="text" id="bt-ticker" class="ticker-input" placeholder="e.g. AAPL" maxlength="5" required />
            </div>
            <div class="form-group">
              <label for="bt-days">History (days)</label>
              <input type="number" id="bt-days" value="730" min="250" max="730" />
            </div>
            <div class="form-group">
              <label for="bt-capital">Initial Capital ($)</label>
              <input type="number" id="bt-capital" value="100000" min="1000" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="bt-risk">Risk per Trade (%)</label>
              <input type="number" id="bt-risk" value="2" min="0.5" max="10" step="0.5" />
            </div>
            <div class="form-group">
              <label for="bt-stop">Stop Loss (%)</label>
              <input type="number" id="bt-stop" value="7" min="1" max="20" step="0.5" />
            </div>
            <div class="form-group">
              <label for="bt-trailing">Trailing Stop (%)</label>
              <input type="number" id="bt-trailing" value="15" min="5" max="30" step="1" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary" id="bt-run-btn">Run Backtest</button>
        </form>
      </div>
    `;

    document.getElementById('backtest-form').addEventListener('submit', handleRunBacktest);
  }

  /**
   * Handle backtest form submission
   */
  async function handleRunBacktest(e) {
    e.preventDefault();

    const ticker = document.getElementById('bt-ticker').value.trim().toUpperCase();
    if (!ticker) return;

    const params = {
      initialCapital: parseFloat(document.getElementById('bt-capital').value) || 100000,
      riskPerTrade: parseFloat(document.getElementById('bt-risk').value) || 2,
      stopLossPercent: parseFloat(document.getElementById('bt-stop').value) || 7,
      trailingStopPercent: parseFloat(document.getElementById('bt-trailing').value) || 15,
    };
    const days = parseInt(document.getElementById('bt-days').value) || 730;

    const resultsContainer = document.getElementById('backtest-results');
    if (resultsContainer) {
      resultsContainer.innerHTML = '<p class="empty-state">Running backtest...</p>';
    }

    const btn = document.getElementById('bt-run-btn');
    btn.disabled = true;
    btn.textContent = 'Running...';

    try {
      const response = await apiService.getBacktestData(ticker, days);

      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch backtest data');
      }

      const result = BacktestingEngine.run(response.data.historicalData, params);

      if (result.error) {
        throw new Error(result.error);
      }

      renderResults(ticker, result, params);
    } catch (error) {
      if (resultsContainer) {
        resultsContainer.innerHTML = `<div class="card"><p class="empty-state" style="color:var(--color-danger)">Error: ${Formatters.escapeHtml(error.message)}</p></div>`;
      }
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run Backtest';
    }
  }

  /**
   * Render backtest results
   */
  function renderResults(ticker, result, params) {
    const container = document.getElementById('backtest-results');
    if (!container) return;

    const m = result.metrics;

    container.innerHTML = `
      <div class="card">
        <h3>Backtest Results: ${Formatters.escapeHtml(ticker)}</h3>
        <div class="portfolio-summary">
          <div class="metric-card ${m.totalReturn >= 0 ? 'positive' : 'negative'}">
            <span class="metric-label">Total Return</span>
            <span class="metric-value">${Formatters.currency(m.totalReturn)} (${m.totalReturnPercent}%)</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">Win Rate</span>
            <span class="metric-value">${m.winRate}%</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">Profit Factor</span>
            <span class="metric-value">${m.profitFactor === Infinity ? '∞' : m.profitFactor}</span>
          </div>
          <div class="metric-card negative">
            <span class="metric-label">Max Drawdown</span>
            <span class="metric-value">${m.maxDrawdown}%</span>
          </div>
        </div>

        <div class="portfolio-details">
          <div class="metric-card">
            <span class="metric-label">Total Trades</span>
            <span class="metric-value">${m.totalTrades}</span>
          </div>
          <div class="metric-card positive">
            <span class="metric-label">Winners</span>
            <span class="metric-value">${m.winners}</span>
          </div>
          <div class="metric-card negative">
            <span class="metric-label">Losers</span>
            <span class="metric-value">${m.losers}</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">Avg R</span>
            <span class="metric-value">${m.avgRMultiple}R</span>
          </div>
        </div>

        <div class="portfolio-details">
          <div class="metric-card">
            <span class="metric-label">Avg Win</span>
            <span class="metric-value">${Formatters.currency(m.avgWin)}</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">Avg Loss</span>
            <span class="metric-value">${Formatters.currency(m.avgLoss)}</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">Avg Hold</span>
            <span class="metric-value">${m.avgHoldingDays} days</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">Final Capital</span>
            <span class="metric-value">${Formatters.currency(m.finalCapital)}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <h3>Equity Curve</h3>
        <div class="chart-main-container">
          <canvas id="backtest-equity-chart"></canvas>
        </div>
      </div>

      ${result.trades.length > 0 ? `
      <div class="card">
        <h3>Trade History (${result.trades.length} trades)</h3>
        <div class="trades-table-wrapper">
          <table class="trades-table">
            <thead>
              <tr>
                <th>Entry</th><th>Exit</th><th>Shares</th><th>P&L</th><th>R</th><th>Days</th><th>Reason</th>
              </tr>
            </thead>
            <tbody>
              ${result.trades.map((t) => `
                <tr>
                  <td>${Formatters.currency(t.entryPrice)}<br><small>${t.entryDate}</small></td>
                  <td>${Formatters.currency(t.exitPrice)}<br><small>${t.exitDate}</small></td>
                  <td>${t.shares}</td>
                  <td class="${t.pl >= 0 ? 'positive' : 'negative'}">${Formatters.currency(t.pl)}<br><small>${t.plPercent}%</small></td>
                  <td>${t.rMultiple}R</td>
                  <td>${t.holdingDays}</td>
                  <td><small>${Formatters.escapeHtml(t.exitReason)}</small></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}
    `;

    // Render equity curve chart
    renderEquityChart(result.equityCurve, params.initialCapital);
  }

  /**
   * Render equity curve chart
   */
  function renderEquityChart(equityCurve, initialCapital) {
    const canvas = document.getElementById('backtest-equity-chart');
    if (!canvas || !equityCurve || equityCurve.length === 0) return;

    if (equityChart) {
      equityChart.destroy();
    }

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
    const textColor = isDark ? '#e5e7eb' : '#374151';

    const labels = equityCurve.map((p) => p.date);
    const values = equityCurve.map((p) => p.value);

    equityChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Equity',
            data: values,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59,130,246,0.1)',
            fill: true,
            tension: 0.1,
            pointRadius: 0,
          },
          {
            label: 'Initial Capital',
            data: labels.map(() => initialCapital),
            borderColor: 'rgba(156,163,175,0.5)',
            borderDash: [5, 5],
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor } },
        },
        scales: {
          x: {
            display: true,
            ticks: { color: textColor, maxTicksLimit: 10 },
            grid: { color: gridColor },
          },
          y: {
            display: true,
            ticks: { color: textColor },
            grid: { color: gridColor },
          },
        },
      },
    });
  }

  return { renderForm, renderResults };
})();
