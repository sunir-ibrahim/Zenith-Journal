import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { setupMockPrisma } from './helpers/mockPrisma.js';

async function createUserAndToken(name, email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'password123' });
  return res.body.token;
}

describe('Entries routes (/api/entries)', () => {
  beforeEach(() => {
    setupMockPrisma(vi);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires authentication for all entry endpoints', async () => {
    const res = await request(app).get('/api/entries');
    expect(res.status).toBe(401);
  });

  it('validates title and content when creating an entry', async () => {
    const token = await createUserAndToken('User A', 'a@example.com');

    const noTitle = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '  ', content: 'Body' });
    expect(noTitle.status).toBe(400);

    const noContent = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Title', content: '' });
    expect(noContent.status).toBe(400);
  });

  it('creates, filters, updates, toggles favorite, and deletes entries scoped by user', async () => {
    const tokenA = await createUserAndToken('User A', 'a@example.com');
    const tokenB = await createUserAndToken('User B', 'b@example.com');

    const createRes = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Morning Walk',
        content: 'Walked by the lake and felt calm.',
        mood: 'calm',
        category: 'Health',
        tags: ['#Mindfulness', ' Morning ', ''],
        date: '2026-12-20T10:00:00.000Z',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.entry.tags).toEqual(['mindfulness', 'morning']);
    const entryId = createRes.body.entry.id;

    await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'Project Launch',
        content: 'Shipped new release.',
        mood: 'great',
        category: 'Work',
        tags: ['work'],
        date: '2026-12-21T10:00:00.000Z',
      });

    // User B cannot see or mutate User A's entry
    const listB = await request(app)
      .get('/api/entries')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.count).toBe(0);

    const getOther = await request(app)
      .get(`/api/entries/${entryId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getOther.status).toBe(404);

    const delOther = await request(app)
      .delete(`/api/entries/${entryId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delOther.status).toBe(404);

    // Search, mood, tag, and unknown sortBy fallback
    const filtered = await request(app)
      .get('/api/entries?search=lake&mood=calm&tag=mindfulness&sortBy=invalidField')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.count).toBe(1);
    expect(filtered.body.entries[0].title).toBe('Morning Walk');

    // Toggle favorite
    const favRes = await request(app)
      .patch(`/api/entries/${entryId}/favorite`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(favRes.status).toBe(200);
    expect(favRes.body.isFavorite).toBe(true);

    // Update entry
    const updateRes = await request(app)
      .put(`/api/entries/${entryId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Evening Walk', tags: ['#Evening'] });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.entry.title).toBe('Evening Walk');
    expect(updateRes.body.entry.tags).toEqual(['evening']);

    // Meta tags & calendar days
    const metaRes = await request(app)
      .get('/api/entries/meta/tags')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(metaRes.status).toBe(200);
    expect(metaRes.body.tags).toEqual(['evening', 'work']);
    expect(metaRes.body.categories).toEqual(['Health', 'Work']);

    const calRes = await request(app)
      .get('/api/entries/calendar/days?year=2026&month=12')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(calRes.status).toBe(200);
    expect(calRes.body.entries).toHaveLength(2);

    // Delete entry
    const delRes = await request(app)
      .delete(`/api/entries/${entryId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delRes.status).toBe(200);
  });
});
