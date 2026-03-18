/**
 * Chart Controls Component
 * Toolbar for chart type toggle and overlay checkboxes
 */

const ChartControls = (() => {
  let container = null;
  const state = {
    chartType: 'line', // 'line' or 'candlestick'
    overlays: {
      ma50: true,
      ma200: true,
      bollinger: false,
      volume: true,
      rsi: false,
      macd: false,
    },
  };

  /**
   * Initialize controls into container element
   */
  function init(containerId) {
    container = document.getElementById(containerId);
    if (!container) return;
    render();
  }

  /**
   * Render the toolbar
   */
  function render() {
    if (!container) return;

    container.innerHTML = `
      <div class="chart-controls">
        <div class="chart-type-toggle">
          <button class="chart-type-btn ${state.chartType === 'line' ? 'active' : ''}" data-type="line">Line</button>
          <button class="chart-type-btn ${state.chartType === 'candlestick' ? 'active' : ''}" data-type="candlestick">Candle</button>
        </div>
        <div class="chart-overlays">
          <label class="overlay-toggle"><input type="checkbox" data-overlay="ma50" ${state.overlays.ma50 ? 'checked' : ''} /> MA50</label>
          <label class="overlay-toggle"><input type="checkbox" data-overlay="ma200" ${state.overlays.ma200 ? 'checked' : ''} /> MA200</label>
          <label class="overlay-toggle"><input type="checkbox" data-overlay="bollinger" ${state.overlays.bollinger ? 'checked' : ''} /> BB</label>
          <label class="overlay-toggle"><input type="checkbox" data-overlay="volume" ${state.overlays.volume ? 'checked' : ''} /> Vol</label>
          <label class="overlay-toggle"><input type="checkbox" data-overlay="rsi" ${state.overlays.rsi ? 'checked' : ''} /> RSI</label>
          <label class="overlay-toggle"><input type="checkbox" data-overlay="macd" ${state.overlays.macd ? 'checked' : ''} /> MACD</label>
        </div>
        <button class="btn btn-secondary btn-sm" id="chart-zoom-reset" title="Reset zoom">Reset</button>
      </div>
    `;

    // Bind events
    container.querySelectorAll('.chart-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartType = btn.dataset.type;
        render();
        emitChange();
      });
    });

    container.querySelectorAll('input[data-overlay]').forEach((cb) => {
      cb.addEventListener('change', () => {
        state.overlays[cb.dataset.overlay] = cb.checked;
        emitChange();
      });
    });

    const resetBtn = document.getElementById('chart-zoom-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('chart-zoom-reset'));
      });
    }
  }

  /**
   * Emit state change event
   */
  function emitChange() {
    document.dispatchEvent(
      new CustomEvent('chart-controls-changed', {
        detail: { chartType: state.chartType, overlays: { ...state.overlays } },
      })
    );
  }

  /**
   * Get current state
   */
  function getState() {
    return { chartType: state.chartType, overlays: { ...state.overlays } };
  }

  return { init, getState };
})();
