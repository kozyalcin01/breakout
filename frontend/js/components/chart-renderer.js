/**
 * Chart Renderer Component
 * Renders interactive price charts with technical overlays
 * Supports line and candlestick modes, volume bars, RSI/MACD subplots
 */

const ChartRenderer = (() => {
  let mainChart = null;
  let volumeChart = null;
  let rsiChart = null;
  let macdChart = null;

  // Cached data for re-renders on theme/control changes
  let cachedData = null;

  /**
   * Get theme-aware chart colors
   */
  function getChartColors() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      gridColor: isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(200, 200, 200, 0.1)',
      textColor: isDark ? '#94a3b8' : '#6b7280',
      tooltipBg: isDark ? 'rgba(30, 41, 59, 0.95)' : 'rgba(0, 0, 0, 0.8)',
      tooltipBorder: isDark ? '#475569' : '#ddd',
      upColor: '#10b981',
      downColor: '#ef4444',
      macdSignalColor: '#f59e0b',
      rsiLineColor: '#8b5cf6',
      bbFillColor: isDark ? 'rgba(59, 130, 246, 0.08)' : 'rgba(59, 130, 246, 0.05)',
    };
  }

  /**
   * Common chart options
   */
  function baseOptions(colors) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: colors.tooltipBg,
          padding: 10,
          titleFont: { size: 12 },
          bodyFont: { size: 11 },
          borderColor: colors.tooltipBorder,
          borderWidth: 1,
        },
      },
    };
  }

  /**
   * Main render entry point
   */
  function render(historicalData, technical, currentPrice) {
    if (!historicalData || historicalData.length === 0) return;

    const closes = historicalData.map((d) => d.close || d.Close || 0);
    cachedData = { historicalData, technical, currentPrice, closes };

    const controls = typeof ChartControls !== 'undefined' ? ChartControls.getState() : { chartType: 'line', overlays: { ma50: true, ma200: true, bollinger: false, volume: true, rsi: false, macd: false } };

    renderMain(controls);
    renderVolume(controls);
    renderRSI(controls);
    renderMACD(controls);
  }

  /**
   * Render main price chart (line or candlestick)
   */
  function renderMain(controls) {
    const canvas = document.getElementById('price-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const { historicalData, closes } = cachedData;
    const colors = getChartColors();
    const dates = historicalData.map((d) => d.date || d.datetime || '');

    if (mainChart) mainChart.destroy();

    const datasets = [];

    if (controls.chartType === 'candlestick' && typeof Chart.controllers.candlestick !== 'undefined') {
      // Candlestick dataset
      datasets.push({
        label: 'OHLC',
        type: 'candlestick',
        data: historicalData.map((d) => ({
          x: d.date || d.datetime,
          o: d.open || d.Open || 0,
          h: d.high || d.High || 0,
          l: d.low || d.Low || 0,
          c: d.close || d.Close || 0,
        })),
        color: { up: colors.upColor, down: colors.downColor, unchanged: colors.textColor },
        borderColor: { up: colors.upColor, down: colors.downColor, unchanged: colors.textColor },
      });
    } else {
      // Line chart
      datasets.push({
        label: 'Price',
        data: closes,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.05)',
        borderWidth: 2,
        tension: 0.3,
        fill: false,
        pointRadius: 0,
        pointHitRadius: 10,
      });
    }

    // MA50 overlay
    if (controls.overlays.ma50) {
      datasets.push({
        label: 'MA50',
        data: calculateMA(closes, 50),
        borderColor: '#f59e0b',
        borderWidth: 1.5,
        borderDash: [5, 5],
        fill: false,
        tension: 0.3,
        pointRadius: 0,
      });
    }

    // MA200 overlay
    if (controls.overlays.ma200) {
      datasets.push({
        label: 'MA200',
        data: calculateMA(closes, 200),
        borderColor: '#10b981',
        borderWidth: 1.5,
        borderDash: [5, 5],
        fill: false,
        tension: 0.3,
        pointRadius: 0,
      });
    }

    // Bollinger Bands overlay
    if (controls.overlays.bollinger) {
      const bb = TechnicalAnalyzer.calculateBollingerBandsSeries(closes);
      if (bb) {
        datasets.push({
          label: 'BB Upper',
          data: bb.upper,
          borderColor: 'rgba(59, 130, 246, 0.4)',
          borderWidth: 1,
          fill: false,
          tension: 0.3,
          pointRadius: 0,
        });
        datasets.push({
          label: 'BB Lower',
          data: bb.lower,
          borderColor: 'rgba(59, 130, 246, 0.4)',
          borderWidth: 1,
          fill: '-1',
          backgroundColor: colors.bbFillColor,
          tension: 0.3,
          pointRadius: 0,
        });
      }
    }

    // Resistance/Support lines
    if (cachedData.technical) {
      const tech = cachedData.technical;
      if (tech.resistance && tech.resistance[0]) {
        datasets.push({
          label: 'Resistance',
          data: Array(dates.length).fill(tech.resistance[0]),
          borderColor: '#ef4444',
          borderWidth: 1,
          borderDash: [3, 3],
          fill: false,
          tension: 0,
          pointRadius: 0,
        });
      }
      if (tech.support && tech.support[0]) {
        datasets.push({
          label: 'Support',
          data: Array(dates.length).fill(tech.support[0]),
          borderColor: '#06b6d4',
          borderWidth: 1,
          borderDash: [3, 3],
          fill: false,
          tension: 0,
          pointRadius: 0,
        });
      }
    }

    const zoomOptions = typeof ChartZoom !== 'undefined' ? {
      zoom: { wheel: { enabled: true }, pinch: { enabled: true }, mode: 'x' },
      pan: { enabled: true, mode: 'x' },
    } : {};

    mainChart = new Chart(ctx, {
      type: 'line',
      data: { labels: dates, datasets },
      options: {
        ...baseOptions(colors),
        plugins: {
          ...baseOptions(colors).plugins,
          legend: {
            display: true,
            position: 'top',
            labels: { usePointStyle: true, padding: 10, color: colors.textColor, font: { size: 11 } },
          },
          zoom: zoomOptions,
        },
        scales: {
          x: {
            display: true,
            ticks: { maxTicksLimit: 10, font: { size: 10 }, color: colors.textColor },
            grid: { drawBorder: false, color: colors.gridColor },
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            ticks: { font: { size: 10 }, color: colors.textColor, callback: (v) => `$${v.toFixed(0)}` },
            grid: { color: colors.gridColor },
          },
        },
      },
    });
  }

  /**
   * Render volume subplot
   */
  function renderVolume(controls) {
    const container = document.getElementById('volume-container');
    const canvas = document.getElementById('volume-chart');
    if (!canvas || !container) return;

    if (!controls.overlays.volume) {
      container.style.display = 'none';
      if (volumeChart) { volumeChart.destroy(); volumeChart = null; }
      return;
    }
    container.style.display = 'block';

    const { historicalData } = cachedData;
    const colors = getChartColors();
    const dates = historicalData.map((d) => d.date || d.datetime || '');
    const volumes = historicalData.map((d) => d.volume || d.Volume || 0);
    const barColors = historicalData.map((d) => {
      const close = d.close || d.Close || 0;
      const open = d.open || d.Open || 0;
      return close >= open ? colors.upColor : colors.downColor;
    });

    if (volumeChart) volumeChart.destroy();

    volumeChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: dates,
        datasets: [{
          label: 'Volume',
          data: volumes,
          backgroundColor: barColors.map((c) => c + '80'),
          borderColor: barColors,
          borderWidth: 1,
        }],
      },
      options: {
        ...baseOptions(colors),
        scales: {
          x: { display: false },
          y: {
            display: true,
            position: 'left',
            ticks: {
              font: { size: 9 },
              color: colors.textColor,
              callback: (v) => v >= 1e6 ? (v / 1e6).toFixed(0) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : v,
            },
            grid: { color: colors.gridColor },
          },
        },
      },
    });
  }

  /**
   * Render RSI subplot
   */
  function renderRSI(controls) {
    const container = document.getElementById('rsi-container');
    const canvas = document.getElementById('rsi-chart');
    if (!canvas || !container) return;

    if (!controls.overlays.rsi) {
      container.style.display = 'none';
      if (rsiChart) { rsiChart.destroy(); rsiChart = null; }
      return;
    }
    container.style.display = 'block';

    const { historicalData, closes } = cachedData;
    const colors = getChartColors();
    const dates = historicalData.map((d) => d.date || d.datetime || '');
    const rsiSeries = TechnicalAnalyzer.calculateRSISeries(closes);

    if (rsiChart) rsiChart.destroy();

    rsiChart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: dates,
        datasets: [
          {
            label: 'RSI',
            data: rsiSeries,
            borderColor: colors.rsiLineColor,
            borderWidth: 1.5,
            fill: false,
            tension: 0.3,
            pointRadius: 0,
          },
          {
            label: 'Overbought',
            data: Array(dates.length).fill(70),
            borderColor: colors.downColor + '60',
            borderWidth: 1,
            borderDash: [3, 3],
            fill: false,
            pointRadius: 0,
          },
          {
            label: 'Oversold',
            data: Array(dates.length).fill(30),
            borderColor: colors.upColor + '60',
            borderWidth: 1,
            borderDash: [3, 3],
            fill: false,
            pointRadius: 0,
          },
        ],
      },
      options: {
        ...baseOptions(colors),
        scales: {
          x: { display: false },
          y: {
            display: true,
            min: 0,
            max: 100,
            ticks: { stepSize: 30, font: { size: 9 }, color: colors.textColor },
            grid: { color: colors.gridColor },
          },
        },
      },
    });
  }

  /**
   * Render MACD subplot
   */
  function renderMACD(controls) {
    const container = document.getElementById('macd-container');
    const canvas = document.getElementById('macd-chart');
    if (!canvas || !container) return;

    if (!controls.overlays.macd) {
      container.style.display = 'none';
      if (macdChart) { macdChart.destroy(); macdChart = null; }
      return;
    }
    container.style.display = 'block';

    const { historicalData, closes } = cachedData;
    const colors = getChartColors();
    const dates = historicalData.map((d) => d.date || d.datetime || '');
    const macdSeries = TechnicalAnalyzer.calculateMACDSeries(closes);

    if (!macdSeries) {
      container.style.display = 'none';
      return;
    }

    if (macdChart) macdChart.destroy();

    // Color histogram bars based on value
    const histogramColors = macdSeries.histogram.map((v) =>
      v === null ? 'transparent' : v >= 0 ? colors.upColor + '80' : colors.downColor + '80'
    );

    macdChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels: dates,
        datasets: [
          {
            label: 'Histogram',
            type: 'bar',
            data: macdSeries.histogram,
            backgroundColor: histogramColors,
            borderWidth: 0,
            order: 2,
          },
          {
            label: 'MACD',
            type: 'line',
            data: macdSeries.macdLine,
            borderColor: '#3b82f6',
            borderWidth: 1.5,
            fill: false,
            tension: 0.3,
            pointRadius: 0,
            order: 1,
          },
          {
            label: 'Signal',
            type: 'line',
            data: macdSeries.signalLine,
            borderColor: colors.macdSignalColor,
            borderWidth: 1.5,
            fill: false,
            tension: 0.3,
            pointRadius: 0,
            order: 1,
          },
        ],
      },
      options: {
        ...baseOptions(colors),
        scales: {
          x: { display: false },
          y: {
            display: true,
            ticks: { font: { size: 9 }, color: colors.textColor },
            grid: { color: colors.gridColor },
          },
        },
      },
    });
  }

  /**
   * Calculate moving average helper (aligned array)
   */
  function calculateMA(prices, period) {
    const ma = [];
    for (let i = 0; i < prices.length; i++) {
      if (i < period - 1) {
        ma.push(null);
      } else {
        const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
        ma.push(sum / period);
      }
    }
    return ma;
  }

  /**
   * Clear all charts
   */
  function clear() {
    [mainChart, volumeChart, rsiChart, macdChart].forEach((c) => {
      if (c) c.destroy();
    });
    mainChart = null;
    volumeChart = null;
    rsiChart = null;
    macdChart = null;
    cachedData = null;
  }

  /**
   * Reset zoom on main chart
   */
  function resetZoom() {
    if (mainChart && mainChart.resetZoom) {
      mainChart.resetZoom();
    }
  }

  // Listen for control changes and zoom reset
  document.addEventListener('chart-controls-changed', () => {
    if (cachedData) {
      const controls = ChartControls.getState();
      renderMain(controls);
      renderVolume(controls);
      renderRSI(controls);
      renderMACD(controls);
    }
  });

  document.addEventListener('chart-zoom-reset', resetZoom);

  // Public API
  return { render, clear, resetZoom };
})();
