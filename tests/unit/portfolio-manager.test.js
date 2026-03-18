/**
 * Portfolio Manager Tests
 * Tests for trade CRUD, P&L calculations, and performance metrics
 */

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();
global.localStorage = localStorageMock;

// Mock CONFIG
global.CONFIG = {
  STORAGE: {
    PORTFOLIO: 'sepa_portfolio',
    JOURNAL: 'sepa_journal',
  },
};

// Replicate StorageManager (subset needed for portfolio)
global.StorageManager = (() => {
  function getPortfolio() {
    try {
      return JSON.parse(localStorage.getItem(CONFIG.STORAGE.PORTFOLIO)) || [];
    } catch { return []; }
  }
  function savePortfolio(portfolio) {
    localStorage.setItem(CONFIG.STORAGE.PORTFOLIO, JSON.stringify(portfolio));
  }
  function getJournal() {
    try {
      return JSON.parse(localStorage.getItem(CONFIG.STORAGE.JOURNAL)) || [];
    } catch { return []; }
  }
  function saveJournal(journal) {
    localStorage.setItem(CONFIG.STORAGE.JOURNAL, JSON.stringify(journal));
  }
  return { getPortfolio, savePortfolio, getJournal, saveJournal };
})();

// Replicate PortfolioManager
const PortfolioManager = (() => {
  let idCounter = 0;
  function addTrade(trade) {
    const portfolio = StorageManager.getPortfolio();
    const newTrade = {
      id: 'trade_' + Date.now() + '_' + (idCounter++),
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
    };
    portfolio.push(newTrade);
    StorageManager.savePortfolio(portfolio);
    return newTrade;
  }

  function closeTrade(id, exitPrice, exitDate) {
    const portfolio = StorageManager.getPortfolio();
    const trade = portfolio.find((t) => t.id === id);
    if (!trade) return null;
    trade.exitPrice = parseFloat(exitPrice) || 0;
    trade.exitDate = exitDate || new Date().toISOString().split('T')[0];
    trade.status = 'closed';
    StorageManager.savePortfolio(portfolio);
    return trade;
  }

  function deleteTrade(id) {
    let portfolio = StorageManager.getPortfolio();
    portfolio = portfolio.filter((t) => t.id !== id);
    StorageManager.savePortfolio(portfolio);
  }

  function getOpenPositions() {
    return StorageManager.getPortfolio().filter((t) => t.status === 'open');
  }

  function getClosedTrades() {
    return StorageManager.getPortfolio().filter((t) => t.status === 'closed');
  }

  function calculatePL(trade) {
    if (!trade.exitPrice || !trade.entryPrice || !trade.shares) return 0;
    return (trade.exitPrice - trade.entryPrice) * trade.shares;
  }

  function calculatePLPercent(trade) {
    if (!trade.exitPrice || !trade.entryPrice) return 0;
    return ((trade.exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
  }

  function calculateRMultiple(trade) {
    if (!trade.exitPrice || !trade.entryPrice || !trade.stopLoss) return null;
    const risk = Math.abs(trade.entryPrice - trade.stopLoss);
    if (risk === 0) return null;
    return (trade.exitPrice - trade.entryPrice) / risk;
  }

  function calculateMetrics() {
    const closed = getClosedTrades();
    if (closed.length === 0) {
      return {
        totalPL: 0, winRate: 0, avgRMultiple: 0, totalTrades: 0,
        winners: 0, losers: 0, avgWin: 0, avgLoss: 0,
        largestWin: 0, largestLoss: 0, profitFactor: 0,
      };
    }

    let totalPL = 0, winners = 0, losers = 0;
    let totalWin = 0, totalLoss = 0, largestWin = 0, largestLoss = 0;
    let totalR = 0, rCount = 0;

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
      if (r !== null) { totalR += r; rCount++; }
    });

    return {
      totalPL: parseFloat(totalPL.toFixed(2)),
      winRate: closed.length > 0 ? parseFloat(((winners / closed.length) * 100).toFixed(1)) : 0,
      avgRMultiple: rCount > 0 ? parseFloat((totalR / rCount).toFixed(2)) : 0,
      totalTrades: closed.length,
      winners, losers,
      avgWin: winners > 0 ? parseFloat((totalWin / winners).toFixed(2)) : 0,
      avgLoss: losers > 0 ? parseFloat((totalLoss / losers).toFixed(2)) : 0,
      largestWin: parseFloat(largestWin.toFixed(2)),
      largestLoss: parseFloat(largestLoss.toFixed(2)),
      profitFactor: totalLoss > 0 ? parseFloat((totalWin / totalLoss).toFixed(2)) : totalWin > 0 ? Infinity : 0,
    };
  }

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

  return {
    addTrade, closeTrade, deleteTrade, getOpenPositions, getClosedTrades,
    calculatePL, calculatePLPercent, calculateRMultiple, calculateMetrics, getEquityCurve,
  };
})();

// ===== Tests =====

