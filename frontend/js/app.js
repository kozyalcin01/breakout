/**
 * Main Application Controller
 * Orchestrates all components and data flow
 */

const App = (() => {
  const loadingIndicator = document.getElementById('loading-indicator');
  const errorDisplay = document.getElementById('error-display');
  const welcomeSection = document.getElementById('welcome-section');
  const analysisSection = document.getElementById('analysis-section');

  let currentAnalysis = null;

  /**
   * Initialize application
   */
  function init() {
    initTheme();
    setupEventListeners();
    checkServerStatus();

    // Initialize Chart Controls
    ChartControls.init('chart-toolbar');

    // Initialize Alert System
    AlertDisplay.init();
    AlertServiceClient.connect();

    // Initialize Portfolio
    initTabs();
    PortfolioDisplay.render();
    TradeJournal.renderForm({});
    TradeJournal.renderJournalList();

    // Initialize Backtest
    BacktestDisplay.renderForm();

    // Initialize Screener
    ScreenerDisplay.renderForm();
  }

  /**
   * Initialize theme from saved preferences
   */
  function initTheme() {
    const prefs = StorageManager.getPreferences();
    const theme = prefs.theme || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    updateThemeIcon(theme);
  }

  /**
   * Toggle between light and dark theme
   */
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    const prefs = StorageManager.getPreferences();
    prefs.theme = next;
    StorageManager.savePreferences(prefs);
    updateThemeIcon(next);

    // Re-render chart with updated theme colors
    if (currentAnalysis) {
      ChartRenderer.render(
        currentAnalysis.historicalData || [],
        currentAnalysis.technical,
        currentAnalysis.quote?.currentPrice || currentAnalysis.quote?.price || 0
      );
    }
  }

  /**
   * Update theme toggle button icon
   */
  function updateThemeIcon(theme) {
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? '&#9788;' : '&#9790;';
      btn.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    }
  }

  /**
   * Initialize tab navigation
   */
  function initTabs() {
    document.querySelectorAll('.nav-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;

        // Update tab buttons
        document.querySelectorAll('.nav-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');

        // Show/hide tab content
        document.querySelectorAll('.tab-content').forEach((c) => {
          c.style.display = 'none';
        });
        const targetEl = document.getElementById(`tab-${target}`);
        if (targetEl) {
          targetEl.style.display = target === 'analysis' ? 'contents' : 'block';
        }

        // Refresh portfolio when switching to it
        if (target === 'portfolio') {
          PortfolioDisplay.render();
          TradeJournal.renderJournalList();
        }
      });
    });
  }

  /**
   * Setup event listeners
   */
  function setupEventListeners() {
    // Theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', toggleTheme);
    }

    // Ticker selection event
    document.addEventListener('ticker-selected', handleTickerSelected);

    // Risk calculation event
    document.addEventListener('calculate-risk', handleCalculateRisk);
  }

  /**
   * Check if backend server is running
   */
  async function checkServerStatus() {
    try {
      const response = await fetch('http://localhost:3001/health');
      if (response.ok) {
        updateServerStatus('✅ Connected', 'connected');
      } else {
        updateServerStatus('❌ Backend not responding', 'disconnected');
      }
    } catch (error) {
      updateServerStatus('❌ Backend offline', 'disconnected');
    }
  }

  /**
   * Update server status indicator
   */
  function updateServerStatus(text, status) {
    const indicator = document.getElementById('server-status');
    if (indicator) {
      indicator.textContent = text;
      indicator.className = `status-indicator status-${status}`;
    }
  }

  /**
   * Handle ticker selection
   */
  async function handleTickerSelected(event) {
    const { ticker } = event.detail;

    try {
      showLoading(true);
      clearErrors();

      // Fetch analysis data from backend
      const response = await apiService.getStockAnalysisData(ticker);

      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch data');
      }

      // Process data through analysis modules
      const analysis = processAnalysisData(response.data);

      // Store current analysis
      currentAnalysis = analysis;

      // Display results
      displayAnalysis(analysis);

      showLoading(false);
    } catch (error) {
      showError(error.message);
      showLoading(false);
    }
  }

  /**
   * Process raw data through analysis modules
   */
  function processAnalysisData(data) {
    const technicalAnalysis = TechnicalAnalyzer.analyze(
      data.historicalData,
      data.quote?.currentPrice || data.quote?.price || 0,
      data.benchmarkData
    );

    const sepaAnalysis = {
      category: SEPAEngine.categorizeStock(technicalAnalysis, data.fundamentals),
      lifecycleStage: SEPAEngine.identifyLifecycleStage(technicalAnalysis, data.fundamentals),
      entryValidation: null,
      sellSignals: null,
    };

    // Add lifecycle stage to technical data (with null check)
    if (sepaAnalysis.lifecycleStage && sepaAnalysis.lifecycleStage.stage) {
      technicalAnalysis.lifecycleStage = sepaAnalysis.lifecycleStage.stage;
    }

    // Validate entry point
    sepaAnalysis.entryValidation = SEPAEngine.validateEntryPoint(
      technicalAnalysis,
      data.fundamentals,
      sepaAnalysis.category
    );

    // Identify sell signals
    sepaAnalysis.sellSignals = SEPAEngine.identifySellSignals(
      technicalAnalysis,
      data.fundamentals
    );

    // Generate signals
    const signal = SignalGenerator.generateBuySignal({
      technical: technicalAnalysis,
      sepa: sepaAnalysis,
    });

    // Risk assessment
    const riskValues = RiskDisplay.getValues();
    const riskAssessment = RiskManager.assessRisk({
      accountSize: riskValues.accountSize,
      riskPercent: riskValues.riskPercent,
      currentPrice: data.quote?.currentPrice || data.quote?.price || 0,
      technicalLevels: technicalAnalysis.pivots,
    });

    return {
      symbol: data.symbol,
      quote: data.quote,
      fundamentals: data.fundamentals,
      historicalData: data.historicalData,
      technical: technicalAnalysis,
      sepa: sepaAnalysis,
      signal,
      riskAssessment,
    };
  }

  /**
   * Display analysis results
   */
  function displayAnalysis(analysis) {
    // Hide welcome, show analysis
    welcomeSection.classList.add('hidden');
    analysisSection.classList.remove('hidden');

    // Update stock header
    const price = analysis.quote?.currentPrice || analysis.quote?.price || 0;
    const priceDisplay = document.getElementById('stock-price');
    const tickerDisplay = document.getElementById('stock-ticker');

    tickerDisplay.textContent = analysis.symbol;
    priceDisplay.textContent = Formatters.currency(price);

    // Update timestamp
    const lastUpdate = document.getElementById('last-update');
    lastUpdate.textContent = `Last update: ${Formatters.time(new Date().toISOString())}`;

    // Display signal
    SignalDisplay.render(analysis.signal);

    // Display technical levels
    LevelsDisplay.render(analysis.technical, price);

    // Display indicators (RSI, MACD)
    IndicatorsDisplay.render(analysis.technical);

    // Display SEPA analysis
    SEPADisplay.render(analysis.sepa);

    // Display fundamentals
    FundamentalsDisplay.render(analysis.fundamentals);

    // Display chart
    ChartRenderer.render(
      analysis.historicalData || [],
      analysis.technical,
      price
    );

    // Display risk assessment
    RiskDisplay.render(analysis.riskAssessment);

    // Pre-fill portfolio form from analysis
    TradeJournal.prefillFromAnalysis(analysis);

    // Enable refresh button
    TickerInput.setRefreshEnabled(true);
  }

  /**
   * Handle risk calculation
   */
  function handleCalculateRisk(event) {
    if (!currentAnalysis) {
      alert('Please analyze a stock first');
      return;
    }

    const { accountSize, riskPercent } = event.detail;

    // Recalculate risk
    const riskAssessment = RiskManager.assessRisk({
      accountSize,
      riskPercent,
      currentPrice:
        currentAnalysis.quote?.currentPrice || currentAnalysis.quote?.price || 0,
      technicalLevels: currentAnalysis.technical.pivots,
    });

    // Update risk display
    RiskDisplay.render(riskAssessment);
  }

  /**
   * Show/hide loading indicator
   */
  function showLoading(show) {
    if (show) {
      loadingIndicator.classList.remove('hidden');
      TickerInput.setLoading(true);
    } else {
      loadingIndicator.classList.add('hidden');
      TickerInput.setLoading(false);
    }
  }

  /**
   * Show error message
   */
  function showError(message) {
    errorDisplay.textContent = message || 'An error occurred';
    errorDisplay.classList.remove('hidden');
  }

  /**
   * Clear error messages
   */
  function clearErrors() {
    errorDisplay.classList.add('hidden');
    errorDisplay.textContent = '';
  }

  /**
   * Reset to welcome state
   */
  function reset() {
    welcomeSection.classList.remove('hidden');
    analysisSection.classList.add('hidden');
    SignalDisplay.clear();
    LevelsDisplay.clear();
    SEPADisplay.clear();
    FundamentalsDisplay.clear();
    RiskDisplay.clear();
    ChartRenderer.clear();
    currentAnalysis = null;
  }

  // Public API
  return {
    init,
    reset,
    getCurrentAnalysis: () => currentAnalysis,
  };
})();

// Initialize app on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', App.init);
} else {
  App.init();
}
