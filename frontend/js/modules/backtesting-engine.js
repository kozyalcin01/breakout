/**
 * Backtesting Engine Module
 * Walk-forward simulation using SEPA entry/exit rules
 * No look-ahead bias: only uses data available up to each day
 */

const BacktestingEngine = (() => {
  /**
   * Calculate SMA from a slice of closing prices
   */
  function sma(prices, period) {
    if (prices.length < period) return null;
    const slice = prices.slice(-period);
    return slice.reduce((a, b) => a + b, 0) / period;
  }

  /**
   * Calculate RSI from closing prices
   */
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

  /**
   * Run backtest on historical OHLCV data
   * @param {Array} data - Array of { date, open, high, low, close, volume }
   * @param {Object} params - Backtest parameters
   * @returns {Object} Backtest results
   */
  function run(data, params = {}) {
    const {
      maFast = 50,
      maSlow = 200,
      rsiPeriod = 14,
      volumeWindow = 20,
      volumeSurgeMultiple = 1.5,
      stopLossPercent = 7,
      trailingStopPercent = 15,
      initialCapital = 100000,
      riskPerTrade = 2,
    } = params;

    // Need at least maSlow + some buffer days
    const minDays = maSlow + 10;
    if (!data || data.length < minDays) {
      return { error: 'Insufficient data', trades: [], metrics: {} };
    }

    const closes = data.map((d) => d.close || d.Close || 0);
    const volumes = data.map((d) => d.volume || d.Volume || 0);

    const trades = [];
    let position = null;
    let capital = initialCapital;
    let peakEquity = initialCapital;
    let maxDrawdown = 0;
    const equityCurve = [];

    // Walk forward from day maSlow onward (so we have enough history)
    for (let i = maSlow; i < data.length; i++) {
      const currentClose = closes[i];
      const currentDate = data[i].date || data[i].Date;
      const pricesUpToNow = closes.slice(0, i + 1);
      const volumesUpToNow = volumes.slice(0, i + 1);

      // Calculate indicators with only data available up to day i
      const ma50 = sma(pricesUpToNow, maFast);
      const ma200 = sma(pricesUpToNow, maSlow);
      const currentRSI = rsi(pricesUpToNow, rsiPeriod);
      const avgVolume = sma(volumesUpToNow.slice(-volumeWindow), volumeWindow);
      const currentVolume = volumes[i];
      const volumeRatio = avgVolume ? currentVolume / avgVolume : 1;

      // Track equity
      let currentEquity = capital;
      if (position) {
        const unrealizedPL = (currentClose - position.entryPrice) * position.shares;
        currentEquity = capital + unrealizedPL;

        // Update trailing stop (highest close since entry)
        if (currentClose > position.highestClose) {
          position.highestClose = currentClose;
        }
      }

      equityCurve.push({ date: currentDate, value: parseFloat(currentEquity.toFixed(2)) });

      if (currentEquity > peakEquity) peakEquity = currentEquity;
      const drawdown = peakEquity > 0 ? ((peakEquity - currentEquity) / peakEquity) * 100 : 0;
      if (drawdown > maxDrawdown) maxDrawdown = drawdown;

      // --- EXIT LOGIC (check before entry to avoid same-day entry+exit) ---
      if (position) {
        let exitReason = null;

        // Stop loss hit
        const stopPrice = position.entryPrice * (1 - stopLossPercent / 100);
        if (currentClose <= stopPrice) {
          exitReason = 'Stop Loss';
        }

        // Trailing stop: if price drops trailingStopPercent from highest close
        const trailingStop = position.highestClose * (1 - trailingStopPercent / 100);
        if (currentClose <= trailingStop && !exitReason) {
          exitReason = 'Trailing Stop';
        }

        // Trend break: price closes below MA50
        if (ma50 && currentClose < ma50 && !exitReason) {
          exitReason = 'Trend Break (below MA50)';
        }

        // Death cross: MA50 crosses below MA200
        if (ma50 && ma200 && ma50 < ma200 && !exitReason) {
          exitReason = 'Death Cross';
        }

        if (exitReason) {
          const pl = (currentClose - position.entryPrice) * position.shares;
          const plPercent = ((currentClose - position.entryPrice) / position.entryPrice) * 100;
          const risk = Math.abs(position.entryPrice - position.stopPrice);
          const rMultiple = risk > 0 ? (currentClose - position.entryPrice) / risk : 0;

          trades.push({
            ticker: position.ticker,
            entryDate: position.entryDate,
            entryPrice: position.entryPrice,
            exitDate: currentDate,
            exitPrice: currentClose,
            shares: position.shares,
            pl: parseFloat(pl.toFixed(2)),
            plPercent: parseFloat(plPercent.toFixed(2)),
            rMultiple: parseFloat(rMultiple.toFixed(2)),
            exitReason,
            holdingDays: position.holdingDays,
          });

          capital += pl;
          position = null;
        } else {
          position.holdingDays++;
        }

        continue; // Skip entry check when in position
      }

      // --- ENTRY LOGIC (SEPA rules, no position) ---
      if (!ma50 || !ma200 || !currentRSI) continue;

      // SEPA Entry Conditions:
      // 1. MA50 > MA200 (uptrend structure)
      const uptrendStructure = ma50 > ma200;

      // 2. Price > MA50 (above key MA)
      const aboveMA50 = currentClose > ma50;

      // 3. Price > MA200 (above long-term trend)
      const aboveMA200 = currentClose > ma200;

      // 4. Volume surge (above average)
      const volumeSurge = volumeRatio >= volumeSurgeMultiple;

      // 5. RSI in favorable range (40-70, not overbought)
      const rsiFavorable = currentRSI >= 40 && currentRSI <= 70;

      // 6. Price making new high (higher than previous 20 bars)
      const recentHighs = closes.slice(Math.max(0, i - 20), i);
      const newHigh = recentHighs.length > 0 && currentClose > Math.max(...recentHighs);

      // Entry: all conditions must be true
      if (uptrendStructure && aboveMA50 && aboveMA200 && volumeSurge && rsiFavorable && newHigh) {
        const riskAmount = capital * (riskPerTrade / 100);
        const stopPrice = currentClose * (1 - stopLossPercent / 100);
        const riskPerShare = currentClose - stopPrice;
        const shares = riskPerShare > 0 ? Math.floor(riskAmount / riskPerShare) : 0;

        if (shares > 0) {
          position = {
            ticker: data[0].symbol || 'BACKTEST',
            entryDate: currentDate,
            entryPrice: currentClose,
            shares,
            stopPrice,
            highestClose: currentClose,
            holdingDays: 0,
          };
        }
      }
    }

    // Close any remaining open position at last price
    if (position) {
      const lastClose = closes[closes.length - 1];
      const lastDate = data[data.length - 1].date || data[data.length - 1].Date;
      const pl = (lastClose - position.entryPrice) * position.shares;
      trades.push({
        ticker: position.ticker,
        entryDate: position.entryDate,
        entryPrice: position.entryPrice,
        exitDate: lastDate,
        exitPrice: lastClose,
        shares: position.shares,
        pl: parseFloat(pl.toFixed(2)),
        plPercent: parseFloat((((lastClose - position.entryPrice) / position.entryPrice) * 100).toFixed(2)),
        rMultiple: 0,
        exitReason: 'End of Data',
        holdingDays: position.holdingDays,
      });
      capital += pl;
    }

    // Calculate metrics
    const metrics = calculateBacktestMetrics(trades, initialCapital, capital, maxDrawdown, equityCurve);

    return { trades, metrics, equityCurve };
  }

  /**
   * Calculate backtest performance metrics
   */
  function calculateBacktestMetrics(trades, initialCapital, finalCapital, maxDrawdown, equityCurve) {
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
      largestWin: winners.length > 0 ? parseFloat(Math.max(...winners.map((t) => t.pl)).toFixed(2)) : 0,
      largestLoss: losers.length > 0 ? parseFloat(Math.max(...losers.map((t) => Math.abs(t.pl))).toFixed(2)) : 0,
      avgHoldingDays: parseFloat((totalHoldingDays / trades.length).toFixed(1)),
      finalCapital: parseFloat(finalCapital.toFixed(2)),
    };
  }

  return { run, sma, rsi };
})();
