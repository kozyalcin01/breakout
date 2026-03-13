# SEPA Trading Analysis Tool

A professional-grade stock trading analysis tool implementing Mark Minervini's SEPA® (Specific Entry Point Analysis) strategy.

## 📊 Features

### Core Analysis
- **SEPA Strategy Implementation** - Stock categorization (Market Leader, Top Competitor, Institutional Favorite, Turnaround, Cyclical, Laggard)
- **Technical Analysis** - Pivot points, moving averages, support/resistance identification, relative strength calculation
- **Signal Generation** - Buy/sell signals with confidence scoring
- **Risk Management** - Position sizing, stop loss, profit targets, risk/reward ratios
- **Fundamental Analysis** - EPS growth, revenue trends, margin analysis

### Stock Lifecycle
- Identifies 4 lifecycle stages: Accumulation, Markup, Distribution, Markdown
- Entry point validation based on 8 SEPA rules
- Exit signal detection

### Real-Time Data
- Yahoo Finance integration for historical and fundamental data
- Alpha Vantage integration for technical indicators and volume analysis
- Intelligent caching for optimal performance
- Free API sources with upgrade path to paid APIs

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- npm or yarn

### Installation

1. **Clone and setup**
```bash
cd sepa-trading-tool
npm install
```

2. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your API keys (optional for demo)
```

3. **Start backend server**
```bash
npm run dev
```
Backend will run on `http://localhost:3001`

4. **Open frontend**
Open `frontend/index.html` in your browser or serve with a local server:
```bash
cd frontend
python -m http.server 3000
```

5. **Analyze stocks**
- Enter a stock ticker (e.g., AAPL)
- Click "Analyze"
- Review technical levels, SEPA category, signals, and risk management recommendations

## 📁 Project Structure

```
sepa-trading-tool/
├── backend/
│   ├── config/           # Configuration and constants
│   ├── services/         # Data services (Yahoo Finance, Alpha Vantage, aggregator)
│   ├── routes/           # API endpoints
│   ├── middleware/       # Error handling, validation
│   ├── utils/            # Logging utilities
│   └── server.js         # Express server entry point
│
├── frontend/
│   ├── index.html        # Main HTML structure
│   ├── css/              # Stylesheets
│   └── js/
│       ├── config.js     # Client configuration
│       ├── app.js        # Main application controller
│       ├── services/     # API communication
│       ├── modules/      # Analysis engines (technical, SEPA, signal, risk)
│       ├── components/   # UI components
│       └── utils/        # Helper utilities
│
├── docs/                 # Documentation
├── tests/                # Test suites
└── package.json          # Dependencies and scripts
```

## 🔧 Technology Stack

### Backend
- **Framework**: Express.js
- **Data Sources**: Yahoo Finance, Alpha Vantage
- **Caching**: Node Cache
- **Rate Limiting**: Express Rate Limit
- **Environment**: Node.js

### Frontend
- **HTML5/CSS3** - Semantic markup and modern styling
- **Vanilla JavaScript (ES6+)** - No framework dependencies
- **Chart.js 3** - Interactive charting
- **Modular Architecture** - Separated concerns (technical, SEPA, signals, risk)

## 📈 SEPA Strategy Overview

### Stock Categories
1. **Market Leader** - High RS (>70), strong EPS growth, expanding margins
2. **Top Competitor** - Strong RS (>60), good EPS growth
3. **Institutional Favorite** - Medium RS, high institutional ownership
4. **Turnaround** - Improving fundamentals from weakness
5. **Cyclical** - Economically sensitive sectors
6. **Laggard** - Weak RS, poor growth

### Entry Rules (All must be true)
1. ✓ Price breaks above pivot/resistance with volume
2. ✓ 50-day MA above 200-day MA (uptrend confirmed)
3. ✓ Volume confirmation on breakout
4. ✓ Risk/reward ratio ≥ 1:2
5. ✓ Entry below first resistance
6. ✓ Favorable stock category
7. ✓ Not in distribution phase
8. ✓ Fundamental strength indicators

### Exit Rules
- "Turn" pattern detection (price reversal)
- First profit target reached
- Stop loss hit
- Trend reversal (close below 50-day MA)
- Earnings miss or deteriorating fundamentals

## 🔌 API Endpoints

### Stock Data
- `GET /api/stock/:symbol/quote` - Current price and basic info
- `GET /api/stock/:symbol/fundamentals` - EPS, revenue, margins, ROE
- `GET /api/stock/:symbol/history?days=365&limit=100` - Historical OHLCV data
- `GET /api/stock/:symbol/data` - Complete aggregated analysis data
- `POST /api/stock/:symbol/refresh` - Force cache refresh

### Health Check
- `GET /health` - Server health status
- `GET /api` - API documentation

