import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Star,
  BookOpen,
  Tag,
  Folder,
  Smile,
  Plus,
  Filter,
  RotateCcw,
  Sparkles,
  Calendar as CalendarIcon,
  ShieldCheck,
  PenTool,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { api } from './services/api';
import { MOODS } from './utils/markdown';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import RichEditor from './components/RichEditor';
import EntryCard from './components/EntryCard';
import EntryDetailModal from './components/EntryDetailModal';
import CalendarView from './components/CalendarView';
import StatsModal from './components/StatsModal';
import ConfirmModal from './components/ConfirmModal';

function JournalWorkspace() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  // Theme
  const [theme, setTheme] = useState(() => localStorage.getItem('journal_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('journal_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  // View & Modals
  const [viewMode, setViewMode] = useState('timeline');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deletingEntry, setDeletingEntry] = useState(false);

  // Data
  const [entries, setEntries] = useState([]);
  const [allEntries, setAllEntries] = useState([]);
  const [metaTags, setMetaTags] = useState([]);
  const [metaCategories, setMetaCategories] = useState([]);
  const [streak, setStreak] = useState(0);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedMood, setSelectedMood] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState('desc');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchMetaAndStats = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [metaData, statsData, allData] = await Promise.all([
        api.getMetaTags(),
        api.getStats(),
        api.getEntries({ sortBy: 'date', order: 'desc' }),
      ]);
      setMetaTags(metaData.tags || []);
      setMetaCategories(metaData.categories || []);
      setStreak(statsData.currentStreak || 0);
      setAllEntries(allData.entries || []);
    } catch (err) {
      console.error('Failed to load metadata/stats:', err);
    }
  }, [isAuthenticated]);

  const fetchEntries = useCallback(async () => {
    if (!isAuthenticated) {
      setEntries([]);
      setAllEntries([]);
      return;
    }

    setLoadingEntries(true);
    setError('');
    try {
      const params = {
        sortBy: 'date',
        order: sortOrder,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (selectedMood !== 'all') params.mood = selectedMood;
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (selectedTag !== 'all') params.tag = selectedTag;
      if (favoritesOnly) params.favorite = 'true';

      const data = await api.getEntries(params);
      setEntries(data.entries || []);
    } catch (err) {
      setError(err.message || 'Failed to load journal entries.');
    } finally {
      setLoadingEntries(false);
    }
  }, [isAuthenticated, debouncedSearch, selectedMood, selectedCategory, selectedTag, favoritesOnly, sortOrder]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    fetchMetaAndStats();
  }, [fetchMetaAndStats]);

  const refreshAll = async () => {
    await Promise.all([fetchEntries(), fetchMetaAndStats()]);
  };

  // Handlers
  const handleOpenNewEntry = () => {
    setEditingEntry(null);
    setIsEditorOpen(true);
  };

  const handleOpenNewEntryForDate = (dateStr) => {
    setEditingEntry({ date: dateStr });
    setIsEditorOpen(true);
  };

  const handleEditEntry = (entry) => {
    setEditingEntry(entry);
    setIsEditorOpen(true);
  };

  const handleSaveEntry = async (entryData) => {
    if (entryData.id) {
      const { id, ...payload } = entryData;
      const res = await api.updateEntry(id, payload);
      if (selectedEntry?.id === id) {
        setSelectedEntry(res.entry);
      }
    } else {
      await api.createEntry(entryData);
    }
    await refreshAll();
  };

  const handleDeleteEntry = (id) => {
    setDeleteTargetId(id);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeletingEntry(true);
    try {
      await api.deleteEntry(deleteTargetId);
      if (selectedEntry?.id === deleteTargetId) setSelectedEntry(null);
      setDeleteTargetId(null);
      await refreshAll();
    } catch (err) {
      setError(err.message || 'Failed to delete entry.');
      setDeleteTargetId(null);
    } finally {
      setDeletingEntry(false);
    }
  };

  const handleToggleFavorite = async (id) => {
    try {
      const res = await api.toggleFavorite(id);
      setEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, isFavorite: res.isFavorite } : e))
      );
      setAllEntries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, isFavorite: res.isFavorite } : e))
      );
      if (selectedEntry?.id === id) {
        setSelectedEntry((prev) => (prev ? { ...prev, isFavorite: res.isFavorite } : null));
      }
    } catch (err) {
      setError(err.message || 'Failed to update favorite.');
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    selectedMood !== 'all' ||
    selectedCategory !== 'all' ||
    selectedTag !== 'all' ||
    favoritesOnly;

  const clearFilters = () => {
    setSearch('');
    setSelectedMood('all');
    setSelectedCategory('all');
    setSelectedTag('all');
    setFavoritesOnly(false);
  };

  if (authLoading) {
    return (
      <div className="app-container" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <BookOpen size={36} style={{ color: 'var(--accent)', marginBottom: '0.75rem' }} />
          <p style={{ fontWeight: 600 }}>Loading your journal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar
        viewMode={viewMode}
        setViewMode={setViewMode}
        onOpenNewEntry={handleOpenNewEntry}
        onOpenStats={() => setIsStatsOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        streak={streak}
        theme={theme}
        toggleTheme={toggleTheme}
      />

      {!isAuthenticated ? (
        <main
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem 1.5rem',
          }}
        >
          <div style={{ maxWidth: '820px', width: '100%', textAlign: 'center' }}>
            <div
              className="badge"
              style={{
                background: 'var(--accent-light)',
                color: 'var(--accent)',
                marginBottom: '1.25rem',
                padding: '0.35rem 0.9rem',
                fontSize: '0.8125rem',
              }}
            >
              <Sparkles size={14} /> Personal Markdown Journal
            </div>

            <h1
              style={{
                fontSize: 'clamp(2rem, 4vw, 3rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: '-0.03em',
                marginBottom: '1rem',
              }}
            >
              Capture your thoughts, track your{' '}
              <span style={{ color: 'var(--accent)' }}>daily growth</span>.
            </h1>

            <p
              style={{
                fontSize: '1.05rem',
                color: 'var(--text-secondary)',
                maxWidth: '580px',
                margin: '0 auto 2rem',
              }}
            >
              A private, calm workspace to write markdown reflections, explore your entries on a
              calendar or timeline, and track your moods and writing streaks.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginBottom: '3rem' }}>
              <button
                className="btn btn-primary"
                style={{ padding: '0.8rem 1.6rem', fontSize: '1rem' }}
                onClick={() => setIsAuthOpen(true)}
              >
                Sign In or Create Account
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                textAlign: 'left',
              }}
            >
              <div className="sidebar-card">
                <PenTool size={22} color="var(--accent)" style={{ marginBottom: '0.6rem' }} />
                <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Rich Markdown Editor</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Write with formatting shortcuts, live preview, categories, and custom tags.
                </p>
              </div>
              <div className="sidebar-card">
                <CalendarIcon size={22} color="var(--accent)" style={{ marginBottom: '0.6rem' }} />
                <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Calendar & Timeline</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Browse entries chronologically or jump to any date with mood indicators.
                </p>
              </div>
              <div className="sidebar-card">
                <ShieldCheck size={22} color="var(--accent)" style={{ marginBottom: '0.6rem' }} />
                <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Private & Persistent</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Secured with JWT authentication and stored cleanly in PostgreSQL via Prisma.
                </p>
              </div>
            </div>
          </div>
        </main>
      ) : (
        <main className="main-layout">
          {/* Sidebar */}
          <aside className="sidebar">
            {/* Views / Quick Filters */}
            <div className="sidebar-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <div className="sidebar-title" style={{ marginBottom: '0.25rem' }}>
                <span>Library</span>
              </div>
              <div className="library-nav-list">
                <button
                  className={`nav-item ${!favoritesOnly ? 'active' : ''}`}
                  onClick={() => {
                    setFavoritesOnly(false);
                    setViewMode('timeline');
                  }}
                >
                  <BookOpen size={17} />
                  <span>All Entries</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.75rem', opacity: 0.75 }}>
                    {allEntries.length}
                  </span>
                </button>
                <button
                  className={`nav-item ${favoritesOnly ? 'active' : ''}`}
                  onClick={() => {
                    setFavoritesOnly(true);
                    setViewMode('timeline');
                  }}
                >
                  <Star size={17} />
                  <span>Favorites</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.75rem', opacity: 0.75 }}>
                    {allEntries.filter((e) => e.isFavorite).length}
                  </span>
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="sidebar-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="sidebar-title" style={{ marginBottom: 0 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Filter size={13} /> Search & Filter
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  {hasActiveFilters && (
                    <button
                      className="btn-ghost"
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--accent)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.2rem',
                        textTransform: 'none',
                        letterSpacing: 0,
                      }}
                      onClick={clearFilters}
                    >
                      <RotateCcw size={12} /> Reset
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm mobile-filters-toggle"
                    style={{
                      padding: '0.25rem 0.55rem',
                      fontSize: '0.75rem',
                      textTransform: 'none',
                      letterSpacing: 0,
                    }}
                    onClick={() => setShowMobileFilters((prev) => !prev)}
                  >
                    <span>Filters</span>
                    {showMobileFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                </div>
              </div>

              {/* Search box */}
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: '11px', top: '12px', color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  className="input-field"
                  style={{ paddingLeft: '2.25rem', fontSize: '0.875rem' }}
                  placeholder="Search titles or content..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    if (viewMode !== 'timeline') setViewMode('timeline');
                  }}
                />
              </div>

              <div className={`filters-collapsible ${showMobileFilters ? '' : 'is-collapsed'}`}>
                {/* Mood Filter */}
                <div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      marginBottom: '0.45rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Smile size={13} /> MOOD
                  </div>
                  <select
                    className="input-field"
                    style={{ fontSize: '0.875rem', padding: '0.5rem 0.75rem' }}
                    value={selectedMood}
                    onChange={(e) => {
                      setSelectedMood(e.target.value);
                      setViewMode('timeline');
                    }}
                  >
                    <option value="all">All Moods</option>
                    {MOODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.emoji} {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Filter */}
                <div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--text-muted)',
                      marginBottom: '0.45rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Folder size={13} /> CATEGORY
                  </div>
                  <select
                    className="input-field"
                    style={{ fontSize: '0.875rem', padding: '0.5rem 0.75rem' }}
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      setViewMode('timeline');
                    }}
                  >
                    <option value="all">All Categories</option>
                    {metaCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tag Filter */}
                {metaTags.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        marginBottom: '0.45rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Tag size={13} /> TAGS
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="tag-pill"
                        style={{
                          border: '1px solid var(--border-color)',
                          cursor: 'pointer',
                          background: selectedTag === 'all' ? 'var(--accent)' : 'var(--bg-tertiary)',
                          color: selectedTag === 'all' ? '#fff' : 'var(--text-secondary)',
                        }}
                        onClick={() => {
                          setSelectedTag('all');
                          setViewMode('timeline');
                        }}
                      >
                        All
                      </button>
                      {metaTags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="tag-pill"
                          style={{
                            border: '1px solid var(--border-color)',
                            cursor: 'pointer',
                            background: selectedTag === t ? 'var(--accent)' : 'var(--bg-tertiary)',
                            color: selectedTag === t ? '#fff' : 'var(--text-secondary)',
                          }}
                          onClick={() => {
                            setSelectedTag(selectedTag === t ? 'all' : t);
                            setViewMode('timeline');
                          }}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {error && (
              <div
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--danger-light)',
                  color: 'var(--danger)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  fontSize: '0.875rem',
                }}
              >
                {error}
              </div>
            )}

            {viewMode === 'calendar' ? (
              <CalendarView
                entries={allEntries}
                onSelectEntry={setSelectedEntry}
                onEditEntry={handleEditEntry}
                onDeleteEntry={handleDeleteEntry}
                onToggleFavorite={handleToggleFavorite}
                onOpenNewEntryForDate={handleOpenNewEntryForDate}
              />
            ) : (
              <>
                {/* Timeline Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                  }}
                >
                  <div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
                      {favoritesOnly ? 'Favorite Reflections' : 'Your Journal Timeline'}
                    </h1>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      Showing {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                      {hasActiveFilters ? ' (filtered)' : ''}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                      title="Toggle sort order"
                    >
                      <ArrowUpDown size={14} />
                      <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
                    </button>
                  </div>
                </div>

                {/* Entries Grid */}
                {loadingEntries ? (
                  <div
                    style={{
                      padding: '3rem',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-lg)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    Loading entries...
                  </div>
                ) : entries.length > 0 ? (
                  <div className="entries-grid">
                    {entries.map((entry) => (
                      <EntryCard
                        key={entry.id}
                        entry={entry}
                        onSelect={setSelectedEntry}
                        onEdit={handleEditEntry}
                        onDelete={handleDeleteEntry}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: '3.5rem 1.5rem',
                      textAlign: 'center',
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-lg)',
                      border: '1px dashed var(--border-color)',
                    }}
                  >
                    <BookOpen
                      size={40}
                      style={{ color: 'var(--text-muted)', opacity: 0.45, marginBottom: '0.85rem' }}
                    />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                      {hasActiveFilters ? 'No matching entries found' : 'Your journal is empty'}
                    </h3>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
                      {hasActiveFilters
                        ? 'Try adjusting your search keywords, mood, category, or tag filters.'
                        : 'Start documenting your thoughts, milestones, and daily reflections.'}
                    </p>
                    {hasActiveFilters ? (
                      <button className="btn btn-secondary" onClick={clearFilters}>
                        <RotateCcw size={15} /> Clear Filters
                      </button>
                    ) : (
                      <button className="btn btn-primary" onClick={handleOpenNewEntry}>
                        <Plus size={16} /> Write Your First Entry
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      )}

      {/* Modals */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />

      <RichEditor
        isOpen={isEditorOpen}
        onClose={() => {
          setIsEditorOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        initialData={editingEntry}
      />

      <EntryDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onEdit={handleEditEntry}
        onDelete={handleDeleteEntry}
        onToggleFavorite={handleToggleFavorite}
      />

      <StatsModal isOpen={isStatsOpen} onClose={() => setIsStatsOpen(false)} />

      <ConfirmModal
        isOpen={Boolean(deleteTargetId)}
        title="Delete Journal Entry"
        message={(() => {
          const target =
            allEntries.find((e) => e.id === deleteTargetId) ||
            entries.find((e) => e.id === deleteTargetId) ||
            (selectedEntry?.id === deleteTargetId ? selectedEntry : null);
          return target?.title
            ? `Are you sure you want to delete "${target.title}"? This action cannot be undone.`
            : 'Are you sure you want to delete this journal entry? This action cannot be undone.';
        })()}
        confirmLabel="Delete Entry"
        cancelLabel="Keep Entry"
        variant="danger"
        loading={deletingEntry}
        onConfirm={handleConfirmDelete}
        onCancel={() => !deletingEntry && setDeleteTargetId(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <JournalWorkspace />
    </AuthProvider>
  );
}