describe('PortfolioManager', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // --- Trade CRUD ---
  describe('Trade CRUD', () => {
    test('addTrade creates a trade with correct fields', () => {
      const trade = PortfolioManager.addTrade({
        ticker: 'aapl', entryPrice: '150.50', shares: '100',
        stopLoss: '145', targetPrice: '170', notes: 'Test trade',
      });

      expect(trade.ticker).toBe('AAPL');
      expect(trade.entryPrice).toBe(150.50);
      expect(trade.shares).toBe(100);
      expect(trade.stopLoss).toBe(145);
      expect(trade.targetPrice).toBe(170);
      expect(trade.status).toBe('open');
      expect(trade.exitPrice).toBeNull();
      expect(trade.id).toMatch(/^trade_/);
    });

    test('addTrade persists to storage', () => {
      PortfolioManager.addTrade({ ticker: 'MSFT', entryPrice: '300', shares: '50' });
      const stored = StorageManager.getPortfolio();
      expect(stored.length).toBe(1);
      expect(stored[0].ticker).toBe('MSFT');
    });

    test('closeTrade sets exit price and status', () => {
      const trade = PortfolioManager.addTrade({ ticker: 'GOOG', entryPrice: '100', shares: '10' });
      const closed = PortfolioManager.closeTrade(trade.id, '120', '2024-06-01');

      expect(closed.exitPrice).toBe(120);
      expect(closed.exitDate).toBe('2024-06-01');
      expect(closed.status).toBe('closed');
    });

    test('closeTrade returns null for invalid id', () => {
      expect(PortfolioManager.closeTrade('nonexistent', '100')).toBeNull();
    });

    test('deleteTrade removes from storage', () => {
      const t1 = PortfolioManager.addTrade({ ticker: 'A', entryPrice: '10', shares: '1' });
      PortfolioManager.addTrade({ ticker: 'B', entryPrice: '20', shares: '2' });
      PortfolioManager.deleteTrade(t1.id);

      const remaining = StorageManager.getPortfolio();
      expect(remaining.length).toBe(1);
      expect(remaining[0].ticker).toBe('B');
    });

    test('getOpenPositions returns only open trades', () => {
      const t1 = PortfolioManager.addTrade({ ticker: 'X', entryPrice: '10', shares: '1' });
      PortfolioManager.addTrade({ ticker: 'Y', entryPrice: '20', shares: '2' });
      PortfolioManager.closeTrade(t1.id, '15');

      expect(PortfolioManager.getOpenPositions().length).toBe(1);
      expect(PortfolioManager.getOpenPositions()[0].ticker).toBe('Y');
    });

    test('getClosedTrades returns only closed trades', () => {
      const t1 = PortfolioManager.addTrade({ ticker: 'X', entryPrice: '10', shares: '1' });
      PortfolioManager.addTrade({ ticker: 'Y', entryPrice: '20', shares: '2' });
      PortfolioManager.closeTrade(t1.id, '15');

      expect(PortfolioManager.getClosedTrades().length).toBe(1);
      expect(PortfolioManager.getClosedTrades()[0].ticker).toBe('X');
    });
  });

  // --- P&L Calculations ---
  describe('P&L Calculations', () => {
    test('calculatePL returns correct profit', () => {
      const trade = { entryPrice: 100, exitPrice: 120, shares: 50 };
      expect(PortfolioManager.calculatePL(trade)).toBe(1000);
    });

    test('calculatePL returns correct loss', () => {
      const trade = { entryPrice: 100, exitPrice: 90, shares: 50 };
      expect(PortfolioManager.calculatePL(trade)).toBe(-500);
    });

    test('calculatePL returns 0 for missing data', () => {
      expect(PortfolioManager.calculatePL({ entryPrice: 100, shares: 50 })).toBe(0);
      expect(PortfolioManager.calculatePL({ exitPrice: 120, shares: 50 })).toBe(0);
    });

    test('calculatePLPercent returns correct percentage', () => {
      const trade = { entryPrice: 100, exitPrice: 125 };
      expect(PortfolioManager.calculatePLPercent(trade)).toBe(25);
    });

    test('calculatePLPercent handles negative', () => {
      const trade = { entryPrice: 200, exitPrice: 180 };
      expect(PortfolioManager.calculatePLPercent(trade)).toBe(-10);
    });

    test('calculateRMultiple returns correct R value', () => {
      // Entry 100, stop 95 => risk = 5
      // Exit 115 => reward = 15
      // R = 15/5 = 3
      const trade = { entryPrice: 100, exitPrice: 115, stopLoss: 95 };
      expect(PortfolioManager.calculateRMultiple(trade)).toBe(3);
    });

    test('calculateRMultiple returns negative R for loss', () => {
      // Entry 100, stop 95 => risk = 5
      // Exit 92 => reward = -8
      // R = -8/5 = -1.6
      const trade = { entryPrice: 100, exitPrice: 92, stopLoss: 95 };
      expect(PortfolioManager.calculateRMultiple(trade)).toBe(-1.6);
    });

    test('calculateRMultiple returns null when no stop loss', () => {
      expect(PortfolioManager.calculateRMultiple({ entryPrice: 100, exitPrice: 110, stopLoss: 0 })).toBeNull();
    });

    test('calculateRMultiple returns null when stop equals entry', () => {
      expect(PortfolioManager.calculateRMultiple({ entryPrice: 100, exitPrice: 110, stopLoss: 100 })).toBeNull();
    });
  });

  // --- Performance Metrics ---
  describe('Performance Metrics', () => {
    test('calculateMetrics returns zeros for empty portfolio', () => {
      const m = PortfolioManager.calculateMetrics();
      expect(m.totalPL).toBe(0);
      expect(m.winRate).toBe(0);
      expect(m.totalTrades).toBe(0);
      expect(m.profitFactor).toBe(0);
    });

    test('calculateMetrics computes correct values', () => {
      // Trade 1: Win +500 (entry 100, exit 110, 50 shares, stop 95)
      const t1 = PortfolioManager.addTrade({ ticker: 'W1', entryPrice: '100', shares: '50', stopLoss: '95' });
      PortfolioManager.closeTrade(t1.id, '110');

      // Trade 2: Loss -300 (entry 100, exit 94, 50 shares, stop 95)
      const t2 = PortfolioManager.addTrade({ ticker: 'L1', entryPrice: '100', shares: '50', stopLoss: '95' });
      PortfolioManager.closeTrade(t2.id, '94');

      // Trade 3: Win +750 (entry 50, exit 65, 50 shares, stop 45)
      const t3 = PortfolioManager.addTrade({ ticker: 'W2', entryPrice: '50', shares: '50', stopLoss: '45' });
      PortfolioManager.closeTrade(t3.id, '65');

      const m = PortfolioManager.calculateMetrics();

      expect(m.totalTrades).toBe(3);
      expect(m.winners).toBe(2);
      expect(m.losers).toBe(1);
      expect(m.totalPL).toBe(950); // 500 + (-300) + 750
      expect(m.winRate).toBe(66.7); // 2/3 * 100
      expect(m.largestWin).toBe(750);
      expect(m.largestLoss).toBe(300);
      expect(m.profitFactor).toBe(4.17); // 1250/300
    });

    test('calculateMetrics handles all winners (profit factor Infinity)', () => {
      const t1 = PortfolioManager.addTrade({ ticker: 'W', entryPrice: '100', shares: '10' });
      PortfolioManager.closeTrade(t1.id, '120');

      const m = PortfolioManager.calculateMetrics();
      expect(m.profitFactor).toBe(Infinity);
      expect(m.winRate).toBe(100);
    });

    test('avgRMultiple is correct', () => {
      // Trade 1: R = (110-100)/(100-95) = 2
      const t1 = PortfolioManager.addTrade({ ticker: 'A', entryPrice: '100', shares: '10', stopLoss: '95' });
      PortfolioManager.closeTrade(t1.id, '110');

      // Trade 2: R = (90-100)/(100-95) = -2
      const t2 = PortfolioManager.addTrade({ ticker: 'B', entryPrice: '100', shares: '10', stopLoss: '95' });
      PortfolioManager.closeTrade(t2.id, '90');

      const m = PortfolioManager.calculateMetrics();
      expect(m.avgRMultiple).toBe(0); // (2 + -2) / 2 = 0
    });
  });

  // --- Equity Curve ---
  describe('Equity Curve', () => {
    test('getEquityCurve returns cumulative P&L', () => {
      const t1 = PortfolioManager.addTrade({ ticker: 'A', entryPrice: '100', shares: '10' });
      PortfolioManager.closeTrade(t1.id, '110', '2024-01-01');

      const t2 = PortfolioManager.addTrade({ ticker: 'B', entryPrice: '50', shares: '20' });
      PortfolioManager.closeTrade(t2.id, '45', '2024-02-01');

      const curve = PortfolioManager.getEquityCurve();

      expect(curve.length).toBe(2);
      expect(curve[0].value).toBe(100);  // +100
      expect(curve[0].date).toBe('2024-01-01');
      expect(curve[1].value).toBe(0);    // +100 + (-100) = 0
      expect(curve[1].date).toBe('2024-02-01');
    });

    test('getEquityCurve returns empty for no closed trades', () => {
      expect(PortfolioManager.getEquityCurve().length).toBe(0);
    });

    test('getEquityCurve sorts by exit date', () => {
      const t1 = PortfolioManager.addTrade({ ticker: 'LATE', entryPrice: '100', shares: '10' });
      PortfolioManager.closeTrade(t1.id, '110', '2024-06-01');

      const t2 = PortfolioManager.addTrade({ ticker: 'EARLY', entryPrice: '50', shares: '10' });
      PortfolioManager.closeTrade(t2.id, '60', '2024-01-01');

      const curve = PortfolioManager.getEquityCurve();
      expect(curve[0].ticker).toBe('EARLY');
      expect(curve[1].ticker).toBe('LATE');
    });
  });
});
