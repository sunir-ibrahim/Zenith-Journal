const express = require('express');
const router = express.Router();
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');

// All entry routes require authentication
router.use(authMiddleware);

// GET /api/entries - Search, filter, and paginate entries
router.get('/', async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      search,
      mood,
      tag,
      category,
      favorite,
      startDate,
      endDate,
      sortBy = 'date',
      order = 'desc',
    } = req.query;

    const where = {
      userId,
    };

    // Text search in title or content
    if (search && search.trim()) {
      where.OR = [
        { title: { contains: search.trim(), mode: 'insensitive' } },
        { content: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    // Mood filter
    if (mood && mood !== 'all') {
      where.mood = mood;
    }

    // Category filter
    if (category && category !== 'all') {
      where.category = category;
    }

    // Tag filter
    if (tag && tag !== 'all') {
      where.tags = {
        has: tag,
      };
    }

    // Favorite filter
    if (favorite === 'true') {
      where.isFavorite = true;
    }

    // Date range filter
    if (startDate || endDate) {
      where.date = {};
      if (startDate) {
        where.date.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.date.lte = end;
      }
    }

    const ALLOWED_SORT_FIELDS = ['date', 'createdAt', 'updatedAt', 'title'];
    const safeSortBy = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'date';

    const entries = await prisma.entry.findMany({
      where,
      orderBy: {
        [safeSortBy]: order === 'asc' ? 'asc' : 'desc',
      },
    });

    res.json({ entries, count: entries.length });
  } catch (error) {
    console.error('Fetch entries error:', error);
    res.status(500).json({ error: 'Failed to fetch journal entries.' });
  }
});

// GET /api/entries/calendar/days - Get entry dates for calendar marking
router.get('/calendar/days', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { year, month } = req.query; // month is 1-12

    let dateFilter = {};
    if (year && month) {
      const y = parseInt(year);
      const m = parseInt(month) - 1;
      const start = new Date(y, m, 1);
      const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
      dateFilter = {
        gte: start,
        lte: end,
      };
    }

    const entries = await prisma.entry.findMany({
      where: {
        userId,
        ...(dateFilter.gte ? { date: dateFilter } : {}),
      },
      select: {
        id: true,
        date: true,
        mood: true,
        title: true,
      },
    });

    res.json({ entries });
  } catch (error) {
    console.error('Calendar days error:', error);
    res.status(500).json({ error: 'Failed to fetch calendar data.' });
  }
});

// GET /api/entries/meta/tags - Unique tags & categories for this user
router.get('/meta/tags', async (req, res) => {
  try {
    const userId = req.user.userId;
    const entries = await prisma.entry.findMany({
      where: { userId },
      select: { tags: true, category: true, mood: true },
    });

    const tagsSet = new Set();
    const categoriesSet = new Set();
    const moodsSet = new Set();

    entries.forEach((e) => {
      if (Array.isArray(e.tags)) {
        e.tags.forEach((t) => tagsSet.add(t));
      }
      if (e.category) categoriesSet.add(e.category);
      if (e.mood) moodsSet.add(e.mood);
    });

    res.json({
      tags: Array.from(tagsSet).sort(),
      categories: Array.from(categoriesSet).sort(),
      moods: Array.from(moodsSet),
    });
  } catch (error) {
    console.error('Fetch meta tags error:', error);
    res.status(500).json({ error: 'Failed to fetch tags and categories.' });
  }
});

// GET /api/entries/:id - Get single entry
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const entry = await prisma.entry.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!entry) {
      return res.status(404).json({ error: 'Entry not found.' });
    }

    res.json({ entry });
  } catch (error) {
    console.error('Fetch single entry error:', error);
    res.status(500).json({ error: 'Failed to fetch entry.' });
  }
});

// POST /api/entries - Create new entry
router.post('/', async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, content, mood = 'neutral', tags = [], category = 'General', isFavorite = false, date } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Journal title is required.' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Journal content is required.' });
    }

    // Clean tags array
    const cleanedTags = Array.isArray(tags)
      ? tags.map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean)
      : [];

    const entryDate = date ? new Date(date) : new Date();

    const entry = await prisma.entry.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        mood: mood || 'neutral',
        tags: cleanedTags,
        category: category.trim() || 'General',
        isFavorite: Boolean(isFavorite),
        date: entryDate,
        userId,
      },
    });

    res.status(201).json({ message: 'Entry created successfully', entry });
  } catch (error) {
    console.error('Create entry error:', error);
    res.status(500).json({ error: 'Failed to create entry.' });
  }
});

// PUT /api/entries/:id - Update entry
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;
    const { title, content, mood, tags, category, isFavorite, date } = req.body;

    // Check ownership
    const existing = await prisma.entry.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Entry not found.' });
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title.trim();
    if (content !== undefined) updateData.content = content.trim();
    if (mood !== undefined) updateData.mood = mood;
    if (category !== undefined) updateData.category = category.trim();
    if (isFavorite !== undefined) updateData.isFavorite = Boolean(isFavorite);
    if (date !== undefined) updateData.date = new Date(date);
    if (tags !== undefined && Array.isArray(tags)) {
      updateData.tags = tags.map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
    }

    const updatedEntry = await prisma.entry.update({
      where: { id },
      data: updateData,
    });

    res.json({ message: 'Entry updated successfully', entry: updatedEntry });
  } catch (error) {
    console.error('Update entry error:', error);
    res.status(500).json({ error: 'Failed to update entry.' });
  }
});

// PATCH /api/entries/:id/favorite - Toggle favorite
router.patch('/:id/favorite', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const existing = await prisma.entry.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Entry not found.' });
    }

    const updated = await prisma.entry.update({
      where: { id },
      data: { isFavorite: !existing.isFavorite },
    });

    res.json({ message: 'Favorite status updated', isFavorite: updated.isFavorite });
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({ error: 'Failed to toggle favorite.' });
  }
});

// DELETE /api/entries/:id - Delete entry
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const existing = await prisma.entry.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Entry not found.' });
    }

    await prisma.entry.delete({
      where: { id },
    });

    res.json({ message: 'Entry deleted successfully' });
  } catch (error) {
    console.error('Delete entry error:', error);
    res.status(500).json({ error: 'Failed to delete entry.' });
  }
});

module.exports = router;
