/**
 * SEPA Analysis Display Component
 * Shows stock category and analysis results
 */

const SEPADisplay = (() => {
  const sepaDisplay = document.getElementById('sepa-display');

  /**
   * Get category emoji and color
   */
  function getCategoryInfo(category) {
    const info = {
      'Market Leader': { emoji: '👑', color: '#059669' },
      'Top Competitor': { emoji: '🥈', color: '#10b981' },
      'Institutional Favorite': { emoji: '🏛️', color: '#3b82f6' },
      Turnaround: { emoji: '📈', color: '#f59e0b' },
      Cyclical: { emoji: '🔄', color: '#8b5cf6' },
      Laggard: { emoji: '📉', color: '#ef4444' },
    };
    return info[category] || { emoji: '❓', color: '#6b7280' };
  }

  /**
   * Render SEPA analysis
   */
  function render(sepa) {
    if (!sepa) {
      sepaDisplay.innerHTML = '<p>No SEPA data</p>';
      return;
    }

    const categoryInfo = getCategoryInfo(sepa.category?.category);
    const lifecycleStage = sepa.lifecycleStage || { stage: 'Unknown', reason: 'Unable to determine' };

    let html = `
      <div class="sepa-category" style="border-left: 5px solid ${categoryInfo.color}">
        <div class="category-badge">
          <span class="category-emoji">${categoryInfo.emoji}</span>
          <span class="category-name">${escapeHtml(sepa.category?.category || 'Unknown')}</span>
        </div>
        <p class="category-reason">${escapeHtml(sepa.category?.reason || '')}</p>
      </div>

      <div class="sepa-lifecycle">
        <h4>Lifecycle Stage</h4>
        <div class="lifecycle-badge">
          ${getLifecycleEmoji(lifecycleStage.stage)}
          <strong>${escapeHtml(lifecycleStage.stage || 'Unknown')}</strong>
        </div>
        <p class="lifecycle-reason">${escapeHtml(lifecycleStage.reason || '')}</p>
      </div>
    `;

    // Entry validation
    if (sepa.entryValidation) {
      html += `
        <div class="entry-validation">
          <h4>Entry Validation</h4>
          <div class="validation-score">
            <span>Rules Met:</span>
            <strong>${sepa.entryValidation.metricsPass}/${sepa.entryValidation.totalRules}</strong>
          </div>
          <div class="validation-confidence">
            <span>Confidence:</span>
            <strong>${sepa.entryValidation.confidence.toFixed(0)}%</strong>
          </div>
          <div class="validation-status ${sepa.entryValidation.isValid ? 'valid' : 'invalid'}">
            ${sepa.entryValidation.isValid ? '✅ Entry Valid' : '❌ Entry Invalid'}
          </div>
        </div>
      `;
    }

    // Sell signals
    if (sepa.sellSignals && sepa.sellSignals.length > 0) {
      html += `
        <div class="sell-signals">
          <h4>⚠️ Sell Signals</h4>
          <ul>
      `;
      sepa.sellSignals.forEach((signal) => {
        html += `<li>${escapeHtml(signal.description)}</li>`;
      });
      html += `
          </ul>
        </div>
      `;
    }

    sepaDisplay.innerHTML = html;
  }

  /**
   * Get lifecycle emoji
   */
  function getLifecycleEmoji(stage) {
    switch (stage) {
      case 'Accumulation':
        return '📊';
      case 'Markup':
        return '📈';
      case 'Distribution':
        return '📉';
      case 'Markdown':
        return '⬇️';
      default:
        return '❓';
    }
  }

  /**
   * Clear display
   */
  function clear() {
    sepaDisplay.innerHTML = '<p>Waiting for analysis...</p>';
  }

  // Public API
  return {
    render,
    clear,
  };
})();
