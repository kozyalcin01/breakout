/**
 * Technical Levels Display Component
 * Shows pivot points and support/resistance levels
 */

const LevelsDisplay = (() => {
  const levelsDisplay = document.getElementById('levels-display');

  /**
   * Render technical levels
   */
  function render(technical, currentPrice) {
    if (!technical || !technical.pivots) {
      levelsDisplay.innerHTML = '<p>No level data</p>';
      return;
    }

    const pivots = technical.pivots;
    const support = technical.support || [];
    const resistance = technical.resistance || [];

    let html = '';

    // Resistance levels
    if (resistance.length > 0) {
      html += '<div class="level-group resistance">';
      html += '<h4>🔴 Resistance</h4>';
      resistance.slice(0, 3).forEach((level, idx) => {
        const diff = ((level - currentPrice) / currentPrice * 100).toFixed(2);
        html += `
          <div class="level-item">
            <span class="level-label">R${idx + 1}</span>
            <span class="level-price">${Formatters.decimal(level, 2)}</span>
            <span class="level-diff">${diff > 0 ? '+' : ''}${diff}%</span>
          </div>
        `;
      });
      html += '</div>';
    }

    // Pivot
    html += `
      <div class="level-group pivot">
        <div class="level-item highlighted">
          <span class="level-label">Pivot</span>
          <span class="level-price">${Formatters.decimal(pivots.P, 2)}</span>
        </div>
      </div>
    `;

    // Support levels
    if (support.length > 0) {
      html += '<div class="level-group support">';
      html += '<h4>🟢 Support</h4>';
      support.slice(0, 3).forEach((level, idx) => {
        const diff = ((level - currentPrice) / currentPrice * 100).toFixed(2);
        html += `
          <div class="level-item">
            <span class="level-label">S${idx + 1}</span>
            <span class="level-price">${Formatters.decimal(level, 2)}</span>
            <span class="level-diff">${diff}%</span>
          </div>
        `;
      });
      html += '</div>';
    }

    // Moving averages
    if (technical.movingAverages) {
      html += `
        <div class="level-group moving-averages">
          <h4>Moving Averages</h4>
          <div class="level-item">
            <span class="level-label">MA50</span>
            <span class="level-price">${Formatters.decimal(technical.movingAverages.MA50, 2)}</span>
          </div>
          <div class="level-item">
            <span class="level-label">MA200</span>
            <span class="level-price">${Formatters.decimal(technical.movingAverages.MA200, 2)}</span>
          </div>
        </div>
      `;
    }

    levelsDisplay.innerHTML = html;
  }

  /**
   * Clear display
   */
  function clear() {
    levelsDisplay.innerHTML = '<p>Waiting for data...</p>';
  }

  // Public API
  return {
    render,
    clear,
  };
})();
