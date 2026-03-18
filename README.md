# SEPA Trading Analysis Tool

A professional-grade stock trading analysis tool implementing Mark Minervini's SEPA® (Specific Entry Point Analysis) strategy.

## Features

### Core Analysis
- **SEPA Strategy Implementation** - Stock categorization (Market Leader, Top Competitor, Institutional Favorite, Turnaround, Cyclical, Laggard)
- **Technical Analysis** - Pivot points, moving averages, Bollinger Bands, MACD, RSI, support/resistance identification, relative strength calculation
- **Signal Generation** - Buy/sell signals with confidence scoring
- **Risk Management** - Position sizing, stop loss, profit targets, risk/reward ratios
- **Fundamental Analysis** - EPS growth, revenue trends, margin analysis

### Stock Lifecycle
- Identifies 4 lifecycle stages: Accumulation, Markup, Distribution, Markdown
- Entry point validation based on 8 SEPA rules
- Exit signal detection

### Real-Time Data
- Yahoo Finance integration via `v8/finance/chart` API for historical OHLCV data
- Yahoo Finance `v10/finance/quoteSummary` for fundamental data
- Alpha Vantage integration for technical indicators and volume analysis
- SPY benchmark data for relative strength calculation
- Intelligent caching with configurable TTL

### Security
- Helmet.js security headers (CSP, X-Frame-Options, X-Content-Type-Options)
- API key authentication via `X-API-Key` header
- CORS whitelist with configurable origins
- XSS sanitization on all dynamic HTML content
- Subresource Integrity (SRI) for CDN dependencies
- Input validation and rate limiting

