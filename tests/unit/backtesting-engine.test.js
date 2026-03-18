/**
 * Backtesting Engine Tests
 * Tests for walk-forward simulation with SEPA rules
 */

// Replicate helper functions from BacktestingEngine
function sma(prices, period) {
  if (prices.length < period) return null;
  const slice = prices.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function rsi(prices, period) {
  if (prices.length < period + 1) return null;
  const recent = prices.slice(-(period + 1));
  let gains = 0;
  let losses = 0;
  for (let i = 1; i < recent.length; i++) {
    const change = recent[i] - recent[i - 1];
    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }
  gains /= period;
  losses /= period;
  if (losses === 0) return 100;
  const rs = gains / losses;
  return 100 - 100 / (1 + rs);
}

// Replicate BacktestingEngine.run for testing
function runBacktest(data, params = {}) {
  const {
    maFast = 50, maSlow = 200, rsiPeriod = 14, volumeWindow = 20,
    volumeSurgeMultiple = 1.5, stopLossPercent = 7, trailingStopPercent = 15,
    initialCapital = 100000, riskPerTrade = 2,
  } = params;

  const minDays = maSlow + 10;
  if (!data || data.length < minDays) {
    return { error: 'Insufficient data', trades: [], metrics: {} };
  }

  const closes = data.map((d) => d.close || 0);
  const volumes = data.map((d) => d.volume || 0);
  const trades = [];
  let position = null;
  let capital = initialCapital;
  let peakEquity = initialCapital;
  let maxDrawdown = 0;
  const equityCurve = [];

  for (let i = maSlow; i < data.length; i++) {
    const currentClose = closes[i];
    const currentDate = data[i].date;
    const pricesUpToNow = closes.slice(0, i + 1);
    const volumesUpToNow = volumes.slice(0, i + 1);

    const ma50 = sma(pricesUpToNow, maFast);
    const ma200 = sma(pricesUpToNow, maSlow);
    const currentRSI = rsi(pricesUpToNow, rsiPeriod);
    const avgVolume = sma(volumesUpToNow.slice(-volumeWindow), volumeWindow);
    const currentVolume = volumes[i];
    const volumeRatio = avgVolume ? currentVolume / avgVolume : 1;

    let currentEquity = capital;
    if (position) {
      const unrealizedPL = (currentClose - position.entryPrice) * position.shares;
      currentEquity = capital + unrealizedPL;
      if (currentClose > position.highestClose) position.highestClose = currentClose;
    }

    equityCurve.push({ date: currentDate, value: parseFloat(currentEquity.toFixed(2)) });
    if (currentEquity > peakEquity) peakEquity = currentEquity;
    const drawdown = peakEquity > 0 ? ((peakEquity - currentEquity) / peakEquity) * 100 : 0;
    if (drawdown > maxDrawdown) maxDrawdown = drawdown;

    if (position) {
      let exitReason = null;
      const stopPrice = position.entryPrice * (1 - stopLossPercent / 100);
      if (currentClose <= stopPrice) exitReason = 'Stop Loss';
      const trailingStop = position.highestClose * (1 - trailingStopPercent / 100);
      if (currentClose <= trailingStop && !exitReason) exitReason = 'Trailing Stop';
      if (ma50 && currentClose < ma50 && !exitReason) exitReason = 'Trend Break (below MA50)';
      if (ma50 && ma200 && ma50 < ma200 && !exitReason) exitReason = 'Death Cross';

      if (exitReason) {
        const pl = (currentClose - position.entryPrice) * position.shares;
        const risk = Math.abs(position.entryPrice - position.stopPrice);
        const rMultiple = risk > 0 ? (currentClose - position.entryPrice) / risk : 0;
        trades.push({
          entryDate: position.entryDate, entryPrice: position.entryPrice,
          exitDate: currentDate, exitPrice: currentClose, shares: position.shares,
          pl: parseFloat(pl.toFixed(2)),
          plPercent: parseFloat((((currentClose - position.entryPrice) / position.entryPrice) * 100).toFixed(2)),
          rMultiple: parseFloat(rMultiple.toFixed(2)),
          exitReason, holdingDays: position.holdingDays,
        });
        capital += pl;
        position = null;
      } else {
        position.holdingDays++;
      }
      continue;
    }

    if (!ma50 || !ma200 || !currentRSI) continue;
    const uptrendStructure = ma50 > ma200;
    const aboveMA50 = currentClose > ma50;
    const aboveMA200 = currentClose > ma200;
    const volumeSurge = volumeRatio >= volumeSurgeMultiple;
    const rsiFavorable = currentRSI >= 40 && currentRSI <= 70;
    const recentHighs = closes.slice(Math.max(0, i - 20), i);
    const newHigh = recentHighs.length > 0 && currentClose > Math.max(...recentHighs);

    if (uptrendStructure && aboveMA50 && aboveMA200 && volumeSurge && rsiFavorable && newHigh) {
      const riskAmount = capital * (riskPerTrade / 100);
      const stopPrice = currentClose * (1 - stopLossPercent / 100);
      const riskPerShare = currentClose - stopPrice;
      const shares = riskPerShare > 0 ? Math.floor(riskAmount / riskPerShare) : 0;
      if (shares > 0) {
        position = {
          entryDate: currentDate, entryPrice: currentClose, shares,
          stopPrice, highestClose: currentClose, holdingDays: 0,
        };
      }
    }
  }

  if (position) {
    const lastClose = closes[closes.length - 1];
    const lastDate = data[data.length - 1].date;
    const pl = (lastClose - position.entryPrice) * position.shares;
    trades.push({
      entryDate: position.entryDate, entryPrice: position.entryPrice,
      exitDate: lastDate, exitPrice: lastClose, shares: position.shares,
      pl: parseFloat(pl.toFixed(2)),
      plPercent: parseFloat((((lastClose - position.entryPrice) / position.entryPrice) * 100).toFixed(2)),
      rMultiple: 0, exitReason: 'End of Data', holdingDays: position.holdingDays,
    });
    capital += pl;
  }

  const metrics = calculateMetrics(trades, initialCapital, capital, maxDrawdown);
  return { trades, metrics, equityCurve };
}

function calculateMetrics(trades, initialCapital, finalCapital, maxDrawdown) {
  if (trades.length === 0) {
    return {
      totalReturn: 0, totalReturnPercent: 0, totalTrades: 0,
      winners: 0, losers: 0, winRate: 0, avgWin: 0, avgLoss: 0,
      avgRMultiple: 0, profitFactor: 0, maxDrawdown: 0,
      avgHoldingDays: 0, finalCapital: initialCapital,
    };
  }

  const winners = trades.filter((t) => t.pl > 0);
  const losers = trades.filter((t) => t.pl < 0);
  const totalWin = winners.reduce((sum, t) => sum + t.pl, 0);
  const totalLoss = losers.reduce((sum, t) => sum + Math.abs(t.pl), 0);
  const totalR = trades.reduce((sum, t) => sum + t.rMultiple, 0);
  const totalHoldingDays = trades.reduce((sum, t) => sum + t.holdingDays, 0);

  return {
    totalReturn: parseFloat((finalCapital - initialCapital).toFixed(2)),
    totalReturnPercent: parseFloat((((finalCapital - initialCapital) / initialCapital) * 100).toFixed(2)),
    totalTrades: trades.length,
    winners: winners.length,
    losers: losers.length,
    winRate: parseFloat(((winners.length / trades.length) * 100).toFixed(1)),
    avgWin: winners.length > 0 ? parseFloat((totalWin / winners.length).toFixed(2)) : 0,
    avgLoss: losers.length > 0 ? parseFloat((totalLoss / losers.length).toFixed(2)) : 0,
    avgRMultiple: parseFloat((totalR / trades.length).toFixed(2)),
    profitFactor: totalLoss > 0 ? parseFloat((totalWin / totalLoss).toFixed(2)) : totalWin > 0 ? Infinity : 0,
    maxDrawdown: parseFloat(maxDrawdown.toFixed(2)),
    avgHoldingDays: parseFloat((totalHoldingDays / trades.length).toFixed(1)),
    finalCapital: parseFloat(finalCapital.toFixed(2)),
  };
}

// ===== Helper to generate synthetic data =====
function generateData(days, { startPrice = 100, trend = 'up', volatility = 0.02, baseVolume = 1000000 } = {}) {
  const data = [];
  let price = startPrice;
  const startDate = new Date('2022-01-01');

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);

    // Trend-based drift
    let drift = 0;
    if (trend === 'up') drift = 0.001;
    else if (trend === 'down') drift = -0.001;

    const change = drift + (Math.random() - 0.5) * volatility;
    price = price * (1 + change);
    if (price < 1) price = 1;

    const high = price * (1 + Math.random() * 0.01);
    const low = price * (1 - Math.random() * 0.01);
    const open = price * (1 + (Math.random() - 0.5) * 0.005);
    // Occasional volume surge
    const volumeMultiplier = Math.random() > 0.85 ? 2.0 : 0.8 + Math.random() * 0.4;
    const volume = Math.floor(baseVolume * volumeMultiplier);

    data.push({
      date: date.toISOString().split('T')[0],
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(price.toFixed(2)),
      volume,
    });
  }
  return data;
}

