import React from 'react';
import { X, Calendar, Star, Edit2, Trash2, Tag, Folder } from 'lucide-react';
import { getMoodInfo, renderMarkdown } from '../utils/markdown';

export default function EntryDetailModal({ entry, onClose, onEdit, onDelete, onToggleFavorite }) {
  if (!entry) return null;

  const mood = getMoodInfo(entry.mood);
  const entryDate = new Date(entry.date);
  const formattedDate = entryDate.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const wordCount = entry.content ? entry.content.trim().split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.ceil(wordCount / 200);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '780px', maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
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
              <span className="badge" style={{ background: 'var(--bg-tertiary)' }}>
                <Folder size={12} /> {entry.category}
              </span>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
              <Calendar size={13} />
              <span>{formattedDate}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => onToggleFavorite(entry.id)}
              style={{ color: entry.isFavorite ? '#fbbf24' : 'var(--text-muted)' }}
            >
              <Star size={18} fill={entry.isFavorite ? '#fbbf24' : 'none'} />
            </button>
            <button
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => {
                onClose();
                onEdit(entry);
              }}
              title="Edit"
            >
              <Edit2 size={16} />
            </button>
            <button
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => onDelete(entry.id)}
              style={{ color: 'var(--danger)' }}
              title="Delete"
            >
              <Trash2 size={16} />
            </button>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3 }}>
            {entry.title}
          </h1>

          {/* Formatted Markdown Content */}
          <div
            className="markdown-preview"
            style={{ fontSize: '1.05rem', lineHeight: '1.8', color: 'var(--text-secondary)' }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(entry.content) }}
          />

          {/* Tags */}
          {Array.isArray(entry.tags) && entry.tags.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
              <Tag size={14} style={{ color: 'var(--text-muted)' }} />
              {entry.tags.map((t) => (
                <span key={t} className="badge" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', display: 'flex', gap: '1rem' }}>
            <span>{wordCount} words</span>
            <span>~{readingTime} min read</span>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

