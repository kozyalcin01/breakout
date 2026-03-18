/**
 * Trade Journal Component
 * Trade entry form and journal notes
 */

const TradeJournal = (() => {
  /**
   * Render the trade entry form
   */
  function renderForm(prefill) {
    const container = document.getElementById('trade-form-container');
    if (!container) return;

    const p = prefill || {};

    container.innerHTML = `
      <div class="card">
        <h3>Add Trade</h3>
        <form id="trade-entry-form" class="trade-form">
          <div class="form-row">
            <div class="form-group">
              <label for="trade-ticker">Ticker</label>
              <input type="text" id="trade-ticker" class="ticker-input" value="${Formatters.escapeHtml(p.ticker || '')}" maxlength="5" required />
            </div>
            <div class="form-group">
              <label for="trade-entry-price">Entry Price</label>
              <input type="number" id="trade-entry-price" step="0.01" min="0" value="${p.entryPrice || ''}" required />
            </div>
            <div class="form-group">
              <label for="trade-shares">Shares</label>
              <input type="number" id="trade-shares" min="1" value="${p.shares || ''}" required />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="trade-stop">Stop Loss</label>
              <input type="number" id="trade-stop" step="0.01" min="0" value="${p.stopLoss || ''}" />
            </div>
            <div class="form-group">
              <label for="trade-target">Target Price</label>
              <input type="number" id="trade-target" step="0.01" min="0" value="${p.targetPrice || ''}" />
            </div>
            <div class="form-group">
              <label for="trade-date">Entry Date</label>
              <input type="date" id="trade-date" value="${p.entryDate || new Date().toISOString().split('T')[0]}" />
            </div>
          </div>
          <div class="form-group">
            <label for="trade-notes">Notes</label>
            <textarea id="trade-notes" rows="2" placeholder="Trade reasoning, setup description...">${Formatters.escapeHtml(p.notes || '')}</textarea>
          </div>
          <button type="submit" class="btn btn-primary">Add Trade</button>
        </form>
      </div>
    `;

    document.getElementById('trade-entry-form').addEventListener('submit', handleSubmit);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trade = {
      ticker: document.getElementById('trade-ticker').value,
      entryPrice: document.getElementById('trade-entry-price').value,
      shares: document.getElementById('trade-shares').value,
      stopLoss: document.getElementById('trade-stop').value,
      targetPrice: document.getElementById('trade-target').value,
      entryDate: document.getElementById('trade-date').value,
      notes: document.getElementById('trade-notes').value,
    };

    PortfolioManager.addTrade(trade);

    // Add journal entry
    const journal = StorageManager.getJournal();
    journal.push({
      id: 'journal_' + Date.now(),
      date: new Date().toISOString(),
      ticker: trade.ticker.toUpperCase(),
      type: 'ENTRY',
      content: trade.notes || `Opened position in ${trade.ticker.toUpperCase()} at ${Formatters.currency(parseFloat(trade.entryPrice))}`,
    });
    StorageManager.saveJournal(journal);

    // Re-render
    renderForm({});
    PortfolioDisplay.render();
    renderJournalList();
  }

  /**
   * Render journal entries list
   */
  function renderJournalList() {
    const container = document.getElementById('journal-list');
    if (!container) return;

    const journal = StorageManager.getJournal().sort((a, b) => new Date(b.date) - new Date(a.date));

    if (journal.length === 0) {
      container.innerHTML = '<p class="empty-state">No journal entries yet.</p>';
      return;
    }

    container.innerHTML = `
      <div class="card">
        <h3>Trade Journal</h3>
        <div class="journal-entries">
          ${journal.slice(0, 20).map((entry) => `
            <div class="journal-entry">
              <div class="journal-header">
                <span class="journal-ticker">${Formatters.escapeHtml(entry.ticker)}</span>
                <span class="journal-type ${entry.type === 'ENTRY' ? 'positive' : 'negative'}">${entry.type}</span>
                <span class="journal-date">${Formatters.date(entry.date)}</span>
              </div>
              <p class="journal-content">${Formatters.escapeHtml(entry.content)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  /**
   * Pre-fill form from current analysis
   */
  function prefillFromAnalysis(analysis) {
    if (!analysis) return;

    const prefill = {
      ticker: analysis.symbol || '',
      entryPrice: analysis.quote?.currentPrice || analysis.quote?.price || '',
      stopLoss: analysis.riskAssessment?.stopLoss || '',
      targetPrice: analysis.riskAssessment?.firstTarget || '',
      shares: analysis.riskAssessment?.positionSize?.shares || '',
      sepaCategory: analysis.sepa?.category?.category || '',
      signal: analysis.signal?.type || '',
    };

    renderForm(prefill);
  }

  return { renderForm, renderJournalList, prefillFromAnalysis };
})();
