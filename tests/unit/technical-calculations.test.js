/**
 * Unit tests for technical analysis calculations
 * Tests pure mathematical functions extracted from TechnicalAnalyzer
 */

// Since frontend modules are IIFEs, we replicate the core calculation functions here for testing.
// These MUST be kept in sync with frontend/js/modules/technical-analyzer.js

function calculateSMA(prices, period) {
  if (prices.length < period) return null;
  const sum = prices.slice(-period).reduce((a, b) => a + b, 0);
  return parseFloat((sum / period).toFixed(2));
}

function calculateEMA(prices, period) {
  if (prices.length < period) return null;
  const multiplier = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * multiplier + ema * (1 - multiplier);
  }
  return ema;
}

function calculateEMASeries(prices, period) {
  if (prices.length < period) return [];
  const multiplier = 2 / (period + 1);
  const series = [];
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  series.push(ema);
  for (let i = period; i < prices.length; i++) {
    ema = prices[i] * multiplier + ema * (1 - multiplier);
    series.push(ema);
  }
  return series;
}

function calculateRSI(prices, period = 14) {
  if (prices.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = prices[i] - prices[i - 1];
    if (diff > 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  let rsi = 100 - 100 / (1 + rs);
  for (let i = period + 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    const currentGain = diff > 0 ? diff : 0;
    const currentLoss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + currentGain) / period;
    avgLoss = (avgLoss * (period - 1) + currentLoss) / period;
    rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi = 100 - 100 / (1 + rs);
  }
  return parseFloat(rsi.toFixed(2));
}

function calculateMACD(prices) {
  if (prices.length < 26) return null;
  const ema12Series = calculateEMASeries(prices, 12);
  const ema26Series = calculateEMASeries(prices, 26);
  if (ema12Series.length === 0 || ema26Series.length === 0) return null;
  const offset = 26 - 12;
  const macdValues = [];
  for (let i = 0; i < ema26Series.length; i++) {
    macdValues.push(ema12Series[i + offset] - ema26Series[i]);
  }
  const macdLine = macdValues[macdValues.length - 1];
  const signalLine = macdValues.length >= 9 ? calculateEMA(macdValues, 9) : null;
  const histogram = macdLine - (signalLine || 0);
  return {
    macd: parseFloat(macdLine.toFixed(4)),
    signal: signalLine ? parseFloat(signalLine.toFixed(4)) : null,
    histogram: parseFloat(histogram.toFixed(4)),
  };
}

function calculatePivots(high, low, close) {
  const P = (high + low + close) / 3;
  const R2 = P + (high - low);
  const R1 = 2 * P - low;
  const S1 = 2 * P - high;
  const S2 = P - (high - low);
  return {
    R2: parseFloat(R2.toFixed(2)),
    R1: parseFloat(R1.toFixed(2)),
    P: parseFloat(P.toFixed(2)),
    S1: parseFloat(S1.toFixed(2)),
    S2: parseFloat(S2.toFixed(2)),
  };
}

function calculateBollingerBands(prices, period = 20, stdDevMultiplier = 2) {
  if (prices.length < period) return null;
  const recentPrices = prices.slice(-period);
  const sma = recentPrices.reduce((a, b) => a + b, 0) / period;
  const squaredDiffs = recentPrices.map((price) => Math.pow(price - sma, 2));
  const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / period;
  const stdDev = Math.sqrt(avgSquaredDiff);
  return {
    upper: parseFloat((sma + stdDev * stdDevMultiplier).toFixed(2)),
    middle: parseFloat(sma.toFixed(2)),
    lower: parseFloat((sma - stdDev * stdDevMultiplier).toFixed(2)),
    width: parseFloat(((sma + stdDev * stdDevMultiplier) - (sma - stdDev * stdDevMultiplier)).toFixed(2)),
  };
}

// ============================================================
// TESTS
// ============================================================

describe('SMA Calculation', () => {
  test('calculates correct SMA for known values', () => {
    const prices = [10, 20, 30, 40, 50];
    expect(calculateSMA(prices, 3)).toBe(40); // (30+40+50)/3
    expect(calculateSMA(prices, 5)).toBe(30); // (10+20+30+40+50)/5
  });

  test('returns null when insufficient data', () => {
    expect(calculateSMA([10, 20], 5)).toBeNull();
  });

  test('handles single element period', () => {
    expect(calculateSMA([42], 1)).toBe(42);
  });
});

describe('EMA Calculation', () => {
  test('returns null when insufficient data', () => {
    expect(calculateEMA([10, 20], 5)).toBeNull();
  });

  test('EMA converges to SMA when all prices are the same', () => {
    const prices = Array(50).fill(100);
    expect(calculateEMA(prices, 12)).toBeCloseTo(100, 2);
  });

  test('EMA reacts faster to recent prices than SMA', () => {
    const prices = Array(50).fill(100);
    prices.push(200); // spike
    const ema = calculateEMA(prices, 12);
    const sma = calculateSMA(prices, 12);
    // EMA should react more to the 200 spike
    expect(ema).toBeGreaterThan(sma);
  });
});

describe('EMA Series', () => {
  test('returns correct number of elements', () => {
    const prices = Array(50).fill(100);
    const series = calculateEMASeries(prices, 12);
    // First EMA at index 12, then one for each remaining price
    expect(series.length).toBe(50 - 12 + 1);
  });

  test('returns empty array when insufficient data', () => {
    expect(calculateEMASeries([10], 5)).toEqual([]);
  });
});

describe('RSI Calculation', () => {
  test('returns null when insufficient data', () => {
    expect(calculateRSI([10, 20, 30], 14)).toBeNull();
  });

  test('RSI is high (>70) in strong uptrend', () => {
    // Monotonically increasing prices
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + i * 2);
    const rsi = calculateRSI(prices);
    expect(rsi).toBeGreaterThan(70);
  });

  test('RSI is low (<30) in strong downtrend', () => {
    // Monotonically decreasing prices (kept positive)
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(500 - i);
    const rsi = calculateRSI(prices);
    expect(rsi).not.toBeNaN();
    expect(rsi).toBeLessThan(30);
  });

  test('RSI is near 50 in flat market', () => {
    // Alternating up and down
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + (i % 2 === 0 ? 1 : -1));
    const rsi = calculateRSI(prices);
    expect(rsi).toBeGreaterThan(40);
    expect(rsi).toBeLessThan(60);
  });

  test('RSI approaches 100 when all gains and no losses', () => {
    const prices = [];
    for (let i = 0; i < 50; i++) prices.push(100 + i);
    const rsi = calculateRSI(prices);
    expect(rsi).toBeGreaterThanOrEqual(98);
  });
});

