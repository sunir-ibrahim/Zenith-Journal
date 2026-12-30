import React, { useState, useEffect, useMemo } from 'react';
import { X, Flame, BookOpen, Type, Star, Award, Smile, Activity } from 'lucide-react';
import { api } from '../services/api';
import { MOODS } from '../utils/markdown';

export default function StatsModal({ isOpen, onClose, entries = [] }) {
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

  // Build 12-week (84-day) activity heatmap columns
  const heatmapWeeks = useMemo(() => {
    const countsByDay = {};
    entries.forEach((e) => {
      const key = new Date(e.date).toISOString().split('T')[0];
      countsByDay[key] = (countsByDay[key] || 0) + 1;
    });

    const today = new Date();
    const totalDays = 84;
    const weeks = [];
    let currentWeek = [];

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const count = countsByDay[dateStr] || 0;
      currentWeek.push({
        dateStr,
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count,
      });
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) weeks.push(currentWeek);
    return weeks;
  }, [entries]);

  // Build conic-gradient string for the mood donut chart
  const moodConic = useMemo(() => {
    if (!stats || !stats.totalEntries) return 'var(--bg-tertiary)';
    let acc = 0;
    const stops = [];
    MOODS.forEach((m) => {
      const count = stats.moodCounts?.[m.id] || 0;
      if (count > 0) {
        const pct = (count / stats.totalEntries) * 100;
        const start = acc.toFixed(2);
        acc += pct;
        const end = acc.toFixed(2);
        stops.push(`${m.color} ${start}% ${end}%`);
      }
    });
    return stops.length > 0 ? `conic-gradient(${stops.join(', ')})` : 'var(--bg-tertiary)';
  }, [stats]);

  if (!isOpen) return null;

  const getHeatColor = (count) => {
    if (count === 0) return 'var(--bg-tertiary)';
    if (count === 1) return 'rgba(99, 102, 241, 0.35)';
    if (count === 2) return 'rgba(99, 102, 241, 0.68)';
    return 'var(--accent)';
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '660px' }}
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
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Journal Insights & Analytics</h2>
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
                  gap: '0.85rem',
                }}
              >
                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f59e0b', marginBottom: '0.35rem' }}>
                    <Flame size={17} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Current Streak</span>
                  </div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>
                    {stats.currentStreak}{' '}
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>days</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Best: {stats.longestStreak} days</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--accent)', marginBottom: '0.35rem' }}>
                    <BookOpen size={17} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Total Entries</span>
                  </div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{stats.totalEntries}</div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>reflections logged</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981', marginBottom: '0.35rem' }}>
                    <Type size={17} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Words Written</span>
                  </div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{stats.totalWords.toLocaleString()}</div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>across all entries</span>
                </div>

                <div
                  style={{
                    background: 'var(--bg-tertiary)',
                    padding: '1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#fbbf24', marginBottom: '0.35rem' }}>
                    <Star size={17} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Favorites</span>
                  </div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800 }}>{stats.favoriteCount}</div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>starred entries</span>
                </div>
              </div>

              {/* 12-Week Writing Activity Heatmap */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Activity size={17} color="var(--accent)" /> 12-Week Writing Activity
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    <span>Less</span>
                    {[0, 1, 2, 3].map((lvl) => (
                      <span
                        key={lvl}
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '2px',
                          background: getHeatColor(lvl),
                          border: '1px solid var(--border-color)',
                        }}
                      />
                    ))}
                    <span>More</span>
                  </div>
                </div>

                <div className="heatmap-grid">
                  {heatmapWeeks.map((week, wIdx) => (
                    <div key={wIdx} className="heatmap-week">
                      {week.map((day) => (
                        <div
                          key={day.dateStr}
                          className="heatmap-cell"
                          style={{ background: getHeatColor(day.count) }}
                          title={`${day.label}: ${day.count} ${day.count === 1 ? 'entry' : 'entries'}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Mood Distribution + Donut */}
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Smile size={17} color="var(--accent)" /> Mood Distribution
                </h3>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                  {/* Visual Conic Donut */}
                  <div className="mood-donut" style={{ background: moodConic }} aria-hidden="true">
                    <div className="mood-donut-center">
                      <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>{stats.totalEntries}</div>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>entries</div>
                    </div>
                  </div>

                  {/* Accessible Breakdown Bars */}
                  <div style={{ flex: 1, minWidth: '220px', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {MOODS.map((m) => {
                      const count = stats.moodCounts?.[m.id] || 0;
                      const percent = stats.totalEntries > 0 ? Math.round((count / stats.totalEntries) * 100) : 0;

                      return (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <span style={{ width: '20px', textAlign: 'center', fontSize: '0.95rem' }}>{m.emoji}</span>
                          <span style={{ width: '80px', fontSize: '0.8rem', fontWeight: 600 }}>{m.label}</span>

                          <div
                            style={{
                              flex: 1,
                              height: '9px',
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
                                transition: 'width 0.35s var(--ease-out)',
                              }}
                            />
                          </div>

                          <span style={{ width: '52px', textAlign: 'right', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {count} ({percent}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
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
