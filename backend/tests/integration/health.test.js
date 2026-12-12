import request from 'supertest';
import app from '../../src/app.js';
import { setupTestDb, teardownTestDb } from '../setup/testDb.js';

describe('Health Check API', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('GET /api/health returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });

  it('returns standardized 404 envelope for unknown routes', async () => {
    const res = await request(app).get('/api/non-existent-endpoint');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  it('allows CORS requests from both localhost:5173 and 127.0.0.1:5173 and blocks unknown origins', async () => {
    const localhostRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(localhostRes.status).toBe(200);
    expect(localhostRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const loopbackRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://127.0.0.1:5173');
    expect(loopbackRes.status).toBe(200);
    expect(loopbackRes.headers['access-control-allow-origin']).toBe('http://127.0.0.1:5173');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://malicious.example.com');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.code).toBe('FORBIDDEN');
  });
});
