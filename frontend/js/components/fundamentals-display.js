/**
 * Fundamentals Display Component
 * Shows EPS, revenue, margins, and other fundamental metrics
 */

const FundamentalsDisplay = (() => {
  const fundamentalsDisplay = document.getElementById('fundamentals-display');

  /**
   * Render fundamentals
   */
  function render(fundamentals) {
    if (!fundamentals) {
      fundamentalsDisplay.innerHTML = '<p>No fundamental data available</p>';
      return;
    }

    let html = '';

    // EPS Growth
    if (fundamentals.epsGrowth !== undefined) {
      const growth = fundamentals.epsGrowth;
      const growthClass = growth > 0 ? 'positive' : 'negative';
      html += `
        <div class="fundamental-item ${growthClass}">
          <span class="label">EPS Growth</span>
          <span class="value">${Formatters.percent(growth, 1)}</span>
        </div>
      `;
    }

    // Revenue Growth
    if (fundamentals.revenueGrowth !== undefined) {
      const growth = fundamentals.revenueGrowth;
      const growthClass = growth > 0 ? 'positive' : 'negative';
      html += `
        <div class="fundamental-item ${growthClass}">
          <span class="label">Revenue Growth</span>
          <span class="value">${Formatters.percent(growth, 1)}</span>
        </div>
      `;
    }

    // Profit Margin
    if (fundamentals.profitMargins !== undefined) {
      html += `
        <div class="fundamental-item">
          <span class="label">Profit Margin</span>
          <span class="value">${Formatters.percent(fundamentals.profitMargins, 1)}</span>
        </div>
      `;
    }

    // Gross Margin
    if (fundamentals.grossMargins !== undefined) {
      html += `
        <div class="fundamental-item">
          <span class="label">Gross Margin</span>
          <span class="value">${Formatters.percent(fundamentals.grossMargins, 1)}</span>
        </div>
      `;
    }

    // Operating Margin
    if (fundamentals.operatingMargins !== undefined) {
      html += `
        <div class="fundamental-item">
          <span class="label">Operating Margin</span>
          <span class="value">${Formatters.percent(fundamentals.operatingMargins, 1)}</span>
        </div>
      `;
    }

    // ROE
    if (fundamentals.returnOnEquity !== undefined) {
      html += `
        <div class="fundamental-item">
          <span class="label">ROE</span>
          <span class="value">${Formatters.percent(fundamentals.returnOnEquity, 1)}</span>
        </div>
      `;
    }

    // ROA
    if (fundamentals.returnOnAssets !== undefined) {
      html += `
        <div class="fundamental-item">
          <span class="label">ROA</span>
          <span class="value">${Formatters.percent(fundamentals.returnOnAssets, 1)}</span>
        </div>
      `;
    }

    // Debt to Equity
    if (fundamentals.debtToEquity !== undefined) {
      html += `
        <div class="fundamental-item">
          <span class="label">Debt/Equity</span>
          <span class="value">${Formatters.decimal(fundamentals.debtToEquity, 2)}</span>
        </div>
      `;
    }

    if (html === '') {
      html = '<p>Limited fundamental data available</p>';
    }

    fundamentalsDisplay.innerHTML = html;
  }

  /**
   * Clear display
   */
  function clear() {
    fundamentalsDisplay.innerHTML = '<p>Waiting for data...</p>';
  }

  // Public API
  return {
    render,
    clear,
  };
})();
