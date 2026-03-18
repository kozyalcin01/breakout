/**
 * Risk Management Display Component
 * Shows position sizing and risk calculations
 */

const RiskDisplay = (() => {
  const riskDisplay = document.getElementById('risk-display');
  const calculateBtn = document.getElementById('calculate-risk-btn');
  const accountSizeInput = document.getElementById('account-size');
  const riskPercentInput = document.getElementById('risk-percent');

  /**
   * Initialize component
   */
  function init() {
    calculateBtn.addEventListener('click', calculateRisk);

    // Load saved preferences
    const prefs = StorageManager.getPreferences();
    accountSizeInput.value = prefs.accountSize;
    riskPercentInput.value = prefs.riskPercent;
  }

  /**
   * Calculate and display risk
   */
  function calculateRisk() {
    const accountSize = parseFloat(accountSizeInput.value);
    const riskPercent = parseFloat(riskPercentInput.value);

    if (accountSize <= 0 || riskPercent <= 0) {
      alert('Please enter valid values');
      return;
    }

    // Get current analysis data
    const event = new CustomEvent('calculate-risk', {
      detail: { accountSize, riskPercent },
    });
    document.dispatchEvent(event);

    // Save preferences
    StorageManager.savePreferences({ accountSize, riskPercent });
  }

  /**
   * Render risk assessment
   */
  function render(riskAssessment) {
    if (!riskAssessment) {
      riskDisplay.innerHTML = '<p>Enter values and click Calculate</p>';
      return;
    }

    const warnings = riskAssessment.warnings || [];
    const warningsHtml =
      warnings.length > 0
        ? `
      <div class="risk-warnings">
        <h4>⚠️ Warnings</h4>
        <ul>
          ${warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
        </ul>
      </div>
    `
        : '';

    let html = `
      <div class="risk-summary">
        <div class="risk-item">
          <span>Entry Price:</span>
          <strong>${Formatters.currency(riskAssessment.currentPrice)}</strong>
        </div>
        <div class="risk-item">
          <span>Stop Loss:</span>
          <strong>${Formatters.currency(riskAssessment.stopLoss)}</strong>
        </div>
        <div class="risk-item">
          <span>Risk/Share:</span>
          <strong>${Formatters.currency(riskAssessment.positionSize.riskPerShare)}</strong>
        </div>
      </div>

      <div class="risk-position">
        <h4>Position Size</h4>
        <div class="risk-item">
          <span>Shares:</span>
          <strong>${riskAssessment.positionSize.shares}</strong>
        </div>
        <div class="risk-item">
          <span>Risk Amount:</span>
          <strong>${Formatters.currency(riskAssessment.positionSize.riskAmount)}</strong>
        </div>
        <div class="risk-item">
          <span>Account Risk:</span>
          <strong>${Formatters.percent(riskAssessment.positionSize.riskPercent, 2)}</strong>
        </div>
      </div>

      <div class="risk-targets">
        <h4>Profit Targets</h4>
        <div class="risk-item">
          <span>First Target (1:1):</span>
          <strong>${Formatters.currency(riskAssessment.firstTarget)}</strong>
        </div>
        <div class="risk-item">
          <span>Risk/Reward Ratio:</span>
          <strong>1:${riskAssessment.riskRewardRatio.toFixed(2)}</strong>
        </div>
      </div>

      ${warningsHtml}

      <div class="risk-targets-full">
        <h4>All Targets</h4>
        <div class="targets-grid">
          ${riskAssessment.profitTargets
            .map(
              (target) => `
            <div class="target-item">
              <div class="target-multiple">${escapeHtml(target.multiple)}</div>
              <div class="target-price">${Formatters.currency(target.target)}</div>
              <div class="target-profit">${Formatters.percent(target.profitPercent, 1)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    riskDisplay.innerHTML = html;
  }

  /**
   * Clear display
   */
  function clear() {
    riskDisplay.innerHTML = '<p>Enter account size and risk percentage above</p>';
  }

  // Public API
  return {
    init,
    render,
    clear,
    getValues: () => ({
      accountSize: parseFloat(accountSizeInput.value),
      riskPercent: parseFloat(riskPercentInput.value),
    }),
  };
})();

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', RiskDisplay.init);
} else {
  RiskDisplay.init();
}