describe('MACD Calculation', () => {
  test('returns null when insufficient data', () => {
    expect(calculateMACD(Array(20).fill(100))).toBeNull();
  });

  test('returns valid MACD object with enough data', () => {
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + Math.sin(i / 5) * 10);
    const macd = calculateMACD(prices);
    expect(macd).not.toBeNull();
    expect(macd).toHaveProperty('macd');
    expect(macd).toHaveProperty('signal');
    expect(macd).toHaveProperty('histogram');
  });

  test('MACD is positive in uptrend', () => {
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + i);
    const macd = calculateMACD(prices);
    expect(macd.macd).toBeGreaterThan(0);
  });

  test('MACD is negative in downtrend', () => {
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(200 - i);
    const macd = calculateMACD(prices);
    expect(macd.macd).toBeLessThan(0);
  });

  test('histogram equals macd minus signal', () => {
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + Math.sin(i / 5) * 10);
    const macd = calculateMACD(prices);
    expect(macd.histogram).toBeCloseTo(macd.macd - macd.signal, 3);
  });
});

describe('Pivot Points', () => {
  test('calculates correct pivot values', () => {
    const pivots = calculatePivots(110, 90, 100);
    // P = (110 + 90 + 100) / 3 = 100
    expect(pivots.P).toBe(100);
    // R1 = 2*100 - 90 = 110
    expect(pivots.R1).toBe(110);
    // S1 = 2*100 - 110 = 90
    expect(pivots.S1).toBe(90);
    // R2 = 100 + (110-90) = 120
    expect(pivots.R2).toBe(120);
    // S2 = 100 - (110-90) = 80
    expect(pivots.S2).toBe(80);
  });

  test('R2 > R1 > P > S1 > S2 always holds', () => {
    const pivots = calculatePivots(150, 130, 140);
    expect(pivots.R2).toBeGreaterThan(pivots.R1);
    expect(pivots.R1).toBeGreaterThan(pivots.P);
    expect(pivots.P).toBeGreaterThan(pivots.S1);
    expect(pivots.S1).toBeGreaterThan(pivots.S2);
  });
});