## Quick Start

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
# Edit .env with your settings
```

Key environment variables:
| Variable | Description | Default |
|----------|-------------|---------|
| `YAHOO_FINANCE_API_KEY` | Yahoo Finance API key | (optional for free tier) |
| `ALPHA_VANTAGE_API_KEY` | Alpha Vantage API key | demo |
| `FINNHUB_API_KEY` | Finnhub API key | (optional) |
| `API_KEY` | Backend API key for auth | (optional, auth disabled if unset) |
| `CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:3000` |
| `RATE_LIMIT_ENABLED` | Enable rate limiting | `true` |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `10` |
| `LOG_LEVEL` | Logging level | `info` |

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

## Project Structure

```
sepa-trading-tool/
├── backend/
│   ├── config/           # Configuration, API keys, constants
│   ├── services/         # Data services (Yahoo Finance, Alpha Vantage, aggregator)
│   ├── routes/           # API endpoints with input validation
│   ├── middleware/        # Auth, error handling, validation
│   ├── utils/            # Logger, custom error classes
│   └── server.js         # Express server entry point
│
├── frontend/
│   ├── index.html        # Main HTML (SRI-protected CDN assets)
│   ├── css/              # Stylesheets
│   └── js/
│       ├── config.js     # Client configuration
│       ├── app.js        # Main application controller
│       ├── services/     # API communication
│       ├── modules/      # Analysis engines (technical, SEPA, signal, risk)
│       ├── components/   # UI components (XSS-sanitized)
│       └── utils/        # Helpers (formatters with escapeHtml, storage)
│
├── tests/
│   ├── unit/             # Technical calculation tests (28 tests)
│   ├── integration/      # API endpoint tests (10 tests)
│   └── fixtures/         # Mock data generators
│
├── docs/                 # Documentation
└── package.json          # Dependencies and scripts
```

## Technology Stack

### Backend
- **Framework**: Express.js
- **Security**: Helmet.js, API key auth, CORS whitelist
- **Data Sources**: Yahoo Finance (v8/chart + v10/quoteSummary), Alpha Vantage
- **Caching**: Node Cache with configurable TTL
- **Rate Limiting**: Express Rate Limit
- **Error Handling**: Custom AppError class hierarchy

### Frontend
- **HTML5/CSS3** - Semantic markup and modern styling
- **Vanilla JavaScript (ES6+)** - No framework dependencies, IIFE module pattern
- **Chart.js 3** - Interactive charting (SRI-protected)
- **Modular Architecture** - Separated concerns (technical, SEPA, signals, risk)

## API Endpoints

All `/api/stock/*` endpoints require the `X-API-Key` header when `API_KEY` is configured.

### Stock Data
- `GET /api/stock/:symbol/quote` - Current price and basic info
- `GET /api/stock/:symbol/fundamentals` - EPS, revenue, margins, ROE
- `GET /api/stock/:symbol/history?days=365&limit=100` - Historical OHLCV data
- `GET /api/stock/:symbol/data` - Complete aggregated analysis data (includes benchmark)
- `POST /api/stock/:symbol/refresh` - Force cache refresh

### System
- `GET /health` - Server health status
- `GET /api` - API documentation and available endpoints

### Validation Rules
- Ticker: 1-5 alphanumeric characters only
- `days` parameter: 1-5000
- `limit` parameter: 1-500

## SEPA Strategy Overview

### Stock Categories
1. **Market Leader** - High RS (>70), strong EPS growth, expanding margins
2. **Top Competitor** - Strong RS (>60), good EPS growth
3. **Institutional Favorite** - Medium RS, high institutional ownership
4. **Turnaround** - Improving fundamentals from weakness
5. **Cyclical** - Economically sensitive sectors
6. **Laggard** - Weak RS, poor growth

### Entry Rules (All must be true)
1. Price breaks above pivot/resistance with volume
2. 50-day MA above 200-day MA (uptrend confirmed)
3. Volume confirmation on breakout
4. Risk/reward ratio >= 1:2
5. Entry below first resistance
6. Favorable stock category
7. Not in distribution phase
8. Fundamental strength indicators

### Exit Rules
- "Turn" pattern detection (price reversal)
- First profit target reached
- Stop loss hit
- Trend reversal (close below 50-day MA)
- Earnings miss or deteriorating fundamentals

## Testing

```bash
# Run all tests (38 tests)
npm test

# Run with watch mode
npm run test:watch
```

### Test Coverage
- **Unit Tests** (28): SMA, EMA, EMA Series, RSI, MACD, Pivot Points, Bollinger Bands, Position Sizing, Risk/Reward
- **Integration Tests** (10): Health endpoint, API info, ticker validation, query parameter validation, 404 handling, security headers

## Logging

Configure logging level in `.env`:
```
LOG_LEVEL=debug  # debug, info, warn, error
```

Backend logs show:
- API requests and responses
- Data fetching operations
- Cache hits/misses
- Errors and warnings

## Disclaimers

**Educational Purpose Only**
- This tool is for learning and analysis only
- Not financial advice
- Backtest strategies before live trading
- Past performance does not guarantee future results
- Always consult a financial advisor

**Data Quality**
- Free APIs have limitations and delays
- Use verified data sources for real trading
- Upgrade to paid APIs for production use

## Roadmap

- [x] Backend data aggregation
- [x] Technical analysis engine (MACD, RSI, Bollinger, Pivots)
- [x] SEPA strategy implementation
- [x] Signal generation
- [x] Risk management module
- [x] Security hardening (Helmet, auth, XSS, SRI)
- [x] Unit and integration tests
- [x] SPY benchmark relative strength
- [ ] Interactive charting with technical overlays
- [ ] Portfolio tracking and journaling
- [ ] Backtesting engine
- [ ] Advanced screening and filtering
- [x] Mobile responsive design
- [x] Real-time alert system
- [ ] Docker containerization
- [ ] CI/CD pipeline
- [ ] Dark mode

## License

MIT License - See LICENSE file for details

## Acknowledgments

- Mark Minervini for the SEPA® strategy and educational materials
- Yahoo Finance and Alpha Vantage for free data APIs
- Chart.js team for excellent charting library

---

**Version**: 0.2.0
**Last Updated**: 2026-03-17
**Status**: Active Development
