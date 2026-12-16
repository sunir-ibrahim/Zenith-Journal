import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { getMoodInfo } from '../utils/markdown';
import EntryCard from './EntryCard';

export default function CalendarView({
  entries,
  onSelectEntry,
  onEditEntry,
  onDeleteEntry,
  onToggleFavorite,
  onOpenNewEntryForDate,
}) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDayStr, setSelectedDayStr] = useState(() => new Date().toISOString().split('T')[0]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // First day of month index (0 = Sunday)
  const firstDayIndex = new Date(year, month, 1).getDay();
  // Number of days in current month
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Group entries by date string 'YYYY-MM-DD'
  const entriesByDate = {};
  entries.forEach((e) => {
    const dStr = new Date(e.date).toISOString().split('T')[0];
    if (!entriesByDate[dStr]) entriesByDate[dStr] = [];
    entriesByDate[dStr].push(e);
  });

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const setToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDayStr(today.toISOString().split('T')[0]);
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Filter entries for the selected day
  const selectedEntries = entriesByDate[selectedDayStr] || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Calendar Card */}
      <div className="sidebar-card calendar-card" style={{ padding: '1.5rem' }}>
        {/* Calendar Nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{monthName}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={setToday}>
              Today
            </button>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={prevMonth} title="Previous Month">
              <ChevronLeft size={18} />
            </button>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={nextMonth} title="Next Month">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Days of Week Header */}
        <div className="calendar-grid" style={{ marginBottom: '0.5rem' }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="calendar-day-header">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Days Grid */}
        <div className="calendar-grid">
          {/* Empty cells before first day */}
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty-${i}`} className="calendar-day-cell empty" />
          ))}

          {/* Actual days */}
          {Array.from({ length: totalDays }).map((_, i) => {
            const dayNum = i + 1;
            const dateObj = new Date(year, month, dayNum);
            const dateStr = dateObj.toISOString().split('T')[0];
            const isToday = dateStr === new Date().toISOString().split('T')[0];
            const isSelected = dateStr === selectedDayStr;
            const dayEntries = entriesByDate[dateStr] || [];
            const hasEntry = dayEntries.length > 0;

            return (
              <div
                key={dayNum}
                className={`calendar-day-cell ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${hasEntry ? 'has-entry' : ''}`}
                onClick={() => setSelectedDayStr(dateStr)}
              >
                <span>{dayNum}</span>
                {hasEntry && (
                  <div style={{ display: 'flex', gap: '2px', position: 'absolute', top: '4px', right: '4px' }}>
                    {dayEntries.slice(0, 2).map((e, idx) => {
                      const m = getMoodInfo(e.mood);
                      return (
                        <span key={idx} style={{ fontSize: '0.7rem' }}>
                          {m.emoji}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day View */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>
              Entries for {new Date(selectedDayStr).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </h3>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              {selectedEntries.length} {selectedEntries.length === 1 ? 'reflection logged' : 'reflections logged'}
            </p>
          </div>

          <button
            className="btn btn-primary btn-sm"
            onClick={() => onOpenNewEntryForDate(selectedDayStr)}
          >
            <Plus size={15} /> Write for this day
          </button>
        </div>

        {selectedEntries.length > 0 ? (
          <div className="entries-grid">
            {selectedEntries.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                onSelect={onSelectEntry}
                onEdit={onEditEntry}
                onDelete={onDeleteEntry}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div
            style={{
              padding: '2.5rem',
              textAlign: 'center',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-lg)',
              border: '1px dashed var(--border-color)',
            }}
          >
            <CalendarIcon size={32} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem', opacity: 0.5 }} />
            <h4 style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>No entries for this date</h4>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Capture memories, achievements, or lessons from this day.
            </p>
            <button
              className="btn btn-secondary btn-sm"
              style={{ marginTop: '1rem' }}
              onClick={() => onOpenNewEntryForDate(selectedDayStr)}
            >
              <Plus size={14} /> Add Entry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

