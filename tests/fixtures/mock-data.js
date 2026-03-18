/**
 * Mock data for unit tests
 */

// Generate mock OHLCV data with realistic uptrend pattern
function generateMockOHLCV(days = 300, startPrice = 100) {
  const data = [];
  let price = startPrice;

  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() - (days - i));

    const dailyReturn = (Math.random() - 0.45) * 0.03; // Slight upward bias
    price = price * (1 + dailyReturn);

    const high = price * (1 + Math.random() * 0.02);
    const low = price * (1 - Math.random() * 0.02);
    const open = low + Math.random() * (high - low);
    const close = low + Math.random() * (high - low);
    const volume = Math.floor(1000000 + Math.random() * 5000000);

    data.push({
      date: date.toISOString().split('T')[0],
      timestamp: Math.floor(date.getTime() / 1000),
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume,
    });
  }

  return data;
}

// Simple uptrend data (predictable for testing)
function generateSimpleUptrend(days = 300, startPrice = 100) {
  const data = [];
  for (let i = 0; i < days; i++) {
    const price = startPrice + i * 0.5; // +$0.50 per day
    data.push({
      date: `2025-01-${String(i + 1).padStart(2, '0')}`,
      open: price - 0.2,
      high: price + 1,
      low: price - 1,
      close: price,
      volume: 2000000,
    });
  }
  return data;
}

// Simple downtrend data
function generateSimpleDowntrend(days = 300, startPrice = 200) {
  const data = [];
  for (let i = 0; i < days; i++) {
    const price = startPrice - i * 0.3;
    data.push({
      date: `2025-01-${String(i + 1).padStart(2, '0')}`,
      open: price + 0.2,
      high: price + 1,
      low: price - 1,
      close: Math.max(price, 1),
      volume: 2000000,
    });
  }
  return data;
}

// Mock fundamentals
const mockFundamentals = {
  good: {
    earningsGrowth: 0.35,
    revenueGrowth: 0.25,
    profitMargins: 0.20,
    grossMargins: 0.45,
    operatingMargins: 0.25,
    returnOnEquity: 0.30,
    returnOnAssets: 0.15,
    debtToEquity: 0.5,
    epsGrowth: 30,
    marginTrend: 'expanding',
  },
  weak: {
    earningsGrowth: -0.10,
    revenueGrowth: -0.05,
    profitMargins: 0.05,
    grossMargins: 0.20,
    operatingMargins: 0.05,
    returnOnEquity: 0.05,
    returnOnAssets: 0.02,
    debtToEquity: 3.0,
    epsGrowth: -5,
    marginTrend: 'contracting',
  },
};

module.exports = {
  generateMockOHLCV,
  generateSimpleUptrend,
  generateSimpleDowntrend,
  mockFundamentals,
};
