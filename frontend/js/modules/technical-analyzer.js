/**
 * Technical Analyzer Module
 * Calculates technical indicators and levels
 * - Pivot Points (R2, R1, P, S1, S2)
 * - Moving Averages (50-day, 200-day)
 * - Support and Resistance levels
 * - Volume analysis
 * - Relative Strength (RS)
 */

const TechnicalAnalyzer = (() => {
  /**
   * Calculate pivot points using standard formula
   * P = (High + Low + Close) / 3
   */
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

  /**
   * Calculate Simple Moving Average
   */
  function calculateSMA(prices, period) {
    if (prices.length < period) {
      return null;
    }

    const sum = prices.slice(-period).reduce((a, b) => a + b, 0);
    return parseFloat((sum / period).toFixed(2));
  }

  /**
   * Calculate all moving averages for a dataset
   */
  function calculateMovingAverages(historicalData) {
    if (!historicalData || historicalData.length < CONFIG.TECHNICAL.MA_SLOW) {
      return { MA50: null, MA200: null };
    }

    const closes = historicalData.map((d) => d.close || d.Close || 0).filter((c) => c > 0);

    return {
      MA50: calculateSMA(closes, CONFIG.TECHNICAL.MA_FAST),
      MA200: calculateSMA(closes, CONFIG.TECHNICAL.MA_SLOW),
    };
  }

  /**
   * Identify support and resistance levels
   * Uses pivot points and recent extremes
   */
  function identifyLevels(historicalData, currentPrice) {
    if (!historicalData || historicalData.length === 0) {
      return { support: [], resistance: [] };
    }

    // Get recent data (last 100 days)
    const recentData = historicalData.slice(-100);
    const highs = recentData.map((d) => d.high || d.High || 0);
    const lows = recentData.map((d) => d.low || d.Low || 0);

    // Find local extremes
    const maxHigh = Math.max(...highs);
    const minLow = Math.min(...lows);

    // Calculate pivots for current candle (using daily high/low/close)
    const latestCandle = historicalData[historicalData.length - 1];
    const pivots = calculatePivots(
      latestCandle.high || latestCandle.High || maxHigh,
      latestCandle.low || latestCandle.Low || minLow,
      latestCandle.close || latestCandle.Close || currentPrice
    );

    // Resistance levels: above current price
    const resistance = [pivots.R1, pivots.R2, maxHigh].filter((r) => r > currentPrice);

    // Support levels: below current price
    const support = [pivots.S1, pivots.S2, minLow].filter((s) => s < currentPrice);

    return {
      support: support.sort((a, b) => b - a), // Highest first
      resistance: resistance.sort((a, b) => a - b), // Lowest first
      pivots,
    };
  }

  /**
   * Analyze volume - check if current volume confirms price movement
   */
  function analyzeVolume(historicalData) {
    if (!historicalData || historicalData.length < CONFIG.TECHNICAL.VOLUME_WINDOW) {
      return {
        avgVolume: 0,
        currentVolume: 0,
        volumeRatio: 0,
        confirmation: false,
      };
    }

    const recent = historicalData.slice(-CONFIG.TECHNICAL.VOLUME_WINDOW);
    const volumes = recent.map((d) => d.volume || d.Volume || 0);
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const currentVolume = volumes[volumes.length - 1];
    const volumeRatio = currentVolume / avgVolume;

    return {
      avgVolume: parseFloat(avgVolume.toFixed(0)),
      currentVolume: parseFloat(currentVolume.toFixed(0)),
      volumeRatio: parseFloat(volumeRatio.toFixed(2)),
      confirmation: volumeRatio > CONFIG.SEPA.TECHNICAL.MIN_VOLUME_MULTIPLE,
    };
  }

  /**
   * Calculate Relative Strength (RS) vs benchmark (SPY)
   * RS = (Stock 1Y Return / Benchmark 1Y Return) * 100
   * @param {Array} historicalData - Stock OHLCV data
   * @param {Array|null} benchmarkData - SPY/benchmark OHLCV data
   */
  function calculateRelativeStrength(historicalData, benchmarkData = null) {
    if (!historicalData || historicalData.length < 252) {
      return null;
    }

    const getReturn = (data) => {
      const first = data[0].close || data[0].Close || 0;
      const last = data[data.length - 1].close || data[data.length - 1].Close || 0;
      if (first === 0) return null;
      return ((last - first) / first) * 100;
    };

    const stockReturn = getReturn(historicalData);
    if (stockReturn === null) return null;

    let marketReturn;
    if (benchmarkData && benchmarkData.length >= 252) {
      marketReturn = getReturn(benchmarkData);
      if (marketReturn === null || marketReturn === 0) marketReturn = 10;
    } else {
      // Fallback: use historical average S&P 500 return
      marketReturn = 10;
    }

    // Avoid division by zero
    const rs = marketReturn !== 0 ? (stockReturn / marketReturn) * 100 : 0;

    return {
      stockReturn: parseFloat(stockReturn.toFixed(2)),
      marketReturn: parseFloat(marketReturn.toFixed(2)),
      rs: parseFloat(rs.toFixed(2)),
      usedBenchmark: !!(benchmarkData && benchmarkData.length >= 252),
    };
  }

  /**
   * Detect breakout signal
   * Price breaks above resistance with volume confirmation
   */
  function detectBreakout(historicalData, currentPrice, resistance) {
    if (!historicalData || historicalData.length < 5 || !resistance || resistance.length === 0) {
      return { isBreakout: false, reason: 'Insufficient data' };
    }

    const recent = historicalData.slice(-5);
    const prices = recent.map((d) => d.close || d.Close || 0);

    // Check if price just broke above resistance
    const previousPrice = prices[prices.length - 2];
    const firstResistance = resistance[0];

    const breakoutCandidate = previousPrice <= firstResistance && currentPrice > firstResistance;

    // Verify volume confirmation
    const volume = analyzeVolume(historicalData);
    const volumeConfirmed = volume.confirmation;

    return {
      isBreakout: breakoutCandidate && volumeConfirmed,
      reason: !breakoutCandidate ? 'Price not above resistance' : !volumeConfirmed ? 'Volume not confirmed' : 'Breakout detected',
      priceVsResistance: parseFloat(
        (((currentPrice - firstResistance) / firstResistance) * 100).toFixed(2)
      ),
    };
  }

  /**
   * Identify stock trend
   */
  function identifyTrend(ma50, ma200, currentPrice) {
    if (!ma50 || !ma200 || !currentPrice) {
      return 'UNKNOWN';
    }

    if (ma50 > ma200 && currentPrice > ma50) {
      return 'STRONG_UPTREND';
    }
    if (ma50 > ma200) {
      return 'UPTREND';
    }
    if (ma50 < ma200) {
      return 'DOWNTREND';
    }
    return 'SIDEWAYS';
  }

  /**
   * Calculate RSI (Relative Strength Index)
   * Momentum indicator measuring overbought/oversold conditions
   */
  function calculateRSI(prices, period = 14) {
    if (prices.length < period + 1) return null;

    let gains = 0;
    let losses = 0;

    // Calculate initial average gains and losses
    for (let i = 1; i <= period; i++) {
      const diff = prices[i] - prices[i - 1];
      if (diff > 0) {
        gains += diff;
      } else {
        losses -= diff;
      }
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    // Calculate initial RSI
    let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    let rsi = 100 - 100 / (1 + rs);

    // Smooth RSI for remaining prices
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

  /**
   * Calculate Exponential Moving Average (EMA) - returns final value
   */
  function calculateEMA(prices, period) {
    if (prices.length < period) return null;

    const multiplier = 2 / (period + 1);
    let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;

    for (let i = period; i < prices.length; i++) {
      ema = prices[i] * multiplier + ema * (1 - multiplier);
    }

    return ema;
  }

  /**
   * Calculate full EMA series - returns array of EMA values (O(n))
   */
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

  /**
   * Calculate MACD (Moving Average Convergence Divergence) - O(n) single pass
   */
  function calculateMACD(prices) {
    if (prices.length < 26) return null;

    // Calculate full EMA series in single pass each
    const ema12Series = calculateEMASeries(prices, 12);
    const ema26Series = calculateEMASeries(prices, 26);

    if (ema12Series.length === 0 || ema26Series.length === 0) return null;

    // EMA12 starts at index 12, EMA26 starts at index 26
    // Align them: MACD values start when both are available (from index 26)
    const offset = 26 - 12; // = 14, skip first 14 ema12 values to align
    const macdValues = [];
    for (let i = 0; i < ema26Series.length; i++) {
      macdValues.push(ema12Series[i + offset] - ema26Series[i]);
    }

    const macdLine = macdValues[macdValues.length - 1];

    // Signal line: 9-period EMA of MACD values
    const signalLine = macdValues.length >= 9 ? calculateEMA(macdValues, 9) : null;
    const histogram = macdLine - (signalLine || 0);

    return {
      macd: parseFloat(macdLine.toFixed(4)),
      signal: signalLine ? parseFloat(signalLine.toFixed(4)) : null,
      histogram: parseFloat(histogram.toFixed(4)),
    };
  }

  /**
   * Calculate Bollinger Bands
   * Uses 20-period SMA and 2 standard deviations
   */
  function calculateBollingerBands(prices, period = 20, stdDevMultiplier = 2) {
    if (prices.length < period) return null;

    const recentPrices = prices.slice(-period);

    // Calculate SMA (middle band)
    const sma = recentPrices.reduce((a, b) => a + b, 0) / period;

    // Calculate standard deviation
    const squaredDiffs = recentPrices.map((price) => Math.pow(price - sma, 2));
    const avgSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / period;
    const stdDev = Math.sqrt(avgSquaredDiff);

    // Calculate bands
    const upperBand = sma + stdDev * stdDevMultiplier;
    const lowerBand = sma - stdDev * stdDevMultiplier;

    return {
      upper: parseFloat(upperBand.toFixed(2)),
      middle: parseFloat(sma.toFixed(2)),
      lower: parseFloat(lowerBand.toFixed(2)),
      width: parseFloat((upperBand - lowerBand).toFixed(2)),
    };
  }

  /**
   * Calculate full RSI series - returns array aligned with price data
   * First (period) values are null, then RSI values follow
   */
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

  /**
   * Calculate full MACD series - returns arrays aligned with price data
   */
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

    // Signal line as series (9-period EMA of MACD)
    const signalSeries = calculateEMASeries(macdValues, 9);
    const signalOffset = 9 - 1;

    // Build aligned arrays (null-padded to match price length)
    const n = prices.length;
    const macdStart = 25; // MACD starts at index 25
    const signalStart = macdStart + signalOffset; // Signal starts at index 33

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

  /**
   * Calculate full Bollinger Bands series - returns arrays aligned with price data
   */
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

  /**
   * Get Bollinger Bands signal
   */
  function getBollingerBandsSignal(bollingerBands, currentPrice) {
    if (!bollingerBands) return { signal: 'N/A', position: 'unknown' };

    const { upper, middle, lower } = bollingerBands;

    if (currentPrice > upper) {
      return { signal: 'Overbought', position: 'above' };
    } else if (currentPrice < lower) {
      return { signal: 'Oversold', position: 'below' };
    } else if (currentPrice > middle) {
      return { signal: 'Bullish', position: 'above_middle' };
    } else if (currentPrice < middle) {
      return { signal: 'Bearish', position: 'below_middle' };
    }
    return { signal: 'Neutral', position: 'middle' };
  }

  /**
   * Complete technical analysis
   */
  function analyze(historicalData, currentPrice, benchmarkData) {
    if (!historicalData || historicalData.length === 0) {
      return {
        pivots: {},
        support: [],
        resistance: [],
        movingAverages: { MA50: null, MA200: null },
        volume: { avgVolume: 0, currentVolume: 0, volumeRatio: 0, confirmation: false },
        relativeStrength: null,
        breakout: { isBreakout: false, reason: 'Insufficient data' },
        trend: 'UNKNOWN',
        rsi: null,
        macd: null,
        bollingerBands: null,
        bollingerSignal: { signal: 'N/A', position: 'unknown' },
        currentPrice: currentPrice || 0,
        timestamp: new Date().toISOString(),
      };
    }

    const closes = historicalData.map((d) => d.close || d.Close || 0);
    const movingAverages = calculateMovingAverages(historicalData);
    const levels = identifyLevels(historicalData, currentPrice);
    const volume = analyzeVolume(historicalData);
    const relativeStrength = calculateRelativeStrength(historicalData, benchmarkData);
    const breakout = detectBreakout(historicalData, currentPrice, levels.resistance);
    const trend = identifyTrend(movingAverages.MA50, movingAverages.MA200, currentPrice);
    const rsi = calculateRSI(closes);
    const macd = calculateMACD(closes);
    const bollingerBands = calculateBollingerBands(closes);
    const bollingerSignal = getBollingerBandsSignal(bollingerBands, currentPrice);

    return {
      pivots: levels.pivots,
      support: levels.support,
      resistance: levels.resistance,
      movingAverages,
      volume,
      relativeStrength,
      breakout,
      trend,
      rsi,
      macd,
      bollingerBands,
      bollingerSignal,
      currentPrice: currentPrice || 0,
      timestamp: new Date().toISOString(),
    };
  }

  // Public API
  return {
    calculatePivots,
    calculateSMA,
    calculateMovingAverages,
    identifyLevels,
    analyzeVolume,
    calculateRelativeStrength,
    detectBreakout,
    identifyTrend,
    calculateRSISeries,
    calculateMACDSeries,
    calculateBollingerBandsSeries,
    analyze,
  };
})();
