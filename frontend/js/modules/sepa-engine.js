/**
 * SEPA Engine Module
 * Implements Mark Minervini's Specific Entry Point Analysis strategy
 * - Stock categorization
 * - Lifecycle stage identification
 * - Entry point validation
 * - Exit signal detection
 */

const SEPAEngine = (() => {
  /**
   * Categorize stock based on RS, earnings growth, and fundamentals
   */
  function categorizeStock(technicalData, fundamentalData) {
    if (!technicalData || !fundamentalData) {
      return { category: 'UNKNOWN', reason: 'Insufficient data', confidence: 0 };
    }

    const rs = technicalData.relativeStrength?.rs || 0;
    const epsGrowth = fundamentalData.epsGrowth || 0;
    const revenueGrowth = fundamentalData.revenueGrowth || 0;
    const marginTrend = fundamentalData.marginTrend || 'stable';

    // Scoring system
    let categoryScore = {};

    // Market Leader: High RS, strong EPS growth, expanding margins
    if (
      rs >= CONFIG.SEPA.RS_THRESHOLDS.MARKET_LEADER &&
      epsGrowth >= CONFIG.SEPA.EPS_GROWTH.STRONG &&
      marginTrend === 'expanding'
    ) {
      return {
        category: CONFIG.CATEGORIES.MARKET_LEADER,
        reason: `RS ${rs.toFixed(1)}, EPS growth ${epsGrowth.toFixed(1)}%, margins expanding`,
        confidence: 90,
        categoryScore: { marketLeader: 100 },
      };
    }

    // Top Competitor: Strong RS, good EPS growth
    if (
      rs >= CONFIG.SEPA.RS_THRESHOLDS.TOP_COMPETITOR &&
      epsGrowth >= CONFIG.SEPA.EPS_GROWTH.MODERATE
    ) {
      return {
        category: CONFIG.CATEGORIES.TOP_COMPETITOR,
        reason: `RS ${rs.toFixed(1)}, EPS growth ${epsGrowth.toFixed(1)}%`,
        confidence: 80,
        categoryScore: { topCompetitor: 100 },
      };
    }

    // Institutional Favorite: Medium-high RS, quality metrics
    if (
      rs >= CONFIG.SEPA.RS_THRESHOLDS.AVERAGE &&
      fundamentalData.institutionalOwnership > 40
    ) {
      return {
        category: CONFIG.CATEGORIES.INSTITUTIONAL_FAVORITE,
        reason: `RS ${rs.toFixed(1)}, high institutional ownership`,
        confidence: 75,
        categoryScore: { institutionalFavorite: 100 },
      };
    }

    // Turnaround: Low-medium RS but improving fundamentals
    if (epsGrowth > 0 && revenueGrowth > 0 && marginTrend === 'expanding') {
      return {
        category: CONFIG.CATEGORIES.TURNAROUND,
        reason: `Improving metrics: EPS ${epsGrowth.toFixed(1)}%, Revenue ${revenueGrowth.toFixed(1)}%`,
        confidence: 70,
        categoryScore: { turnaround: 100 },
      };
    }

    // Cyclical: Medium metrics, correlated with economic cycles
    if (fundamentalData.sectorType === 'cyclical') {
      return {
        category: CONFIG.CATEGORIES.CYCLICAL,
        reason: 'Cyclical sector stock - affected by economic cycles',
        confidence: 65,
        categoryScore: { cyclical: 100 },
      };
    }

    // Laggard: Weak RS, poor growth
    if (rs < CONFIG.SEPA.RS_THRESHOLDS.AVERAGE && epsGrowth < CONFIG.SEPA.EPS_GROWTH.WEAK) {
      return {
        category: CONFIG.CATEGORIES.LAGGARD,
        reason: `Weak RS ${rs.toFixed(1)}, limited growth`,
        confidence: 60,
        categoryScore: { laggard: 100 },
      };
    }

    // Default
    return {
      category: 'UNCLASSIFIED',
      reason: 'Does not fit primary categories',
      confidence: 50,
      categoryScore: {},
    };
  }

  /**
   * Identify stock lifecycle stage
   * 4 stages: Accumulation, Markup, Distribution, Markdown
   */
  function identifyLifecycleStage(technicalData, fundamentalData) {
    if (!technicalData) {
      return { stage: 'UNKNOWN', reason: 'Insufficient data' };
    }

    const trend = technicalData.trend;
    const ma50 = technicalData.movingAverages.MA50;
    const ma200 = technicalData.movingAverages.MA200;
    const pivots = technicalData.pivots;
    const volume = technicalData.volume;

    // Accumulation: Uptrend starts, strong volume, price above moving averages
    if (
      trend === 'STRONG_UPTREND' &&
      ma50 > ma200 &&
      pivots.P > ma200 &&
      volume.volumeRatio > 1.2
    ) {
      return {
        stage: CONFIG.LIFECYCLE.ACCUMULATION,
        reason: 'Early uptrend with strong volume and momentum',
        characteristics: ['Above 200-day MA', 'Volume increasing', 'Bullish trend'],
      };
    }

    // Markup: Continuation of uptrend, price making new highs
    if (
      trend === 'STRONG_UPTREND' &&
      ma50 > ma200 &&
      technicalData.breakout?.isBreakout
    ) {
      return {
        stage: CONFIG.LIFECYCLE.MARKUP,
        reason: 'Strong markup phase with breakout signals',
        characteristics: ['Making new highs', 'Above key moving averages', 'Breakout detected'],
      };
    }

    // Distribution: Uptrend losing momentum, price near highs but volume declining
    if (
      trend === 'UPTREND' &&
      volume.volumeRatio < 1.0 &&
      fundamentalData?.earningsGrowth < 15
    ) {
      return {
        stage: CONFIG.LIFECYCLE.DISTRIBUTION,
        reason: 'Price high but momentum fading, volume declining',
        characteristics: ['Volume declining', 'Near resistance', 'Momentum slowing'],
      };
    }

    // Markdown: Downtrend, below moving averages
    if (trend === 'DOWNTREND' || ma50 < ma200) {
      return {
        stage: CONFIG.LIFECYCLE.MARKDOWN,
        reason: 'Downtrend phase, below key moving averages',
        characteristics: ['Below 200-day MA', 'Bearish trend', 'Risk of further decline'],
      };
    }

    // Sideways
    if (trend === 'SIDEWAYS') {
      return {
        stage: CONFIG.LIFECYCLE.ACCUMULATION,
        reason: 'Consolidation phase - potential setup period',
        characteristics: ['Range-bound', 'Building base', 'Watch for breakout'],
      };
    }

    return {
      stage: 'UNKNOWN',
      reason: 'Unable to determine lifecycle stage',
      characteristics: [],
    };
  }

  /**
   * Validate entry point using SEPA rules
   * Returns confidence score and reasons
   */
  function validateEntryPoint(technicalData, fundamentalData, category) {
    const rules = [];
    let metricsPass = 0;
    const totalRules = 8;

    // Rule 1: Breakout with volume confirmation
    const breakoutPass = technicalData.breakout?.isBreakout || false;
    rules.push({
      name: 'Pivot breakout with volume',
      pass: breakoutPass,
      weight: 1,
    });
    if (breakoutPass) metricsPass++;

    // Rule 2: Price above 50-day MA (uptrend)
    const ma50Pass =
      technicalData.movingAverages.MA50 &&
      technicalData.currentPrice > technicalData.movingAverages.MA50;
    rules.push({
      name: '50-day MA above 200-day MA',
      pass: ma50Pass,
      weight: 1,
    });
    if (ma50Pass) metricsPass++;

    // Rule 3: Volume confirmation
    const volumePass = technicalData.volume?.confirmation || false;
    rules.push({
      name: 'Volume confirmation',
      pass: volumePass,
      weight: 1,
    });
    if (volumePass) metricsPass++;

    // Rule 4: Risk/reward ratio acceptable
    const rewardRatio = technicalData.rewardRatio || 0;
    const rrPass = rewardRatio >= CONFIG.SEPA.MIN_REWARD_RATIO;
    rules.push({
      name: `Risk/reward ratio >= 1:${CONFIG.SEPA.MIN_REWARD_RATIO}`,
      pass: rrPass,
      weight: 1,
    });
    if (rrPass) metricsPass++;

    // Rule 5: Fundamental catalyst or strong growth
    const fundamentalPass =
      (fundamentalData?.epsGrowth > CONFIG.SEPA.EPS_GROWTH.MODERATE ||
        fundamentalData?.revenueGrowth > CONFIG.SEPA.EPS_GROWTH.MODERATE) &&
      fundamentalData?.marginTrend === 'expanding';
    rules.push({
      name: 'Fundamental strength (growth + margin expansion)',
      pass: fundamentalPass,
      weight: 1,
    });
    if (fundamentalPass) metricsPass++;

    // Rule 6: Relative Strength positive
    const rsPass = technicalData.relativeStrength?.rs > 50;
    rules.push({
      name: 'Positive relative strength',
      pass: rsPass,
      weight: 1,
    });
    if (rsPass) metricsPass++;

    // Rule 7: Not in distribution phase
    const notDistribution = technicalData.lifecycleStage !== CONFIG.LIFECYCLE.DISTRIBUTION;
    rules.push({
      name: 'Not in distribution phase',
      pass: notDistribution,
      weight: 1,
    });
    if (notDistribution) metricsPass++;

    // Rule 8: Stock category favorable
    const favorableCategory = [
      CONFIG.CATEGORIES.MARKET_LEADER,
      CONFIG.CATEGORIES.TOP_COMPETITOR,
      CONFIG.CATEGORIES.TURNAROUND,
    ].includes(category?.category);
    rules.push({
      name: 'Favorable stock category',
      pass: favorableCategory,
      weight: 1,
    });
    if (favorableCategory) metricsPass++;

    const confidence = (metricsPass / totalRules) * 100;

    return {
      isValid: confidence >= 70,
      confidence: parseFloat(confidence.toFixed(2)),
      metricsPass,
      totalRules,
      rules,
      reasoning: rules
        .filter((r) => r.pass)
        .map((r) => r.name)
        .join(', '),
    };
  }

  /**
   * Identify sell signals
   */
  function identifySellSignals(technicalData, fundamentalData, entryPrice = null) {
    const signals = [];

    // Signal 1: "Turn" pattern (reversal after move)
    const priceDropPercent =
      ((entryPrice - technicalData.currentPrice) / entryPrice) * 100;
    if (
      technicalData.trend === 'DOWNTREND' &&
      priceDropPercent > 2 &&
      entryPrice
    ) {
      signals.push({
        type: 'TURN_PATTERN',
        severity: 'HIGH',
        description: 'Trend reversal detected',
        priceChange: priceDropPercent,
      });
    }

    // Signal 2: Below 50-day MA (trend break)
    if (
      technicalData.currentPrice <
      technicalData.movingAverages.MA50
    ) {
      signals.push({
        type: 'TREND_BREAK',
        severity: 'MEDIUM',
        description: 'Price below 50-day moving average',
      });
    }

    // Signal 3: Earnings miss / negative fundamental change
    if (fundamentalData?.earningsGrowth < 0) {
      signals.push({
        type: 'EARNINGS_MISS',
        severity: 'HIGH',
        description: 'Negative earnings growth detected',
        epsGrowth: fundamentalData.earningsGrowth,
      });
    }

    // Signal 4: Distribution phase
    if (technicalData.lifecycleStage === CONFIG.LIFECYCLE.DISTRIBUTION) {
      signals.push({
        type: 'DISTRIBUTION',
        severity: 'MEDIUM',
        description: 'Stock entering distribution phase',
      });
    }

    return signals;
  }

  // Public API
  return {
    categorizeStock,
    identifyLifecycleStage,
    validateEntryPoint,
    identifySellSignals,
  };
})();
