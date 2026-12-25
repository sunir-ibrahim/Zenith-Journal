import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setupMockPrisma } from './helpers/mockPrisma.js';

async function registerUser(email = 'stats@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Stats User', email, password: 'password123' });
  return res.body.token;
}

describe('Stats routes (/api/stats)', () => {
  beforeEach(() => {
    setupMockPrisma(vi);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(401);
  });

  it('returns zeroed stats when user has no entries', async () => {
    const token = await registerUser();
    const res = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      totalEntries: 0,
      favoriteCount: 0,
      totalWords: 0,
      currentStreak: 0,
      longestStreak: 0,
      moodCounts: {},
    });
  });

  it('calculates streaks, word counts, favorites, and mood counts accurately', async () => {
    const token = await registerUser();

    const day = (offsetDays) => {
      const d = new Date(Date.now() - offsetDays * 86400000);
      return d.toISOString();
    };

    const entriesToCreate = [
      { title: 'Today', content: 'One two three', mood: 'great', isFavorite: true, date: day(0) },
      { title: 'Yesterday', content: 'Four five', mood: 'good', isFavorite: false, date: day(1) },
      { title: 'Older 1', content: 'Six', mood: 'good', isFavorite: false, date: day(5) },
      { title: 'Older 2', content: 'Seven eight', mood: 'calm', isFavorite: true, date: day(6) },
      { title: 'Older 3', content: 'Nine', mood: 'calm', isFavorite: false, date: day(7) },
    ];

    for (const entry of entriesToCreate) {
      await request(app)
        .post('/api/entries')
        .set('Authorization', `Bearer ${token}`)
        .send(entry);
    }

    const res = await request(app)
      .get('/api/stats')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.totalEntries).toBe(5);
    expect(res.body.favoriteCount).toBe(2);
    expect(res.body.totalWords).toBe(9);
    expect(res.body.currentStreak).toBe(2);
    expect(res.body.longestStreak).toBe(3);
    expect(res.body.moodCounts).toEqual({
      great: 1,
      good: 2,
      calm: 2,
    });
  });
});
