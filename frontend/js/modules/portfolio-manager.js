/**
 * Portfolio Manager Module
 * Trade CRUD, P&L calculations, performance metrics
 */

const PortfolioManager = (() => {
  /**
   * Add a new trade
   */
  function addTrade(trade) {
    const portfolio = StorageManager.getPortfolio();
    const newTrade = {
      id: 'trade_' + Date.now(),
      ticker: (trade.ticker || '').toUpperCase(),
      entryDate: trade.entryDate || new Date().toISOString().split('T')[0],
      entryPrice: parseFloat(trade.entryPrice) || 0,
      shares: parseInt(trade.shares) || 0,
      exitDate: null,
      exitPrice: null,
      stopLoss: parseFloat(trade.stopLoss) || 0,
      targetPrice: parseFloat(trade.targetPrice) || 0,
      status: 'open',
      notes: trade.notes || '',
      sepaCategory: trade.sepaCategory || '',
      signal: trade.signal || '',
    };
    portfolio.push(newTrade);
    StorageManager.savePortfolio(portfolio);
    return newTrade;
  }

  /**
   * Close a trade
   */
  function closeTrade(id, exitPrice, exitDate, notes) {
    const portfolio = StorageManager.getPortfolio();
    const trade = portfolio.find((t) => t.id === id);
    if (!trade) return null;

    trade.exitPrice = parseFloat(exitPrice) || 0;
    trade.exitDate = exitDate || new Date().toISOString().split('T')[0];
    trade.status = 'closed';
    if (notes) trade.notes = (trade.notes ? trade.notes + '\n' : '') + notes;

    StorageManager.savePortfolio(portfolio);
    return trade;
  }

  /**
   * Delete a trade
   */
  function deleteTrade(id) {
    let portfolio = StorageManager.getPortfolio();
    portfolio = portfolio.filter((t) => t.id !== id);
    StorageManager.savePortfolio(portfolio);
  }

  /**
   * Get open positions
   */
  function getOpenPositions() {
    return StorageManager.getPortfolio().filter((t) => t.status === 'open');
  }

  /**
   * Get closed trades
   */
  function getClosedTrades() {
    return StorageManager.getPortfolio().filter((t) => t.status === 'closed');
  }

  /**
   * Calculate P&L for a closed trade
   */
  function calculatePL(trade) {
    if (!trade.exitPrice || !trade.entryPrice || !trade.shares) return 0;
    return (trade.exitPrice - trade.entryPrice) * trade.shares;
  }

  /**
   * Calculate P&L percentage
   */
  function calculatePLPercent(trade) {
    if (!trade.exitPrice || !trade.entryPrice) return 0;
    return ((trade.exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
  }

  /**
   * Calculate R multiple for a trade
   */
  function calculateRMultiple(trade) {
    if (!trade.exitPrice || !trade.entryPrice || !trade.stopLoss) return null;
    const risk = Math.abs(trade.entryPrice - trade.stopLoss);
    if (risk === 0) return null;
    return (trade.exitPrice - trade.entryPrice) / risk;
  }

  /**
   * Calculate portfolio performance metrics
   */
  function calculateMetrics() {
    const closed = getClosedTrades();
    if (closed.length === 0) {
      return {
        totalPL: 0, winRate: 0, avgRMultiple: 0, totalTrades: 0,
        winners: 0, losers: 0, avgWin: 0, avgLoss: 0,
        largestWin: 0, largestLoss: 0, profitFactor: 0,
      };
    }

    let totalPL = 0;
    let winners = 0;
    let losers = 0;
    let totalWin = 0;
    let totalLoss = 0;
    let largestWin = 0;
    let largestLoss = 0;
    let totalR = 0;
    let rCount = 0;

    closed.forEach((trade) => {
      const pl = calculatePL(trade);
      totalPL += pl;

      if (pl > 0) {
        winners++;
        totalWin += pl;
        if (pl > largestWin) largestWin = pl;
      } else if (pl < 0) {
        losers++;
        totalLoss += Math.abs(pl);
        if (Math.abs(pl) > largestLoss) largestLoss = Math.abs(pl);
      }

      const r = calculateRMultiple(trade);
      if (r !== null) {
        totalR += r;
        rCount++;
      }
    });

    return {
      totalPL: parseFloat(totalPL.toFixed(2)),
      winRate: closed.length > 0 ? parseFloat(((winners / closed.length) * 100).toFixed(1)) : 0,
      avgRMultiple: rCount > 0 ? parseFloat((totalR / rCount).toFixed(2)) : 0,
      totalTrades: closed.length,
      winners,
      losers,
      avgWin: winners > 0 ? parseFloat((totalWin / winners).toFixed(2)) : 0,
      avgLoss: losers > 0 ? parseFloat((totalLoss / losers).toFixed(2)) : 0,
      largestWin: parseFloat(largestWin.toFixed(2)),
      largestLoss: parseFloat(largestLoss.toFixed(2)),
      profitFactor: totalLoss > 0 ? parseFloat((totalWin / totalLoss).toFixed(2)) : totalWin > 0 ? Infinity : 0,
    };
  }

  /**
   * Get equity curve from closed trades
   */
  function getEquityCurve() {
    const closed = getClosedTrades()
      .filter((t) => t.exitDate)
      .sort((a, b) => new Date(a.exitDate) - new Date(b.exitDate));

    let cumPL = 0;
    return closed.map((trade) => {
      cumPL += calculatePL(trade);
      return { date: trade.exitDate, value: parseFloat(cumPL.toFixed(2)), ticker: trade.ticker };
    });
  }

  // Public API
  return {
    addTrade,
    closeTrade,
    deleteTrade,
    getOpenPositions,
    getClosedTrades,
    calculatePL,
    calculatePLPercent,
    calculateRMultiple,
    calculateMetrics,
    getEquityCurve,
  };
})();