describe('Bollinger Bands', () => {
  test('returns null when insufficient data', () => {
    expect(calculateBollingerBands(Array(10).fill(100))).toBeNull();
  });

  test('bands are equal when all prices are the same', () => {
    const prices = Array(30).fill(100);
    const bb = calculateBollingerBands(prices);
    expect(bb.upper).toBe(100);
    expect(bb.middle).toBe(100);
    expect(bb.lower).toBe(100);
    expect(bb.width).toBe(0);
  });

  test('upper > middle > lower always', () => {
    const prices = [];
    for (let i = 0; i < 30; i++) prices.push(100 + Math.random() * 20);
    const bb = calculateBollingerBands(prices);
    expect(bb.upper).toBeGreaterThan(bb.middle);
    expect(bb.middle).toBeGreaterThan(bb.lower);
  });

  test('width equals upper minus lower', () => {
    const prices = [];
    for (let i = 0; i < 30; i++) prices.push(100 + Math.random() * 20);
    const bb = calculateBollingerBands(prices);
    expect(bb.width).toBeCloseTo(bb.upper - bb.lower, 1);
  });
});

describe('RSI Series', () => {
  function calculateRSISeries(prices, period = 14) {
    if (prices.length < period + 1) return [];
    const series = new Array(period).fill(null);
    let gains = 0;
    let losses = 0;
    for (let i = 1; i <= period; i++) {
      const diff = prices[i] - prices[i - 1];
      if (diff > 0) gains += diff;
      else losses -= diff;
    }
    let avgGain = gains / period;
    let avgLoss = losses / period;
    let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    series.push(parseFloat((100 - 100 / (1 + rs)).toFixed(2)));
    for (let i = period + 1; i < prices.length; i++) {
      const diff = prices[i] - prices[i - 1];
      avgGain = (avgGain * (period - 1) + (diff > 0 ? diff : 0)) / period;
      avgLoss = (avgLoss * (period - 1) + (diff < 0 ? -diff : 0)) / period;
      rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      series.push(parseFloat((100 - 100 / (1 + rs)).toFixed(2)));
    }
    return series;
  }

  test('returns correct length', () => {
    const prices = [];
    for (let i = 0; i < 50; i++) prices.push(100 + i);
    const series = calculateRSISeries(prices);
    expect(series.length).toBe(50);
    expect(series[13]).toBeNull(); // first 14 are null
    expect(series[14]).not.toBeNull(); // RSI starts at index 14
  });

  test('returns empty for insufficient data', () => {
    expect(calculateRSISeries([10, 20])).toEqual([]);
  });

  test('last value matches single RSI', () => {
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + Math.sin(i / 5) * 10);
    const series = calculateRSISeries(prices);
    const singleRSI = calculateRSI(prices);
    expect(series[series.length - 1]).toBeCloseTo(singleRSI, 1);
  });
});

describe('MACD Series', () => {
  test('returns null for insufficient data', () => {
    const result = calculateMACDSeries(Array(20).fill(100));
    expect(result).toBeNull();
  });

  test('returns aligned arrays', () => {
    const prices = [];
    for (let i = 0; i < 100; i++) prices.push(100 + i);
    const result = calculateMACDSeries(prices);
    expect(result).not.toBeNull();
    // All arrays should equal input length
    expect(result.macdLine.length).toBe(100);
    expect(result.signalLine.length).toBe(100);
    expect(result.histogram.length).toBe(100);
    // MACD line starts at index 25 (null before)
    expect(result.macdLine[24]).toBeNull();
    expect(result.macdLine[25]).not.toBeNull();
  });
});

function calculateMACDSeries(prices) {
  if (prices.length < 26) return null;
  const ema12Series = calculateEMASeries(prices, 12);
  const ema26Series = calculateEMASeries(prices, 26);
  if (ema12Series.length === 0 || ema26Series.length === 0) return null;
  const offset = 26 - 12;
  const macdValues = [];
  for (let i = 0; i < ema26Series.length; i++) {
    macdValues.push(ema12Series[i + offset] - ema26Series[i]);
  }
  const signalSeries = calculateEMASeries(macdValues, 9);
  const signalOffset = 9 - 1;
  const n = prices.length;
  const macdStart = 25;
  const signalStart = macdStart + signalOffset;
  const macdLine = new Array(n).fill(null);
  const signalLine = new Array(n).fill(null);
  const histogram = new Array(n).fill(null);
  for (let i = 0; i < macdValues.length; i++) {
    macdLine[macdStart + i] = parseFloat(macdValues[i].toFixed(4));
  }
  for (let i = 0; i < signalSeries.length; i++) {
    signalLine[signalStart + i] = parseFloat(signalSeries[i].toFixed(4));
    const macdIdx = i + signalOffset;
    histogram[signalStart + i] = parseFloat((macdValues[macdIdx] - signalSeries[i]).toFixed(4));
  }
  return { macdLine, signalLine, histogram };
}

