import React, { useState, useEffect } from 'react';
import { X, Flame, BookOpen, Type, Star, Award, Smile } from 'lucide-react';
import { api } from '../services/api';
import { MOODS } from '../utils/markdown';

export default function StatsModal({ isOpen, onClose }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      api
        .getStats()
        .then((data) => setStats(data))
        .catch((err) => console.error('Failed to load stats:', err))
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '620px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--accent-light)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Award size={18} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Journal Insights & Analytics</h2>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Calculating your reflection stats...
            </div>
          ) : stats ? (
            <>
              {/* Stat Cards Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '1rem',
                }}
              >
                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1.1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f59e0b', marginBottom: '0.35rem' }}>
                    <Flame size={18} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Current Streak</span>
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{stats.currentStreak} <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-muted)' }}>days</span></div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Best: {stats.longestStreak} days</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1.1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent)', marginBottom: '0.35rem' }}>
                    <BookOpen size={18} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Total Entries</span>
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{stats.totalEntries}</div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>reflections logged</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1.1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981', marginBottom: '0.35rem' }}>
                    <Type size={18} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Words Written</span>
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{stats.totalWords.toLocaleString()}</div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>across all entries</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1.1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#fbbf24', marginBottom: '0.35rem' }}>
                    <Star size={18} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Favorites</span>
                  </div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{stats.favoriteCount}</div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>starred entries</span>
                </div>
              </div>

              {/* Mood breakdown */}
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Smile size={18} color="var(--accent)" /> Mood Distribution
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {MOODS.map((m) => {
                    const count = stats.moodCounts?.[m.id] || 0;
                    const percent = stats.totalEntries > 0 ? Math.round((count / stats.totalEntries) * 100) : 0;

                    return (
                      <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ width: '22px', textAlign: 'center', fontSize: '1rem' }}>{m.emoji}</span>
                        <span style={{ width: '90px', fontSize: '0.8125rem', fontWeight: 600 }}>{m.label}</span>

                        <div
                          style={{
                            flex: 1,
                            height: '10px',
                            background: 'var(--bg-tertiary)',
                            borderRadius: '999px',
                            overflow: 'hidden',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          <div
                            style={{
                              width: `${percent}%`,
                              height: '100%',
                              background: m.color,
                              borderRadius: '999px',
                              transition: 'width 0.4s ease',
                            }}
                          />
                        </div>

                        <span style={{ width: '45px', textAlign: 'right', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                          {count} ({percent}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <p style={{ color: 'var(--text-muted)' }}>No stats available.</p>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

