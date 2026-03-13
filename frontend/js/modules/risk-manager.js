/**
 * Risk Manager Module
 * Calculates position sizing, stop loss, profit targets
 * Implements risk-first approach
 */

const RiskManager = (() => {
  /**
   * Calculate position size based on account risk
   * Risk-first approach: Define max loss first, then position size
   */
  function calculatePositionSize(options = {}) {
    const {
      accountSize = 100000,
      riskPercent = 2,
      entryPrice = 0,
      stopLoss = 0,
    } = options;

    if (!entryPrice || !stopLoss || entryPrice === 0 || stopLoss === 0) {
      return {
        shares: 0,
        riskAmount: 0,
        error: 'Invalid entry or stop loss price',
      };
    }

    // Calculate risk per share
    const riskPerShare = Math.abs(entryPrice - stopLoss);

    // Calculate max risk amount in dollars
    const maxRiskAmount = (accountSize * riskPercent) / 100;

    // Calculate position size
    const shares = Math.floor(maxRiskAmount / riskPerShare);

    // Calculate actual risk amount
    const actualRiskAmount = shares * riskPerShare;

    return {
      shares: Math.max(shares, 0),
      riskAmount: parseFloat(actualRiskAmount.toFixed(2)),
      riskPercent: (actualRiskAmount / accountSize) * 100,
      riskPerShare: parseFloat(riskPerShare.toFixed(2)),
      valid: shares > 0,
    };
  }

  /**
   * Calculate profit targets based on risk/reward ratio
   */
  function calculateProfitTargets(entryPrice, stopLoss, multiples = [1, 2, 3]) {
    if (!entryPrice || !stopLoss) {
      return [];
    }

    const riskDistance = Math.abs(entryPrice - stopLoss);
    const direction = entryPrice > stopLoss ? 1 : -1; // Direction of trade

    return multiples.map((multiple) => ({
      target: parseFloat((entryPrice + riskDistance * multiple * direction).toFixed(2)),
      multiple: `${multiple}:1`,
      profitPercent: parseFloat(
        (((riskDistance * multiple) / entryPrice) * 100).toFixed(2)
      ),
    }));
  }

  /**
   * Calculate risk/reward ratio
   */
  function calculateRiskRewardRatio(entryPrice, stopLoss, targetPrice) {
    if (!entryPrice || !stopLoss || !targetPrice) {
      return 0;
    }

    const risk = Math.abs(entryPrice - stopLoss);
    const reward = Math.abs(targetPrice - entryPrice);

    if (risk === 0) {
      return 0;
    }

    return parseFloat((reward / risk).toFixed(2));
  }

  /**
   * Calculate stop loss based on technical levels
   */
  function calculateStopLoss(entryPrice, technicalLevels = {}) {
    if (!entryPrice) {
      return 0;
    }

    const {
      s1 = 0,
      s2 = 0,
      pivot = 0,
      percentage = 5, // Default 5% stop
    } = technicalLevels;

    // Priority order for stop loss placement
    // 1. Below S1 (first support) if available
    if (s1 > 0 && s1 < entryPrice) {
      return parseFloat((s1 * 0.99).toFixed(2)); // Slightly below S1
    }

    // 2. Below S2 (second support) if available
    if (s2 > 0 && s2 < entryPrice) {
      return parseFloat((s2 * 0.99).toFixed(2));
    }

    // 3. Percentage-based stop
    const percentageStop = entryPrice * (1 - percentage / 100);
    return parseFloat(percentageStop.toFixed(2));
  }

  /**
   * Calculate first profit target (conservative exit)
   */
  function calculateFirstTarget(entryPrice, technicalLevels = {}) {
    if (!entryPrice) {
      return 0;
    }

    const {
      r1 = 0,
      r2 = 0,
      percentage = 5, // Default 5% first target
    } = technicalLevels;

    // Priority order
    // 1. R1 (first resistance) if available
    if (r1 > 0 && r1 > entryPrice) {
      return parseFloat(r1.toFixed(2));
    }

    // 2. R2 (second resistance) if available
    if (r2 > 0 && r2 > entryPrice) {
      return parseFloat(r2.toFixed(2));
    }

    // 3. Percentage-based target
    const percentageTarget = entryPrice * (1 + percentage / 100);
    return parseFloat(percentageTarget.toFixed(2));
  }

  /**
   * Complete risk assessment
   */
  function assessRisk(options = {}) {
    const {
      accountSize = 100000,
      riskPercent = 2,
      currentPrice = 0,
      technicalLevels = {},
    } = options;

    // Calculate stop loss
    const stopLoss = calculateStopLoss(currentPrice, technicalLevels);

    // Calculate position size
    const positionSize = calculatePositionSize({
      accountSize,
      riskPercent,
      entryPrice: currentPrice,
      stopLoss,
    });

    // Calculate first target
    const firstTarget = calculateFirstTarget(currentPrice, technicalLevels);

    // Calculate R/R ratio
    const rrRatio = calculateRiskRewardRatio(currentPrice, stopLoss, firstTarget);

    // Calculate profit targets
    const profitTargets = calculateProfitTargets(currentPrice, stopLoss);

    // Risk assessment
    const riskAssessment = {
      accountSize,
      riskPercent,
      currentPrice: parseFloat(currentPrice.toFixed(2)),
      stopLoss: parseFloat(stopLoss.toFixed(2)),
      firstTarget: parseFloat(firstTarget.toFixed(2)),
      positionSize,
      riskRewardRatio: rrRatio,
      profitTargets,
      riskValid: rrRatio >= CONFIG.SEPA.MIN_REWARD_RATIO && positionSize.valid,
      warnings: getRiskWarnings({
        rrRatio,
        positionSize,
        accountSize,
        riskPercent,
      }),
      timestamp: new Date().toISOString(),
    };

    return riskAssessment;
  }

  /**
   * Get risk warnings
   */
  function getWarnings(riskAssessment) {
    const warnings = [];

    if (riskAssessment.riskRewardRatio < CONFIG.SEPA.MIN_REWARD_RATIO) {
      warnings.push(
        `⚠ Risk/reward ratio ${riskAssessment.riskRewardRatio}:1 below minimum ${CONFIG.SEPA.MIN_REWARD_RATIO}:1`
      );
    }

    if (!riskAssessment.positionSize.valid) {
      warnings.push('⚠ Position size invalid - check stop loss');
    }

    if (riskAssessment.riskPercent > 5) {
      warnings.push(`⚠ Risk ${riskAssessment.riskPercent.toFixed(2)}% exceeds recommended 2-3%`);
    }

    return warnings;
  }

  /**
   * Helper to get risk warnings for assessment
   */
  function getRiskWarnings(data) {
    const { rrRatio, positionSize, riskPercent } = data;
    const warnings = [];

    if (rrRatio < CONFIG.SEPA.MIN_REWARD_RATIO) {
      warnings.push(
        `Risk/reward ratio ${rrRatio}:1 below minimum ${CONFIG.SEPA.MIN_REWARD_RATIO}:1`
      );
    }

    if (!positionSize.valid) {
      warnings.push('Position size invalid');
    }

    if (riskPercent > 5) {
      warnings.push(`Risk ${riskPercent.toFixed(2)}% exceeds 5% threshold`);
    }

    return warnings;
  }

  /**
   * Format risk assessment for display
   */
  function formatForDisplay(riskAssessment) {
    return {
      entry: `$${riskAssessment.currentPrice.toFixed(2)}`,
      stopLoss: `$${riskAssessment.stopLoss.toFixed(2)}`,
      firstTarget: `$${riskAssessment.firstTarget.toFixed(2)}`,
      shares: `${riskAssessment.positionSize.shares} shares`,
      riskAmount: `$${riskAssessment.positionSize.riskAmount.toFixed(2)}`,
      riskPercent: `${riskAssessment.positionSize.riskPercent.toFixed(2)}% of account`,
      riskRewardRatio: `1:${riskAssessment.riskRewardRatio.toFixed(2)}`,
      targets: riskAssessment.profitTargets,
      warnings: getWarnings(riskAssessment),
    };
  }

  // Public API
  return {
    calculatePositionSize,
    calculateProfitTargets,
    calculateRiskRewardRatio,
    calculateStopLoss,
    calculateFirstTarget,
    assessRisk,
    getWarnings,
    formatForDisplay,
  };
})();
