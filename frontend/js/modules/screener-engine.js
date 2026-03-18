/**
 * Screener Engine Module
 * Client-side filtering and sorting of screened stocks
 */

const ScreenerEngine = (() => {
  /**
   * Process raw screener results into analyzable rows
   */
  function processResults(results) {
    return results
      .filter((r) => r.success && r.data)
      .map((r) => {
        const d = r.data;
        const price = d.quote?.currentPrice || d.quote?.price || 0;
        const ma50 = null; // Will be calculated if historical data available
        const ma200 = null;

        return {
          symbol: r.symbol,
          price,
          change: d.quote?.change || 0,
          changePercent: d.quote?.changePercent || 0,
          volume: d.quote?.volume || 0,
          avgVolume: d.quote?.avgVolume || 0,
          marketCap: d.fundamentals?.marketCap || 0,
          peRatio: d.fundamentals?.peRatio || 0,
          epsGrowth: d.fundamentals?.epsGrowth || 0,
          revenueGrowth: d.fundamentals?.revenueGrowth || 0,
          relativeStrength: d.quote?.relativeStrength || 0,
          raw: d,
        };
      });
  }

  /**
   * Filter results by criteria
   */
  function filter(rows, criteria) {
    return rows.filter((row) => {
      if (criteria.minPrice && row.price < criteria.minPrice) return false;
      if (criteria.maxPrice && row.price > criteria.maxPrice) return false;
      if (criteria.minVolume && row.volume < criteria.minVolume) return false;
      if (criteria.minEpsGrowth && row.epsGrowth < criteria.minEpsGrowth) return false;
      if (criteria.minRevenueGrowth && row.revenueGrowth < criteria.minRevenueGrowth) return false;
      if (criteria.positiveChangeOnly && row.changePercent <= 0) return false;
      return true;
    });
  }

  /**
   * Sort results by a field
   */
  function sort(rows, field, ascending = false) {
    return [...rows].sort((a, b) => {
      const va = a[field] || 0;
      const vb = b[field] || 0;
      return ascending ? va - vb : vb - va;
    });
  }

  /**
   * Predefined ticker lists
   */
  const PRESETS = {
    'SP500 Leaders': ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'META', 'TSLA', 'BRK-B', 'UNH', 'JNJ'],
    'Tech Growth': ['NVDA', 'AMD', 'AVGO', 'CRM', 'NOW', 'ADBE', 'PANW', 'SNPS', 'CDNS', 'MRVL'],
    'Momentum': ['PLTR', 'AXON', 'DECK', 'DASH', 'UBER', 'COIN', 'DUOL', 'TOST', 'APP', 'CELH'],
  };

  return { processResults, filter, sort, PRESETS };
})();
