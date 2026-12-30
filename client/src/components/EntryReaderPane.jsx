import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Edit2,
  Trash2,
  Plus,
  BookOpen,
  Folder,
  Tag,
  Clock,
} from 'lucide-react';
import { getMoodInfo, renderMarkdown, extractFirstImage } from '../utils/markdown';

export default function EntryReaderPane({
  entry,
  onEdit,
  onDelete,
  onToggleFavorite,
  onNewEntry,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}) {
  if (!entry) {
    return (
      <div className="reader-pane reader-pane-empty">
        <div style={{ textAlign: 'center', maxWidth: '340px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '18px',
              background: 'var(--accent-light)',
              color: 'var(--accent)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <BookOpen size={26} />
          </div>
          <h2 className="entry-detail-title" style={{ fontSize: '1.45rem', marginBottom: '0.4rem' }}>
            Select an entry to read
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Choose a memory from the timeline or capture a new moment for today.
          </p>
          <button type="button" className="btn btn-primary" onClick={onNewEntry}>
            <Plus size={16} /> Write New Entry
          </button>
        </div>
      </div>
    );
  }

  const mood = getMoodInfo(entry.mood);
  const entryDate = new Date(entry.date);
  const dayNumber = entryDate.toLocaleDateString('en-US', { day: '2-digit' });
  const monthYear = entryDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const weekdayTime = entryDate.toLocaleDateString('en-US', { weekday: 'long' });
  const coverImage = extractFirstImage(entry.content);

  const wordCount = entry.content ? entry.content.trim().split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="reader-pane">
      {/* Top Action Strip */}
      <div className="reader-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div
            className="mood-badge"
            style={{
              background: mood.bg,
              color: mood.color,
              border: `1px solid ${mood.color}30`,
            }}
          >
            <span>{mood.emoji}</span>
            <span>{mood.label}</span>
          </div>

          {entry.category && (
            <span className="badge">
              <Folder size={12} /> {entry.category}
            </span>
          )}

          <span className="badge" style={{ background: 'transparent' }}>
            <Clock size={12} /> {wordCount} words · {readingTime} min read
          </span>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={onNewEntry}>
          <Plus size={15} /> New Entry
        </button>
      </div>

      {/* Scrollable Article Area */}
      <div className="reader-scroll">
        {coverImage && (
          <div className="reader-cover">
            <img src={coverImage} alt={entry.title} />
          </div>
        )}

        <div className="reader-article">
          {/* Journey-inspired Editorial Date Header */}
          <div className="reader-date-block">
            <span className="reader-day-num" style={{ color: mood.color }}>
              {dayNumber}
            </span>
            <div className="reader-date-meta">
              <span className="reader-month-year">
                {dayNumber} {monthYear}
              </span>
              <span className="reader-weekday">{weekdayTime}</span>
            </div>
          </div>

          <h1 className="entry-detail-title" style={{ marginBottom: '1.25rem' }}>
            {entry.title}
          </h1>

          <div
            className="markdown-preview reader-body"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(entry.content) }}
          />

          {Array.isArray(entry.tags) && entry.tags.length > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                flexWrap: 'wrap',
                marginTop: '2rem',
                paddingTop: '1.15rem',
                borderTop: '1px solid var(--border-color)',
              }}
            >
              <Tag size={14} style={{ color: 'var(--text-muted)' }} />
              {entry.tags.map((t) => (
                <span
                  key={t}
                  className="badge"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Floating Action Bar */}
      <div className="reader-bottom-bar">
        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={onPrev}
          disabled={!hasPrev}
          title="Newer Entry"
          aria-label="Newer Entry"
        >
          <ChevronLeft size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onToggleFavorite(entry.id)}
            title={entry.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
            aria-label="Toggle favorite"
            style={{ color: entry.isFavorite ? '#fbbf24' : 'var(--text-secondary)' }}
          >
            <Star size={17} fill={entry.isFavorite ? '#fbbf24' : 'none'} />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onEdit(entry)}
            title="Edit Entry"
            aria-label="Edit Entry"
          >
            <Edit2 size={16} />
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onDelete(entry.id)}
            title="Delete Entry"
            aria-label="Delete Entry"
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={16} />
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-icon btn-sm"
          onClick={onNext}
          disabled={!hasNext}
          title="Older Entry"
          aria-label="Older Entry"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
