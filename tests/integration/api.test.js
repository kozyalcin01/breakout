/**
 * Integration tests for API endpoints
 * Tests validation, error handling, and response format
 */

const request = require('supertest');
const app = require('../../backend/server');

afterAll((done) => {
  // Close the server to allow Jest to exit cleanly
  if (app.server) {
    app.server.close(done);
  } else {
    done();
  }
});

describe('API Endpoints', () => {
  describe('GET /health', () => {
    test('returns healthy status', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('uptime');
    });
  });

  describe('GET /api', () => {
    test('returns API info with endpoints', async () => {
      const res = await request(app).get('/api');
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('SEPA Trading Tool API');
      expect(res.body).toHaveProperty('endpoints');
    });
  });

  describe('Ticker Validation', () => {
    test('rejects invalid ticker with special characters', async () => {
      const res = await request(app).get('/api/stock/<script>/quote');
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_TICKER');
    });

    test('rejects ticker longer than 5 characters', async () => {
      const res = await request(app).get('/api/stock/TOOLONG/quote');
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_TICKER');
    });

    test('rejects empty ticker', async () => {
      const res = await request(app).get('/api/stock/ /quote');
      expect(res.status).toBe(400);
    });
  });

  describe('Query Parameter Validation', () => {
    test('rejects negative days parameter', async () => {
      const res = await request(app).get('/api/stock/AAPL/history?days=-1');
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_PARAM');
    });

    test('rejects days exceeding 5000', async () => {
      const res = await request(app).get('/api/stock/AAPL/history?days=10000');
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_PARAM');
    });

    test('rejects limit exceeding 500', async () => {
      const res = await request(app).get('/api/stock/AAPL/history?limit=1000');
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_PARAM');
    });
  });

  describe('404 Handler', () => {
    test('returns 404 for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Not Found');
    });
  });
});

describe('Security Headers', () => {
  test('includes helmet security headers', async () => {
    const res = await request(app).get('/health');
    expect(res.headers).toHaveProperty('x-content-type-options');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers).toHaveProperty('x-frame-options');
  });
});
