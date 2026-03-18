/**
 * Number and Date Formatting Utilities
 */

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} str - Raw string
 * @returns {string} Escaped string safe for innerHTML
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  const s = String(str);
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return s.replace(/[&<>"']/g, (c) => map[c]);
}

const Formatters = {
  /**
   * Format number as currency
   */
  currency: (value) => {
    if (!value) return '$0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  },

  /**
   * Format number with decimals
   */
  decimal: (value, places = 2) => {
    if (!value && value !== 0) return '-';
    return parseFloat(value).toFixed(places);
  },

  /**
   * Format percentage
   */
  percent: (value, places = 2) => {
    if (!value && value !== 0) return '-';
    return `${parseFloat(value).toFixed(places)}%`;
  },

  /**
   * Format large numbers (1000 -> 1K)
   */
  shortNumber: (value) => {
    if (!value) return '0';
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toString();
  },

  /**
   * Format date
   */
  date: (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  },

  /**
   * Format time
   */
  time: (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  },
};
