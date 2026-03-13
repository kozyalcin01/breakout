/**
 * Technical Indicators Display Component
 * Shows RSI and MACD indicators
 */

const IndicatorsDisplay = (() => {
  const indicatorsDisplay = document.getElementById('indicators-display');

  if (!indicatorsDisplay) {
    console.warn('Indicators display element not found');
    return { render: () => {}, clear: () => {} };
  }

  /**
   * Get RSI status
   */
  function getRSIStatus(rsi) {
    if (rsi === null) return { status: 'N/A', color: '#6b7280', emoji: '❓' };
    if (rsi > 70) return { status: 'Overbought', color: '#ef4444', emoji: '📈' };
    if (rsi < 30) return { status: 'Oversold', color: '#10b981', emoji: '📉' };
    return { status: 'Neutral', color: '#f59e0b', emoji: '➡️' };
  }

  /**
   * Get MACD signal
   */
  function getMACDSignal(macd) {
    if (!macd) return { signal: 'N/A', color: '#6b7280', emoji: '❓' };

    const { histogram } = macd;
    if (histogram > 0) {
      return { signal: 'Bullish', color: '#10b981', emoji: '📈' };
    } else if (histogram < 0) {
      return { signal: 'Bearish', color: '#ef4444', emoji: '📉' };
    }
    return { signal: 'Neutral', color: '#f59e0b', emoji: '➡️' };
  }

  /**
   * Get Bollinger Bands emoji
   */
  function getBollingerBandsEmoji(position) {
    switch (position) {
      case 'above':
        return '📈';
      case 'below':
        return '📉';
      case 'above_middle':
        return '↗️';
      case 'below_middle':
        return '↘️';
      case 'middle':
        return '➡️';
      default:
        return '❓';
    }
  }

  /**
   * Render indicators
   */
  function render(technical) {
    if (!technical) {
      indicatorsDisplay.innerHTML = '<p>No indicator data</p>';
      return;
    }

    const rsi = technical.rsi;
    const macd = technical.macd;
    const bollingerBands = technical.bollingerBands;
    const bollingerSignal = technical.bollingerSignal;
    const rsiStatus = getRSIStatus(rsi);
    const macdSignal = getMACDSignal(macd);
    const bbEmoji = getBollingerBandsEmoji(bollingerSignal.position);

    let html = `
      <div class="indicators-grid">
        <!-- RSI Section -->
        <div class="indicator-card">
          <h4>RSI (14) ${rsiStatus.emoji}</h4>
          <div class="indicator-value" style="color: ${rsiStatus.color}">
            ${rsi !== null ? rsi.toFixed(2) : 'N/A'}
          </div>
          <div class="indicator-status">${rsiStatus.status}</div>
          <div class="indicator-info">
            <small>Overbought &gt; 70 | Oversold &lt; 30</small>
          </div>
        </div>

        <!-- MACD Section -->
        <div class="indicator-card">
          <h4>MACD ${macdSignal.emoji}</h4>
          <div class="indicator-value" style="color: ${macdSignal.color}">
            ${macdSignal.signal}
          </div>
          ${macd ? `
            <div class="indicator-details">
              <div>MACD: ${macd.macd.toFixed(4)}</div>
              <div>Signal: ${macd.signal ? macd.signal.toFixed(4) : 'N/A'}</div>
              <div>Histogram: ${macd.histogram.toFixed(4)}</div>
            </div>
          ` : ''}
        </div>

        <!-- Bollinger Bands Section -->
        <div class="indicator-card">
          <h4>Bollinger Bands ${bbEmoji}</h4>
          <div class="indicator-value" style="color: ${bollingerSignal.signal === 'Overbought' ? '#ef4444' : bollingerSignal.signal === 'Oversold' ? '#10b981' : '#f59e0b'}">
            ${bollingerSignal.signal}
          </div>
          ${bollingerBands ? `
            <div class="indicator-details">
              <div>Upper: ${bollingerBands.upper}</div>
              <div>Middle: ${bollingerBands.middle}</div>
              <div>Lower: ${bollingerBands.lower}</div>
              <div style="margin-top: 4px; border-top: 1px solid #ddd; padding-top: 4px;">Width: ${bollingerBands.width}</div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    indicatorsDisplay.innerHTML = html;
  }

  /**
   * Clear display
   */
  function clear() {
    if (indicatorsDisplay) {
      indicatorsDisplay.innerHTML = '<p>Waiting for data...</p>';
    }
  }

  // Public API
  return {
    render,
    clear,
  };
})();