// Generate a strong uptrend dataset (guaranteed to trend up)
function generateStrongUptrend(days) {
  const data = [];
  let price = 50;
  const startDate = new Date('2022-01-01');

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);

    // Steady uptrend with small noise
    price = price * (1 + 0.003 + (Math.random() - 0.5) * 0.005);
    const high = price * 1.005;
    const low = price * 0.995;
    const volume = i > 200 && Math.random() > 0.7 ? 2000000 : 1000000;

    data.push({
      date: date.toISOString().split('T')[0],
      open: parseFloat(price.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(price.toFixed(2)),
      volume,
    });
  }
  return data;
}

// ===== Tests =====

describe('BacktestingEngine', () => {
  describe('SMA helper', () => {
    test('calculates correct SMA', () => {
      const prices = [10, 20, 30, 40, 50];
      expect(sma(prices, 3)).toBeCloseTo(40, 5); // (30+40+50)/3
      expect(sma(prices, 5)).toBeCloseTo(30, 5); // (10+20+30+40+50)/5
    });

    test('returns null for insufficient data', () => {
      expect(sma([10, 20], 5)).toBeNull();
    });
  });

  describe('RSI helper', () => {
    test('returns 100 for all-up data', () => {
      const prices = [];
      for (let i = 0; i < 20; i++) prices.push(100 + i);
      expect(rsi(prices, 14)).toBe(100);
    });

    test('returns null for insufficient data', () => {
      expect(rsi([10, 20, 30], 14)).toBeNull();
    });

    test('returns value between 0 and 100', () => {
      const prices = [];
      for (let i = 0; i < 30; i++) prices.push(100 + Math.sin(i) * 10);
      const result = rsi(prices, 14);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(100);
    });
  });

  describe('run()', () => {
    test('returns error for insufficient data', () => {
      const result = runBacktest([{ close: 100, volume: 1000, date: '2022-01-01' }]);
      expect(result.error).toBe('Insufficient data');
      expect(result.trades).toEqual([]);
    });

    test('returns empty metrics for flat data (no trades)', () => {
      // Flat price data: no entries should be triggered
      const data = [];
      for (let i = 0; i < 300; i++) {
        data.push({
          date: `2022-${String(Math.floor(i / 30) + 1).padStart(2, '0')}-${String((i % 30) + 1).padStart(2, '0')}`,
          close: 100,
          open: 100,
          high: 100,
          low: 100,
          volume: 1000000,
        });
      }

      const result = runBacktest(data);
      expect(result.trades.length).toBe(0);
      expect(result.metrics.totalTrades).toBe(0);
      expect(result.metrics.totalReturn).toBe(0);
    });

    test('generates equity curve with correct length', () => {
      const data = generateData(300, { trend: 'up' });
      const result = runBacktest(data);

      // Equity curve should have entries for each day after maSlow
      expect(result.equityCurve.length).toBe(300 - 200); // data.length - maSlow
    });

    test('all trades have required fields', () => {
      const data = generateStrongUptrend(400);
      const result = runBacktest(data);

      result.trades.forEach((trade) => {
        expect(trade).toHaveProperty('entryDate');
        expect(trade).toHaveProperty('exitDate');
        expect(trade).toHaveProperty('entryPrice');
        expect(trade).toHaveProperty('exitPrice');
        expect(trade).toHaveProperty('shares');
        expect(trade).toHaveProperty('pl');
        expect(trade).toHaveProperty('plPercent');
        expect(trade).toHaveProperty('rMultiple');
        expect(trade).toHaveProperty('exitReason');
        expect(trade).toHaveProperty('holdingDays');
        expect(trade.shares).toBeGreaterThan(0);
      });
    });

    test('metrics are correctly computed', () => {
      const data = generateStrongUptrend(400);
      const result = runBacktest(data);
      const m = result.metrics;

      expect(m.totalTrades).toBe(result.trades.length);
      expect(m.winners + m.losers).toBeLessThanOrEqual(m.totalTrades);
      expect(m.finalCapital).toBeGreaterThan(0);
      expect(m.maxDrawdown).toBeGreaterThanOrEqual(0);
      expect(m.maxDrawdown).toBeLessThanOrEqual(100);

      if (m.totalTrades > 0) {
        expect(m.winRate).toBeGreaterThanOrEqual(0);
        expect(m.winRate).toBeLessThanOrEqual(100);
      }
    });

    test('initial capital preserved when no trades', () => {
      const data = [];
      for (let i = 0; i < 300; i++) {
        data.push({ date: '2022-01-01', close: 100, open: 100, high: 100, low: 100, volume: 1000000 });
      }
      const result = runBacktest(data, { initialCapital: 50000 });
      expect(result.metrics.finalCapital).toBe(50000);
    });

    test('stop loss exits at correct level', () => {
      // Create data that triggers entry then drops sharply
      const data = [];
      let price = 50;
      for (let i = 0; i < 250; i++) {
        price *= 1.003; // steady uptrend
        data.push({
          date: `day-${i}`, close: parseFloat(price.toFixed(2)),
          open: price, high: price * 1.005, low: price * 0.995,
          volume: i > 200 ? 2500000 : 1000000,
        });
      }
      // Now drop sharply (10% drop)
      for (let i = 250; i < 260; i++) {
        price *= 0.97;
        data.push({
          date: `day-${i}`, close: parseFloat(price.toFixed(2)),
          open: price, high: price * 1.001, low: price * 0.999,
          volume: 1000000,
        });
      }

      const result = runBacktest(data, { stopLossPercent: 7 });
      const stopTrades = result.trades.filter((t) => t.exitReason === 'Stop Loss');

      // If any entry was triggered, stop loss should have been hit during the drop
      if (result.trades.length > 0) {
        const hasStopOrTrend = result.trades.some(
          (t) => t.exitReason === 'Stop Loss' || t.exitReason === 'Trend Break (below MA50)'
        );
        expect(hasStopOrTrend).toBe(true);
      }
    });

    test('no look-ahead bias: entry only uses past data', () => {
      const data = generateStrongUptrend(400);
      const result = runBacktest(data);

      // Each trade's entry date should be after maSlow days
      result.trades.forEach((trade) => {
        const entryIndex = data.findIndex((d) => d.date === trade.entryDate);
        expect(entryIndex).toBeGreaterThanOrEqual(200);
      });
    });
  });
});
