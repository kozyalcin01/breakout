/**
 * Signal Display Component
 * Shows buy/sell signals with confidence and reasoning
 */

const SignalDisplay = (() => {
  const signalDisplay = document.getElementById('signal-display');

  /**
   * Render signal
   */
  function render(signal) {
    if (!signal) {
      signalDisplay.innerHTML = '<div class="error">No signal data</div>';
      return;
    }

    const confidenceClass = getConfidenceClass(signal.confidence);
    const signalColor = getSignalColor(signal.type);

    let html = `
      <div class="signal-main" style="border-left: 5px solid ${signalColor}">
        <div class="signal-type ${confidenceClass}">${escapeHtml(signal.type)}</div>
        <div class="signal-confidence">
          Confidence: <strong>${escapeHtml(signal.confidence)}%</strong>
        </div>
        <div class="signal-recommendation">
          <strong>${escapeHtml(signal.recommendation?.text || 'No recommendation')}</strong>
          <p>${escapeHtml(signal.recommendation?.action || '')}</p>
        </div>
      </div>

      <div class="signal-reasoning">
        <h4>Why this signal:</h4>
        <ul>
    `;

    if (signal.reasoning && signal.reasoning.length > 0) {
      signal.reasoning.forEach((reason) => {
        html += `<li>${escapeHtml(reason)}</li>`;
      });
    }

    html += `
        </ul>
      </div>
    `;

    signalDisplay.innerHTML = html;
  }

  /**
   * Get confidence class
   */
  function getConfidenceClass(confidence) {
    if (confidence >= 80) return 'confidence-high';
    if (confidence >= 60) return 'confidence-medium';
    return 'confidence-low';
  }

  /**
   * Get signal color
   */
  function getSignalColor(signalType) {
    switch (signalType) {
      case 'STRONG_BUY':
        return '#059669';
      case 'BUY':
        return '#10b981';
      case 'HOLD':
        return '#f59e0b';
      case 'SELL':
        return '#ef4444';
      case 'STRONG_SELL':
        return '#7f1d1d';
      default:
        return '#6b7280';
    }
  }

  /**
   * Clear display
   */
  function clear() {
    signalDisplay.innerHTML = '<div class="signal-placeholder">Waiting for analysis...</div>';
  }

  // Public API
  return {
    render,
    clear,
  };
})();
