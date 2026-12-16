import React from 'react';
import { Star, Calendar, Trash2, Edit2, ArrowRight } from 'lucide-react';
import { getMoodInfo } from '../utils/markdown';

export default function EntryCard({ entry, onSelect, onEdit, onDelete, onToggleFavorite }) {
  const mood = getMoodInfo(entry.mood);
  const entryDate = new Date(entry.date);

  const formattedDate = entryDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article className="entry-card" onClick={() => onSelect(entry)}>
      <div className="entry-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {/* Mood Badge */}
          <div
            className="mood-badge"
            style={{
              background: mood.bg,
              color: mood.color,
              border: `1px solid ${mood.color}25`,
            }}
          >
            <span>{mood.emoji}</span>
            <span>{mood.label}</span>
          </div>

          {/* Category */}
          {entry.category && (
            <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
              {entry.category}
            </span>
          )}

          {/* Date */}
          <div className="entry-card-meta">
            <Calendar size={13} />
            <span>{formattedDate}</span>
          </div>
        </div>

        {/* Favorite & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }} onClick={(e) => e.stopPropagation()}>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onToggleFavorite(entry.id)}
            title={entry.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
            style={{ color: entry.isFavorite ? '#fbbf24' : 'var(--text-muted)' }}
          >
            <Star size={16} fill={entry.isFavorite ? '#fbbf24' : 'none'} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onEdit(entry)}
            title="Edit Entry"
          >
            <Edit2 size={15} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onDelete(entry.id)}
            title="Delete Entry"
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {/* Title */}
      <h3 className="entry-card-title">{entry.title}</h3>

      {/* Snippet */}
      <p className="entry-card-snippet">{entry.content}</p>

      {/* Tags & Read more */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '0.5rem' }}>
        <div className="entry-card-tags">
          {Array.isArray(entry.tags) &&
            entry.tags.slice(0, 4).map((tag) => (
              <span key={tag} className="tag-pill">
                #{tag}
              </span>
            ))}
          {Array.isArray(entry.tags) && entry.tags.length > 4 && (
            <span className="tag-pill" style={{ opacity: 0.7 }}>
              +{entry.tags.length - 4} more
            </span>
          )}
        </div>

        <span
          style={{
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.2rem',
          }}
        >
          Read <ArrowRight size={13} />
        </span>
      </div>
    </article>
  );
}

