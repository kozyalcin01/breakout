/**
 * Chart Renderer Component
 * Renders interactive price charts with technical overlays
 */

const ChartRenderer = (() => {
  let chart = null;
  const chartCanvas = document.getElementById('price-chart');
  const chartCtx = chartCanvas ? chartCanvas.getContext('2d') : null;

  /**
   * Render chart
   */
  function render(historicalData, technical, currentPrice) {
    if (!chartCtx || !historicalData || historicalData.length === 0) {
      return;
    }

    // Prepare data
    const dates = historicalData.map((d) => d.date || d.datetime || '');
    const closes = historicalData.map((d) => d.close || d.Close || 0);
    const highs = historicalData.map((d) => d.high || d.High || 0);
    const lows = historicalData.map((d) => d.low || d.Low || 0);

    // Calculate moving averages
    const ma50 = calculateMA(closes, 50);
    const ma200 = calculateMA(closes, 200);

    // Destroy existing chart
    if (chart) {
      chart.destroy();
    }

    // Create new chart
    chart = new Chart(chartCtx, {
      type: 'line',
      data: {
        labels: dates,
        datasets: [
          // Price line
          {
            label: 'Price',
            data: closes,
            borderColor: CONFIG.UI.COLOR_POSITIVE,
            backgroundColor: 'rgba(59, 130, 246, 0.05)',
            borderWidth: 2,
            tension: 0.3,
            fill: false,
            yAxisID: 'y',
          },

          // MA50
          {
            label: 'MA50',
            data: ma50,
            borderColor: CONFIG.UI.COLOR_NEGATIVE,
            borderWidth: 1.5,
            borderDash: [5, 5],
            fill: false,
            tension: 0.3,
            yAxisID: 'y',
            pointRadius: 0,
          },

          // MA200
          {
            label: 'MA200',
            data: ma200,
            borderColor: CONFIG.UI.COLOR_SUCCESS,
            borderWidth: 1.5,
            borderDash: [5, 5],
            fill: false,
            tension: 0.3,
            yAxisID: 'y',
            pointRadius: 0,
          },

          // Resistance line
          ...(technical && technical.resistance
            ? [
                {
                  label: 'Resistance',
                  data: Array(dates.length).fill(
                    technical.resistance[0] || null
                  ),
                  borderColor: CONFIG.UI.COLOR_NEGATIVE,
                  borderWidth: 1,
                  borderDash: [3, 3],
                  fill: false,
                  tension: 0,
                  yAxisID: 'y',
                  pointRadius: 0,
                },
              ]
            : []),

          // Support line
          ...(technical && technical.support
            ? [
                {
                  label: 'Support',
                  data: Array(dates.length).fill(technical.support[0] || null),
                  borderColor: CONFIG.UI.COLOR_SUCCESS,
                  borderWidth: 1,
                  borderDash: [3, 3],
                  fill: false,
                  tension: 0,
                  yAxisID: 'y',
                  pointRadius: 0,
                },
              ]
            : []),
        ],
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              usePointStyle: true,
              padding: 15,
              font: {
                size: 12,
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            padding: 12,
            titleFont: { size: 13 },
            bodyFont: { size: 12 },
            borderColor: '#ddd',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            display: true,
            ticks: {
              maxTicksLimit: 10,
              font: { size: 11 },
            },
            grid: {
              drawBorder: false,
              color: 'rgba(200, 200, 200, 0.1)',
            },
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            ticks: {
              font: { size: 11 },
              callback: (value) => `$${value.toFixed(0)}`,
            },
            grid: {
              color: 'rgba(200, 200, 200, 0.1)',
            },
          },
        },
      },
    });
  }

  /**
   * Calculate moving average helper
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
   * Clear chart
   */
  function clear() {
    if (chart) {
      chart.destroy();
      chart = null;
    }
  }

  // Public API
  return {
    render,
    clear,
  };
})();