describe('Bollinger Bands Series', () => {
  function calculateBollingerBandsSeries(prices, period = 20, stdDevMultiplier = 2) {
    if (prices.length < period) return null;
    const upper = new Array(period - 1).fill(null);
    const middle = new Array(period - 1).fill(null);
    const lower = new Array(period - 1).fill(null);
    for (let i = period - 1; i < prices.length; i++) {
      const slice = prices.slice(i - period + 1, i + 1);
      const sma = slice.reduce((a, b) => a + b, 0) / period;
      const variance = slice.reduce((sum, p) => sum + Math.pow(p - sma, 2), 0) / period;
      const stdDev = Math.sqrt(variance);
      middle.push(parseFloat(sma.toFixed(2)));
      upper.push(parseFloat((sma + stdDev * stdDevMultiplier).toFixed(2)));
      lower.push(parseFloat((sma - stdDev * stdDevMultiplier).toFixed(2)));
    }
    return { upper, middle, lower };
  }

  test('returns null for insufficient data', () => {
    expect(calculateBollingerBandsSeries(Array(10).fill(100))).toBeNull();
  });

  test('returns correct length arrays', () => {
    const prices = [];
    for (let i = 0; i < 50; i++) prices.push(100 + Math.sin(i) * 5);
    const bb = calculateBollingerBandsSeries(prices);
    expect(bb).not.toBeNull();
    expect(bb.upper.length).toBe(50);
    expect(bb.middle.length).toBe(50);
    expect(bb.lower.length).toBe(50);
    // First 19 should be null
    expect(bb.upper[18]).toBeNull();
    expect(bb.upper[19]).not.toBeNull();
  });

  test('upper > middle > lower for non-constant prices', () => {
    const prices = [];
    for (let i = 0; i < 50; i++) prices.push(100 + Math.random() * 20);
    const bb = calculateBollingerBandsSeries(prices);
    const lastIdx = bb.upper.length - 1;
    expect(bb.upper[lastIdx]).toBeGreaterThan(bb.middle[lastIdx]);
    expect(bb.middle[lastIdx]).toBeGreaterThan(bb.lower[lastIdx]);
  });
});

describe('Risk Management Calculations', () => {
  function calculatePositionSize({ accountSize, riskPercent, entryPrice, stopLoss }) {
    if (!entryPrice || !stopLoss) return { shares: 0, riskAmount: 0, valid: false };
    const riskPerShare = Math.abs(entryPrice - stopLoss);
    if (riskPerShare === 0) return { shares: 0, riskAmount: 0, riskPercent: 0, riskPerShare: 0, valid: false };
    const maxRiskAmount = (accountSize * riskPercent) / 100;
    const shares = Math.floor(maxRiskAmount / riskPerShare);
    const actualRiskAmount = shares * riskPerShare;
    return {
      shares: Math.max(shares, 0),
      riskAmount: parseFloat(actualRiskAmount.toFixed(2)),
      riskPercent: (actualRiskAmount / accountSize) * 100,
      riskPerShare: parseFloat(riskPerShare.toFixed(2)),
      valid: shares > 0,
    };
  }

  test('calculates correct position size', () => {
    const result = calculatePositionSize({
      accountSize: 100000,
      riskPercent: 2,
      entryPrice: 100,
      stopLoss: 95,
    });
    // Max risk = $2000, risk per share = $5, shares = 400
    expect(result.shares).toBe(400);
    expect(result.riskAmount).toBe(2000);
    expect(result.riskPerShare).toBe(5);
    expect(result.valid).toBe(true);
  });

  test('returns 0 shares when entry equals stop loss', () => {
    const result = calculatePositionSize({
      accountSize: 100000,
      riskPercent: 2,
      entryPrice: 100,
      stopLoss: 100,
    });
    expect(result.shares).toBe(0);
  });

  test('handles small account sizes', () => {
    const result = calculatePositionSize({
      accountSize: 1000,
      riskPercent: 1,
      entryPrice: 500,
      stopLoss: 490,
    });
    // Max risk = $10, risk per share = $10, shares = 1
    expect(result.shares).toBe(1);
    expect(result.valid).toBe(true);
  });

  test('risk/reward ratio calculation', () => {
    const entryPrice = 100;
    const stopLoss = 95;
    const targetPrice = 115;
    const risk = Math.abs(entryPrice - stopLoss);  // 5
    const reward = Math.abs(targetPrice - entryPrice); // 15
    const rr = reward / risk; // 3
    expect(rr).toBe(3);
  });
});
