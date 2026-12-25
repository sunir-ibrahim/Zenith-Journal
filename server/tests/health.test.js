import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setupMockPrisma } from './helpers/mockPrisma.js';

describe('Health & 404 routes', () => {
  let store;

  beforeEach(() => {
    store = setupMockPrisma(vi);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns ok and connected status when database responds', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(res.body.service).toBe('Journal API (Node.js & PostgreSQL)');
  });

  it('reports error database status when queryRaw throws', async () => {
    store.dbHealthy = false;
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toContain('error: Connection refused');
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('not found');
  });
});
