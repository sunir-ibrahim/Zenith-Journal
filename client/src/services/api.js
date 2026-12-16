const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getHeaders() {
  const headers = {
    'Content-Type': 'application/json',
  };
  const token = localStorage.getItem('journal_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errorMsg = data.error || data.message || `Request failed (${res.status})`;
    throw new Error(errorMsg);
  }
  return data;
}

export const api = {
  // Auth
  async register(name, email, password) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    return handleResponse(res);
  },

  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // Entries
  async getEntries(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        query.append(key, val);
      }
    });
    const res = await fetch(`${API_BASE}/entries?${query.toString()}`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async getEntry(id) {
    const res = await fetch(`${API_BASE}/entries/${id}`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async createEntry(data) {
    const res = await fetch(`${API_BASE}/entries`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async updateEntry(id, data) {
    const res = await fetch(`${API_BASE}/entries/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(res);
  },

  async deleteEntry(id) {
    const res = await fetch(`${API_BASE}/entries/${id}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async toggleFavorite(id) {
    const res = await fetch(`${API_BASE}/entries/${id}/favorite`, {
      method: 'PATCH',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async getCalendarDays(year, month) {
    const res = await fetch(`${API_BASE}/entries/calendar/days?year=${year}&month=${month}`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  async getMetaTags() {
    const res = await fetch(`${API_BASE}/entries/meta/tags`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // Stats
  async getStats() {
    const res = await fetch(`${API_BASE}/stats`, {
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  // Health
  async checkHealth() {
    const res = await fetch(`${API_BASE}/health`);
    return handleResponse(res);
  },
};

