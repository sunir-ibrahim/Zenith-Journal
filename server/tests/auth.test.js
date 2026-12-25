import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setupMockPrisma } from './helpers/mockPrisma.js';

describe('Auth routes (/api/auth)', () => {
  let store;

  beforeEach(() => {
    store = setupMockPrisma(vi);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects registration with missing fields or short password', async () => {
    const missingRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'a@b.com' });
    expect(missingRes.status).toBe(400);

    const shortPwRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@example.com', password: '123' });
    expect(shortPwRes.status).toBe(400);
    expect(shortPwRes.body.error).toContain('6 characters');
  });

  it('registers a user, hashes password, and prevents duplicate emails', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada Lovelace', email: '  ADA@Example.com ', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('ada@example.com');
    expect(res.body.user.password).toBeUndefined();
    expect(store.users[0].password).not.toBe('password123');

    const dupRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada 2', email: 'ada@example.com', password: 'password123' });
    expect(dupRes.status).toBe(409);
  });

  it('logs in with valid credentials and rejects invalid password', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123' });

    const badRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ada@example.com', password: 'wrongpassword' });
    expect(badRes.status).toBe(401);

    const okRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ADA@example.com', password: 'password123' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();
    expect(okRes.body.user.password).toBeUndefined();
  });

  it('protects /api/auth/me and returns user profile for valid JWT', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');
    expect(invalidRes.status).toBe(401);

    const regRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ada@example.com', password: 'password123' });

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('ada@example.com');
    expect(meRes.body.user._count.entries).toBe(0);
  });
});
