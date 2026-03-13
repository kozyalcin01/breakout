/**
 * Signal Generator Module
 * Generates buy/sell signals based on SEPA analysis
 * Produces actionable trading recommendations
 */

const SignalGenerator = (() => {
  /**
   * Generate buy signal
   */
  function generateBuySignal(analysis) {
    if (!analysis || !analysis.sepa || !analysis.technical) {
      return null;
    }

    const { sepa, technical } = analysis;
    const entryValidation = sepa.entryValidation || {};

    // Determine signal type based on confidence
    let signalType = 'HOLD';
    if (entryValidation.confidence >= CONFIG.SIGNAL_CONFIDENCE.STRONG_BUY) {
      signalType = 'STRONG_BUY';
    } else if (entryValidation.confidence >= CONFIG.SIGNAL_CONFIDENCE.BUY) {
      signalType = 'BUY';
    } else if (entryValidation.confidence >= CONFIG.SIGNAL_CONFIDENCE.HOLD) {
      signalType = 'HOLD';
    }

    // Build reasoning
    const reasoning = [];
    if (technical.breakout?.isBreakout) {
      reasoning.push('✓ Breakout detected with volume confirmation');
    }
    if (technical.trend === 'STRONG_UPTREND') {
      reasoning.push('✓ Strong uptrend with positive momentum');
    }
    if (technical.relativeStrength?.rs > 70) {
      reasoning.push('✓ High relative strength vs market');
    }
    if ([CONFIG.CATEGORIES.MARKET_LEADER, CONFIG.CATEGORIES.TOP_COMPETITOR].includes(
      sepa.category?.category
    )) {
      reasoning.push(`✓ ${sepa.category.category} category stock`);
    }

    return {
      type: signalType,
      confidence: entryValidation.confidence,
      timestamp: new Date().toISOString(),
      reasoning,
      strength: calculateSignalStrength(entryValidation),
      recommendation: getRecommendation(signalType),
    };
  }

  /**
   * Generate sell signal
   */
  function generateSellSignal(analysis, entryPrice = null) {
    if (!analysis || !analysis.sepa || !analysis.technical) {
      return null;
    }

    const { sepa, technical } = analysis;
    const sellSignals = sepa.sellSignals || [];

    // No sell signals = no sell recommendation
    if (sellSignals.length === 0) {
      return {
        type: 'HOLD',
        confidence: 50,
        reasoning: ['✓ No sell signals detected - hold position'],
      };
    }

    // Determine severity
    const hasHighSeverity = sellSignals.some((s) => s.severity === 'HIGH');
    const hasMediumSeverity = sellSignals.some((s) => s.severity === 'MEDIUM');

    let signalType = 'HOLD';
    let confidence = 50;

    if (hasHighSeverity) {
      signalType = 'STRONG_SELL';
      confidence = 90;
    } else if (hasMediumSeverity) {
      signalType = 'SELL';
      confidence = 70;
    }

    // Build reasoning
    const reasoning = sellSignals.map((s) => `⚠ ${s.description}`);

    return {
      type: signalType,
      confidence,
      timestamp: new Date().toISOString(),
      reasoning,
      signals: sellSignals,
      recommendation: getRecommendation(signalType),
    };
  }

  /**
   * Calculate overall signal strength (0-100)
   */
  function calculateSignalStrength(entryValidation) {
    if (!entryValidation || !entryValidation.rules) {
      return 0;
    }

    const passedRules = entryValidation.rules.filter((r) => r.pass).length;
    const totalRules = entryValidation.rules.length;

    return parseFloat(((passedRules / totalRules) * 100).toFixed(2));
  }

  /**
   * Get recommendation text
   */
  function getRecommendation(signalType) {
    const recommendations = {
      STRONG_BUY: {
        text: 'STRONG BUY - Excellent setup',
        action: 'Consider entering position with full position size',
        risk: 'LOW',
      },
      BUY: {
        text: 'BUY - Good opportunity',
        action: 'Consider entering position',
        risk: 'MODERATE',
      },
      HOLD: {
        text: 'HOLD - Monitor position',
        action: 'Wait for clearer confirmation or move to another opportunity',
        risk: 'MODERATE',
      },
      SELL: {
        text: 'SELL - Exit position',
        action: 'Take profits or cut losses if indicated',
        risk: 'MODERATE-HIGH',
      },
      STRONG_SELL: {
        text: 'STRONG SELL - Exit immediately',
        action: 'Reduce or close position immediately',
        risk: 'HIGH',
      },
    };

    return recommendations[signalType] || recommendations.HOLD;
  }

  /**
   * Generate complete actionable signal report
   */
  function generateSignalReport(analysis, entryPrice = null) {
    const buySignal = generateBuySignal(analysis);
    const sellSignal = generateSellSignal(analysis, entryPrice);

    // Determine primary signal
    const primarySignal = buySignal?.confidence > (sellSignal?.confidence || 0) ? buySignal : sellSignal;

    return {
      primary: primarySignal,
      buy: buySignal,
      sell: sellSignal,
      timestamp: new Date().toISOString(),
      analysis: {
        category: analysis.sepa?.category,
        trend: analysis.technical?.trend,
        lifecycleStage: analysis.sepa?.lifecycleStage,
      },
    };
  }

  /**
   * Get signal confidence level text
   */
  function getConfidenceLevel(confidence) {
    if (confidence >= 90) return 'VERY HIGH';
    if (confidence >= 75) return 'HIGH';
    if (confidence >= 60) return 'MODERATE';
    if (confidence >= 45) return 'LOW';
    return 'VERY LOW';
  }

  /**
   * Filter signals for display
   */
  function getDisplaySignals(analysis) {
    const signals = [];

    if (analysis.signal?.type === 'STRONG_BUY' || analysis.signal?.type === 'BUY') {
      signals.push({
        type: 'ENTRY',
        signal: analysis.signal,
      });
    }

    if (analysis.sepa?.sellSignals && analysis.sepa.sellSignals.length > 0) {
      signals.push({
        type: 'CAUTION',
        signals: analysis.sepa.sellSignals,
      });
    }

    return signals;
  }

  // Public API
  return {
    generateBuySignal,
    generateSellSignal,
    generateSignalReport,
    calculateSignalStrength,
    getRecommendation,
    getConfidenceLevel,
    getDisplaySignals,
  };
})();
