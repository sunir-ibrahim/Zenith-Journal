import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  List,
  Code,
  Minus,
  Star,
  Calendar,
  Tag,
  Folder,
  Eye,
  Edit3,
  Columns2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { MOODS, renderMarkdown } from '../utils/markdown';

export default function RichEditor({ isOpen, onClose, onSave, initialData = null }) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('good');
  const [category, setCategory] = useState('Personal');
  const [isFavorite, setIsFavorite] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [activeTab, setActiveTab] = useState('write'); // 'write', 'split', or 'preview'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const textareaRef = useRef(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setContent(initialData.content || '');
      setMood(initialData.mood || 'good');
      setCategory(initialData.category || 'Personal');
      setIsFavorite(Boolean(initialData.isFavorite));
      setDate(
        initialData.date
          ? new Date(initialData.date).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0]
      );
      setTags(Array.isArray(initialData.tags) ? initialData.tags : []);
    } else {
      setTitle('');
      setContent('');
      setMood('good');
      setCategory('Personal');
      setIsFavorite(false);
      setDate(new Date().toISOString().split('T')[0]);
      setTags([]);
    }
    setError('');
    setActiveTab('write');
    setIsFullscreen(false);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  // Insert markdown syntax helper
  const insertFormatting = (prefix, suffix = '', defaultText = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end) || defaultText;

    const replacement = `${prefix}${selected}${suffix}`;
    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const handleAddTag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const cleaned = tagInput.trim().toLowerCase().replace(/^#/, '');
      if (cleaned && !tags.includes(cleaned)) {
        setTags([...tags, cleaned]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setError('Please provide a title for your journal entry.');
      return;
    }
    if (!content.trim()) {
      setError('Please write some thoughts in your entry.');
      return;
    }

    setError('');
    setSaving(true);

    try {
      await onSave({
        id: initialData?.id,
        title: title.trim(),
        content: content.trim(),
        mood,
        category,
        isFavorite,
        date: new Date(date).toISOString(),
        tags,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to save entry.');
    } finally {
      setSaving(false);
    }
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).filter(Boolean).length : 0;
  const readingTime = Math.ceil(wordCount / 200);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className={`modal-content rich-editor-modal ${isFullscreen ? 'is-fullscreen' : ''}`}
        style={{ maxWidth: '880px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>
              {initialData?.id ? 'Edit Journal Entry' : 'Write Journal Entry'}
            </h2>
            <button
              type="button"
              className={`btn btn-sm ${isFavorite ? 'btn-primary' : 'btn-ghost'}`}
              style={{
                color: isFavorite ? '#fbbf24' : 'var(--text-muted)',
                background: isFavorite ? 'rgba(251, 191, 36, 0.15)' : 'transparent',
                borderColor: isFavorite ? '#fbbf24' : 'var(--border-color)',
                padding: '0.3rem 0.6rem',
              }}
              onClick={() => setIsFavorite(!isFavorite)}
              title={isFavorite ? 'Marked as Favorite' : 'Mark as Favorite'}
            >
              <Star size={15} fill={isFavorite ? '#fbbf24' : 'none'} />
              <span>{isFavorite ? 'Favorite' : 'Add to Favorites'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => setIsFullscreen((prev) => !prev)}
              title={isFullscreen ? 'Exit Focus Mode' : 'Focus Mode'}
            >
              {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {error && (
            <div
              style={{
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--danger-light)',
                color: 'var(--danger)',
                fontSize: '0.875rem',
              }}
            >
              {error}
            </div>
          )}

          {/* Title Input */}
          <input
            type="text"
            className="input-field"
            placeholder="Title of your reflection..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ fontSize: '1.25rem', fontWeight: 700, padding: '0.75rem 1rem' }}
          />

          {/* Meta row: Date, Category, Mood */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '0.85rem',
            }}
          >
            {/* Date */}
            <div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  marginBottom: '0.3rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <Calendar size={14} /> Entry Date
              </label>
              <input
                type="date"
                className="input-field"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            {/* Category */}
            <div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  marginBottom: '0.3rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <Folder size={14} /> Category
              </label>
              <select
                className="input-field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Personal">Personal</option>
                <option value="Work & Projects">Work & Projects</option>
                <option value="Ideas & Brainstorm">Ideas & Brainstorm</option>
                <option value="Health & Fitness">Health & Fitness</option>
                <option value="Gratitude">Gratitude</option>
                <option value="Travel">Travel</option>
                <option value="Reading & Learnings">Reading & Learnings</option>
              </select>
            </div>
          </div>

          {/* Mood Selector */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.8125rem',
                fontWeight: 600,
                marginBottom: '0.4rem',
                color: 'var(--text-secondary)',
              }}
            >
              How are you feeling?
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {MOODS.map((m) => {
                const isSelected = mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '9999px',
                      border: `1.5px solid ${isSelected ? m.color : 'var(--border-color)'}`,
                      background: isSelected ? m.bg : 'var(--bg-secondary)',
                      color: isSelected ? m.color : 'var(--text-secondary)',
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: '0.8125rem',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>{m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Formatting Toolbar & Tab Toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid var(--border-color)',
              borderBottom: '1px solid var(--border-color)',
              padding: '0.5rem 0',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            {/* Markdown action buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('**', '**', 'bold text')}
                title="Bold (Ctrl+B)"
              >
                <Bold size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('*', '*', 'italic text')}
                title="Italic (Ctrl+I)"
              >
                <Italic size={16} />
              </button>
              <span style={{ width: '1px', height: '16px', background: 'var(--border-color)', margin: '0 4px' }} />
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('# ', '', 'Heading 1')}
                title="Large Heading"
              >
                <Heading1 size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('## ', '', 'Heading 2')}
                title="Medium Heading"
              >
                <Heading2 size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('### ', '', 'Heading 3')}
                title="Small Heading"
              >
                <Heading3 size={16} />
              </button>
              <span style={{ width: '1px', height: '16px', background: 'var(--border-color)', margin: '0 4px' }} />
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('> ', '', 'Thought or quotation')}
                title="Quote"
              >
                <Quote size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('- ', '', 'List item')}
                title="Bullet List"
              >
                <List size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('```\n', '\n```', 'code block')}
                title="Code block"
              >
                <Code size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => insertFormatting('\n---\n', '', '')}
                title="Divider line"
              >
                <Minus size={16} />
              </button>
            </div>

            {/* Write / Split / Preview Tabs */}
            <div
              style={{
                display: 'flex',
                background: 'var(--bg-tertiary)',
                borderRadius: 'var(--radius-sm)',
                padding: '2px',
              }}
            >
              <button
                type="button"
                className={`btn btn-sm ${activeTab === 'write' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
                onClick={() => setActiveTab('write')}
              >
                <Edit3 size={13} />
                <span>Write</span>
              </button>
              <button
                type="button"
                className={`btn btn-sm editor-split-tab ${activeTab === 'split' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
                onClick={() => setActiveTab('split')}
              >
                <Columns2 size={13} />
                <span>Split</span>
              </button>
              <button
                type="button"
                className={`btn btn-sm ${activeTab === 'preview' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ padding: '0.25rem 0.65rem', fontSize: '0.75rem' }}
                onClick={() => setActiveTab('preview')}
              >
                <Eye size={13} />
                <span>Preview</span>
              </button>
            </div>
          </div>

          {/* Editor / Split / Preview Area */}
          {activeTab === 'split' ? (
            <div className="editor-split-pane">
              <textarea
                ref={textareaRef}
                className="input-field"
                placeholder="Write Markdown on the left..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{
                  resize: 'none',
                  minHeight: '260px',
                  height: '100%',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  lineHeight: '1.7',
                  padding: '1rem',
                }}
              />
              <div
                className="markdown-preview"
                style={{
                  padding: '1rem',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  overflowY: 'auto',
                  minHeight: '260px',
                }}
                dangerouslySetInnerHTML={{
                  __html:
                    content.trim()
                      ? renderMarkdown(content)
                      : '<p style="color:var(--text-muted);font-style:italic;">Live Markdown preview appears here...</p>',
                }}
              />
            </div>
          ) : (
            <div style={{ flex: 1, minHeight: '260px', display: 'flex', flexDirection: 'column' }}>
              {activeTab === 'write' ? (
                <textarea
                  ref={textareaRef}
                  className="input-field"
                  placeholder="What is on your mind today? Write freely, document your milestones, reflect on lessons..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  style={{
                    flex: 1,
                    resize: 'none',
                    minHeight: '260px',
                    fontFamily: 'inherit',
                    fontSize: '1rem',
                    lineHeight: '1.7',
                    padding: '1rem',
                  }}
                />
              ) : (
                <div
                  className="markdown-preview"
                  style={{
                    flex: 1,
                    padding: '1rem',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    overflowY: 'auto',
                    minHeight: '260px',
                  }}
                  dangerouslySetInnerHTML={{
                    __html:
                      content.trim()
                        ? renderMarkdown(content)
                        : '<p style="color:var(--text-muted);font-style:italic;">No content to preview yet. Switch to Write mode to type.</p>',
                  }}
                />
              )}
            </div>
          )}

          {/* Tags Input */}
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.8125rem',
                fontWeight: 600,
                marginBottom: '0.35rem',
                color: 'var(--text-secondary)',
              }}
            >
              <Tag size={14} /> Tags & Topics (type and press Enter)
            </label>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.4rem',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {tags.map((t) => (
                <span
                  key={t}
                  className="badge"
                  style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                >
                  #{t}
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      color: 'inherit',
                      padding: 0,
                      display: 'flex',
                    }}
                    onClick={() => handleRemoveTag(t)}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <input
                type="text"
                placeholder={tags.length === 0 ? 'e.g. mindfulness, coding, wins' : 'Add another tag...'}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                style={{
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '0.875rem',
                  padding: '0.2rem 0.4rem',
                  flex: 1,
                  minWidth: '120px',
                }}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', display: 'flex', gap: '1rem' }}>
            <span>{wordCount} words</span>
            <span>~{readingTime} min read</span>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
              style={{ minWidth: '110px' }}
            >
              {saving ? 'Saving...' : initialData?.id ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

