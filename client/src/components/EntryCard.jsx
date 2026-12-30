import React from 'react';
import { Star, Trash2, Edit2 } from 'lucide-react';
import { getMoodInfo, stripMarkdown, extractFirstImage } from '../utils/markdown';

export default function EntryCard({
  entry,
  isSelected = false,
  compact = false,
  onSelect,
  onEdit,
  onDelete,
  onToggleFavorite,
}) {
  const mood = getMoodInfo(entry.mood);
  const entryDate = new Date(entry.date);
  const plainSnippet = stripMarkdown(entry.content);
  const thumbUrl = extractFirstImage(entry.content);

  const formattedDate = entryDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  if (compact) {
    return (
      <article
        className={`feed-entry-row ${isSelected ? 'is-selected' : ''}`}
        style={{ '--mood-color': mood.color }}
        onClick={() => onSelect(entry)}
      >
        <div className="feed-entry-main">
          <div className="feed-entry-meta">
            <span className="feed-mood-dot" title={mood.label}>
              {mood.emoji}
            </span>
            <span>{entry.category || 'Personal'}</span>
            {entry.isFavorite && (
              <Star size={12} fill="#fbbf24" color="#fbbf24" aria-label="Favorite" />
            )}
          </div>

          <h4 className="feed-entry-title">{entry.title}</h4>

          <p className="feed-entry-snippet">{plainSnippet || 'No additional notes'}</p>

          {Array.isArray(entry.tags) && entry.tags.length > 0 && (
            <div className="feed-entry-tags">
              {entry.tags.slice(0, 2).map((tag) => (
                <span key={tag} className="tag-pill">
                  #{tag}
                </span>
              ))}
              {entry.tags.length > 2 && (
                <span className="tag-pill">+{entry.tags.length - 2}</span>
              )}
            </div>
          )}
        </div>

        {thumbUrl && (
          <div className="feed-entry-thumb">
            <img src={thumbUrl} alt="" loading="lazy" />
          </div>
        )}
      </article>
    );
  }

  return (
    <article
      className={`entry-card entry-card-enter ${isSelected ? 'is-selected' : ''}`}
      style={{ '--mood-color': mood.color }}
      onClick={() => onSelect(entry)}
    >
      <div className="entry-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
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

          {entry.category && (
            <span className="badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
              {entry.category}
            </span>
          )}

          <span className="entry-card-meta">{formattedDate}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }} onClick={(e) => e.stopPropagation()}>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onToggleFavorite(entry.id)}
            title={entry.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
            style={{ color: entry.isFavorite ? '#fbbf24' : 'var(--text-muted)' }}
          >
            <Star size={15} fill={entry.isFavorite ? '#fbbf24' : 'none'} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onEdit(entry)}
            title="Edit Entry"
          >
            <Edit2 size={14} />
          </button>
          <button
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => onDelete(entry.id)}
            title="Delete Entry"
            style={{ color: 'var(--danger)' }}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <h3 className="entry-card-title">{entry.title}</h3>
      <p className="entry-card-snippet">{plainSnippet}</p>

      {Array.isArray(entry.tags) && entry.tags.length > 0 && (
        <div className="entry-card-tags">
          {entry.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="tag-pill">
              #{tag}
            </span>
          ))}
        </div>
      )}
    </article>
  );
}