## 📊 Analysis Output

Each analysis returns:
```javascript
{
  symbol: "AAPL",
  technical: {
    pivots: { R2, R1, P, S1, S2 },
    support: [levels],
    resistance: [levels],
    movingAverages: { MA50, MA200 },
    volume: { avgVolume, currentVolume, volumeRatio, confirmation },
    relativeStrength: { stockReturn, marketReturn, rs },
    trend: "STRONG_UPTREND",
    breakout: { isBreakout, reason, priceVsResistance }
  },
  sepa: {
    category: "Market Leader",
    lifecycleStage: "Markup",
    entryValidation: { isValid, confidence, rules },
    sellSignals: [...]
  },
  signal: {
    type: "BUY",
    confidence: 82,
    reasoning: [...]
  },
  riskManagement: {
    entryPrice: 193.5,
    stopLoss: 190.0,
    profitTargets: [...],
    positionSize: 100,
    riskRewardRatio: 1.4
  }
}
```

## 🔐 Risk Management Best Practices

1. **Risk-First Approach**
   - Define maximum loss first (2% of account typical)
   - Calculate position size based on stop loss distance
   - Ensure risk/reward ratio ≥ 1:2

2. **Position Sizing**
   - Use the provided risk calculator
   - Account for volatility
   - Never risk more than 2-3% per trade

3. **Stop Loss Placement**
   - Below S1 (first support) from pivots
   - Alternatively, below previous swing low
   - Never above entry price

4. **Profit Taking**
   - Partial exits at R1 (first resistance)
   - Let winners run to R2 or beyond
   - Use trailing stops on extended moves

## 📚 Educational Resources

### Included Literature
- "Trade Like a Stock Market Wizard" - Mark Minervini (2013)
- "Think & Trade Like a Champion" - Mark Minervini (2017)
- "Master Trader Program Workbook" - Mark Minervini (2021)

### Key Concepts
- **Relative Strength (RS)** - Stock performance vs market
- **Pivot Points** - Mathematical support/resistance levels
- **Volume Confirmation** - Volume must confirm price moves
- **Moving Averages** - Trend identification (50-day, 200-day)
- **Lifecycle Stages** - Where stock is in its move

## 🔄 Data Source Strategy

### Phase 1: Free APIs (Current)
- **Yahoo Finance** - Historical data, fundamentals (primary)
- **Alpha Vantage** - Technical indicators, volume analysis (secondary)
- Combination provides complete free data

### Phase 2: Enhanced APIs (Planned)
- **Polygon.io** - Better intraday data ($1/month)
- **IEX Cloud** - Real-time quotes, earnings ($9/month)
- **Finnhub Pro** - Professional data ($99/month)

### Phase 3: Enterprise (Future)
- Bloomberg Terminal, FactSet, or Refinitiv for institutional-grade data

## ⚙️ Configuration

Edit `frontend/js/config.js` and `backend/config/constants.js` to customize:
- SEPA parameters (thresholds, risk ratios)
- Technical analysis periods (MA lengths, pivot calculations)
- Cache TTL and rate limiting
- API endpoints and timeouts

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run with watch mode
npm run test:watch

# Run integration tests
npm run test:integration
```

## 📝 Logging

Configure logging level in `.env`:
```
LOG_LEVEL=debug  # debug, info, warn, error
```

Backend logs show:
- API requests and responses
- Data fetching operations
- Cache hits/misses
- Errors and warnings

## 🚨 Disclaimers

⚠️ **Educational Purpose Only**
- This tool is for learning and analysis only
- Not financial advice
- Backtest strategies before live trading
- Past performance ≠ future results
- Always consult a financial advisor

⚠️ **Data Quality**
- Free APIs have limitations and delays
- Use verified data sources for real trading
- Upgrade to paid APIs for production use

## 🛣️ Roadmap

- [x] Backend data aggregation
- [x] Technical analysis engine
- [x] SEPA strategy implementation
- [x] Signal generation
- [x] Risk management module
- [ ] Interactive charting with technical overlays
- [ ] Portfolio tracking and journaling
- [ ] Backtesting engine
- [ ] Advanced screening and filtering
- [ ] Mobile responsive design
- [ ] Real-time alert system
- [ ] API tier management for monetization

## 📞 Support

For issues, questions, or contributions:
1. Check existing documentation
2. Review the included PDF resources
3. Test with sample tickers (AAPL, MSFT, TSLA, NVDA)

## 📄 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- Mark Minervini for the SEPA® strategy and educational materials
- Yahoo Finance and Alpha Vantage for free data APIs
- Chart.js team for excellent charting library

---

**Version**: 0.1.0 (MVP)
**Last Updated**: 2025-02-16
**Status**: Active Development
