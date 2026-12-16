const express = require('express');
const router = express.Router();
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// GET /api/stats - Analytics, streaks, and mood breakdown
router.get('/', async (req, res) => {
  try {
    const userId = req.user.userId;

    const entries = await prisma.entry.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      select: {
        id: true,
        date: true,
        mood: true,
        content: true,
        isFavorite: true,
      },
    });

    const totalEntries = entries.length;
    const favoriteCount = entries.filter((e) => e.isFavorite).length;

    // Total words calculation
    const totalWords = entries.reduce((acc, curr) => {
      const words = curr.content ? curr.content.trim().split(/\s+/).filter(Boolean).length : 0;
      return acc + words;
    }, 0);

    // Mood distribution
    const moodCounts = {};
    entries.forEach((e) => {
      const m = e.mood || 'neutral';
      moodCounts[m] = (moodCounts[m] || 0) + 1;
    });

    // Streak calculation (consecutive days with an entry)
    let currentStreak = 0;
    let longestStreak = 0;

    if (entries.length > 0) {
      // Group unique date strings YYYY-MM-DD
      const dateSet = new Set(
        entries.map((e) => new Date(e.date).toISOString().split('T')[0])
      );
      const sortedDates = Array.from(dateSet).sort().reverse();

      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

      // Check if active today or yesterday
      if (sortedDates.includes(today) || sortedDates.includes(yesterday)) {
        let checkDate = sortedDates.includes(today) ? new Date(today) : new Date(yesterday);
        while (true) {
          const dateStr = checkDate.toISOString().split('T')[0];
          if (dateSet.has(dateStr)) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }

      // Calculate longest streak
      const ascDates = Array.from(dateSet).sort();
      let tempStreak = 0;
      let prevDate = null;

      for (const dStr of ascDates) {
        const curDate = new Date(dStr);
        if (prevDate) {
          const diffDays = Math.round((curDate - prevDate) / (1000 * 60 * 60 * 24));
          if (diffDays === 1) {
            tempStreak++;
          } else if (diffDays > 1) {
            tempStreak = 1;
          }
        } else {
          tempStreak = 1;
        }
        if (tempStreak > longestStreak) {
          longestStreak = tempStreak;
        }
        prevDate = curDate;
      }
    }

    res.json({
      totalEntries,
      favoriteCount,
      totalWords,
      currentStreak,
      longestStreak,
      moodCounts,
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to calculate stats.' });
  }
});

module.exports = router;
