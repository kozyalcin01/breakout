const express = require('express');
const router = express.Router();
const alertService = require('../services/alert-service');

/**
 * @route   GET /api/alerts/stream
 * @desc    Establish SSE connection for real-time alerts
 * @access  Public
 */
router.get('/stream', (req, res) => {
  // Setup SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  // Tell client we reached end of message stream chunk
  res.write('\n');

  // Register client
  alertService.addClient(res);

  // Keep connection alive
  const keepAlive = setInterval(() => {
    res.write(': keep-alive\n\n');
  }, 30000); // 30 seconds

  // Handle client close
  req.on('close', () => {
    clearInterval(keepAlive);
  });
});

/**
 * @route   GET /api/alerts/watchlist
 * @desc    Get the current watchlist for alerts
 * @access  Public
 */
router.get('/watchlist', (req, res) => {
  res.json({
    success: true,
    data: alertService.getWatchlist()
  });
});

/**
 * @route   POST /api/alerts/watchlist/:symbol
 * @desc    Add a symbol to the alert watchlist
 * @access  Public
 */
router.post('/watchlist/:symbol', (req, res) => {
  const { symbol } = req.params;
  
  if (!symbol || symbol.length > 5) {
    return res.status(400).json({ success: false, error: 'Invalid symbol' });
  }

  const added = alertService.addToWatchlist(symbol);
  
  if (added) {
    res.json({ success: true, message: `Added ${symbol} to watchlist` });
  } else {
    res.status(400).json({ success: false, error: `${symbol} is already in the watchlist` });
  }
});

/**
 * @route   DELETE /api/alerts/watchlist/:symbol
 * @desc    Remove a symbol from the alert watchlist
 * @access  Public
 */
router.delete('/watchlist/:symbol', (req, res) => {
  const { symbol } = req.params;
  
  const removed = alertService.removeFromWatchlist(symbol);
  
  if (removed) {
    res.json({ success: true, message: `Removed ${symbol} from watchlist` });
  } else {
    res.status(404).json({ success: false, error: `${symbol} is not in the watchlist` });
  }
});

module.exports = router;
