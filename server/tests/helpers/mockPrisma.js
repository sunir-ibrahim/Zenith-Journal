const prisma = require('../../src/prisma');

function pickSelect(row, select) {
  if (!select) return { ...row };
  const out = {};
  for (const [key, val] of Object.entries(select)) {
    if (val === true) {
      out[key] = row[key];
    }
  }
  return out;
}

function matchesEntryWhere(entry, where = {}) {
  if (where.userId && entry.userId !== where.userId) return false;
  if (where.id && entry.id !== where.id) return false;
  if (where.mood && entry.mood !== where.mood) return false;
  if (where.category && entry.category !== where.category) return false;
  if (where.isFavorite !== undefined && entry.isFavorite !== where.isFavorite) return false;
  if (where.tags?.has && !entry.tags.includes(where.tags.has)) return false;

  if (where.OR) {
    const matchedOr = where.OR.some((clause) => {
      if (clause.title?.contains) {
        const needle = clause.title.contains.toLowerCase();
        return entry.title.toLowerCase().includes(needle);
      }
      if (clause.content?.contains) {
        const needle = clause.content.contains.toLowerCase();
        return entry.content.toLowerCase().includes(needle);
      }
      return false;
    });
    if (!matchedOr) return false;
  }

  if (where.date) {
    const entryTime = new Date(entry.date).getTime();
    if (where.date.gte && entryTime < new Date(where.date.gte).getTime()) return false;
    if (where.date.lte && entryTime > new Date(where.date.lte).getTime()) return false;
  }

  return true;
}

function setupMockPrisma(vi) {
  const store = {
    users: [],
    entries: [],
    dbHealthy: true,
    nextUserId: 1,
    nextEntryId: 1,
  };

  vi.spyOn(prisma, '$queryRaw').mockImplementation(async () => {
    if (!store.dbHealthy) {
      throw new Error('Connection refused');
    }
    return [{ '?column?': 1 }];
  });

  vi.spyOn(prisma.user, 'findUnique').mockImplementation(async ({ where, select } = {}) => {
    const user = store.users.find(
      (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
    );
    if (!user) return null;
    const result = pickSelect(user, select);
    if (select?._count?.select?.entries) {
      result._count = {
        entries: store.entries.filter((e) => e.userId === user.id).length,
      };
    }
    return result;
  });

  vi.spyOn(prisma.user, 'create').mockImplementation(async ({ data, select } = {}) => {
    const now = new Date();
    const user = {
      id: `user_${store.nextUserId++}`,
      email: data.email,
      password: data.password,
      name: data.name,
      avatar: data.avatar ?? null,
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(user);
    return pickSelect(user, select);
  });

  vi.spyOn(prisma.entry, 'findMany').mockImplementation(async ({ where, orderBy, select } = {}) => {
    let rows = store.entries.filter((e) => matchesEntryWhere(e, where));

    if (orderBy) {
      const [field, dir] = Object.entries(orderBy)[0];
      rows = [...rows].sort((a, b) => {
        const av = a[field] instanceof Date ? a[field].getTime() : String(a[field]);
        const bv = b[field] instanceof Date ? b[field].getTime() : String(b[field]);
        if (av < bv) return dir === 'asc' ? -1 : 1;
        if (av > bv) return dir === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return rows.map((r) => pickSelect(r, select));
  });

  vi.spyOn(prisma.entry, 'findFirst').mockImplementation(async ({ where, select } = {}) => {
    const found = store.entries.find((e) => matchesEntryWhere(e, where));
    return found ? pickSelect(found, select) : null;
  });

  vi.spyOn(prisma.entry, 'create').mockImplementation(async ({ data } = {}) => {
    const now = new Date();
    const entry = {
      id: `entry_${store.nextEntryId++}`,
      title: data.title,
      content: data.content,
      mood: data.mood ?? 'neutral',
      tags: Array.isArray(data.tags) ? [...data.tags] : [],
      category: data.category ?? 'General',
      isFavorite: Boolean(data.isFavorite),
      date: data.date ? new Date(data.date) : now,
      createdAt: now,
      updatedAt: now,
      userId: data.userId,
    };
    store.entries.push(entry);
    return { ...entry };
  });

  vi.spyOn(prisma.entry, 'update').mockImplementation(async ({ where, data } = {}) => {
    const idx = store.entries.findIndex((e) => e.id === where.id);
    if (idx === -1) {
      throw new Error('Record not found');
    }
    const updated = {
      ...store.entries[idx],
      ...data,
      updatedAt: new Date(),
    };
    store.entries[idx] = updated;
    return { ...updated };
  });

  vi.spyOn(prisma.entry, 'delete').mockImplementation(async ({ where } = {}) => {
    const idx = store.entries.findIndex((e) => e.id === where.id);
    if (idx === -1) {
      throw new Error('Record not found');
    }
    const [removed] = store.entries.splice(idx, 1);
    return removed;
  });

  return store;
}

module.exports = { setupMockPrisma };
