import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
  RefreshCw,
  CheckCircle2,
  PanelLeft,
  BarChart2,
  Sun,
  Moon,
  Flame,
  LogOut,
  User,
  Bookmark,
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
import EntryReaderPane from './components/EntryReaderPane';
import CalendarView from './components/CalendarView';
import StatsModal from './components/StatsModal';
import ConfirmModal from './components/ConfirmModal';

const DAILY_PROMPTS = [
  'What small win or quiet moment made today worthwhile?',
  'What is one thing weighing on your mind that you can let go of?',
  'What did you learn today that changed how you think about something?',
  'Who are you grateful for right now, and why?',
  'If tomorrow could go smoothly in one specific area, what would it be?',
  'What energized you today, and what drained your focus?',
  'What advice would you give yourself from a year ago?',
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function JournalWorkspace() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const [promptIndex, setPromptIndex] = useState(() => new Date().getDate() % DAILY_PROMPTS.length);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Theme
  const [theme, setTheme] = useState(() => localStorage.getItem('journal_theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('journal_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  // View & Modals
  const [viewMode, setViewMode] = useState('timeline');
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [activeEntry, setActiveEntry] = useState(null);
  const [modalEntry, setModalEntry] = useState(null);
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
      setActiveEntry(null);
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
      const list = data.entries || [];
      setEntries(list);
      setActiveEntry((prev) => {
        if (prev) {
          const match = list.find((e) => e.id === prev.id);
          if (match) return match;
        }
        return list[0] || null;
      });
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

  // Group entries by formatted date header for the Journey-style feed
  const groupedEntries = useMemo(() => {
    const groups = [];
    const map = new Map();
    entries.forEach((entry) => {
      const d = new Date(entry.date);
      const key = d.toISOString().split('T')[0];
      const label = d
        .toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          weekday: 'short',
        })
        .toUpperCase();
      if (!map.has(key)) {
        const group = { key, label, items: [] };
        map.set(key, group);
        groups.push(group);
      }
      map.get(key).items.push(entry);
    });
    return groups;
  }, [entries]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLabel = new Date().toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const todayEntry = useMemo(
    () => allEntries.find((e) => new Date(e.date).toISOString().split('T')[0] === todayStr) || null,
    [allEntries, todayStr]
  );

  // Handlers
  const handleSelectEntry = (entry, fromCalendar = false) => {
    setActiveEntry(entry);
    if (fromCalendar || window.innerWidth <= 1024) {
      setModalEntry(entry);
    }
  };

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

  const handleOpenNewEntryFromPrompt = () => {
    const prompt = DAILY_PROMPTS[promptIndex];
    setEditingEntry({
      title: 'Daily Reflection',
      content: `> ${prompt}\n\n`,
      category: 'Personal',
    });
    setIsEditorOpen(true);
  };

  const handleTodayStoryClick = () => {
    if (todayEntry) {
      handleSelectEntry(todayEntry);
    } else {
      handleOpenNewEntryForDate(todayStr);
    }
  };

  const handleSaveEntry = async (entryData) => {
    if (entryData.id) {
      const { id, ...payload } = entryData;
      const res = await api.updateEntry(id, payload);
      if (activeEntry?.id === id) setActiveEntry(res.entry);
      if (modalEntry?.id === id) setModalEntry(res.entry);
      showToast('Entry updated');
    } else {
      const res = await api.createEntry(entryData);
      if (res.entry) setActiveEntry(res.entry);
      showToast('Entry saved to your journal');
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
      if (activeEntry?.id === deleteTargetId) setActiveEntry(null);
      if (modalEntry?.id === deleteTargetId) setModalEntry(null);
      setDeleteTargetId(null);
      await refreshAll();
      showToast('Entry deleted');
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
      const updateList = (list) =>
        list.map((e) => (e.id === id ? { ...e, isFavorite: res.isFavorite } : e));
      setEntries(updateList);
      setAllEntries(updateList);
      if (activeEntry?.id === id) {
        setActiveEntry((prev) => (prev ? { ...prev, isFavorite: res.isFavorite } : null));
      }
      if (modalEntry?.id === id) {
        setModalEntry((prev) => (prev ? { ...prev, isFavorite: res.isFavorite } : null));
      }
      showToast(res.isFavorite ? 'Added to favorites' : 'Removed from favorites');
    } catch (err) {
      setError(err.message || 'Failed to update favorite.');
    }
  };

  const activeIndex = activeEntry ? entries.findIndex((e) => e.id === activeEntry.id) : -1;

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
      {/* Unauthenticated Landing View */}
      {!isAuthenticated ? (
        <>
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
                className="entry-detail-title"
                style={{
                  fontSize: 'clamp(2.1rem, 4.2vw, 3.2rem)',
                  marginBottom: '1rem',
                }}
              >
                Capture life&apos;s quiet moments &amp;{' '}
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
                A calm, private workspace to write rich Markdown reflections, explore your memories
                across a timeline and calendar, and track your streaks.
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
                  <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Split Markdown Editor</h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    Write with formatting shortcuts, live side-by-side preview, and Focus Mode.
                  </p>
                </div>
                <div className="sidebar-card">
                  <CalendarIcon size={22} color="var(--accent)" style={{ marginBottom: '0.6rem' }} />
                  <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Timeline &amp; Calendar</h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    Read in a calm 3-pane workspace or jump directly to any date on the calendar.
                  </p>
                </div>
                <div className="sidebar-card">
                  <ShieldCheck size={22} color="var(--accent)" style={{ marginBottom: '0.6rem' }} />
                  <h3 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Private &amp; Persistent</h3>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    Secured with JWT authentication and stored cleanly in PostgreSQL via Prisma.
                  </p>
                </div>
              </div>
            </div>
          </main>
        </>
      ) : (
        <>
          {/* Mobile & Tablet Header (<= 1024px) */}
          <div className="mobile-navbar-wrap">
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
          </div>

          {/* 3-Pane Journey-Style Desktop Shell */}
          <div
            className={`workspace-shell ${railCollapsed ? 'is-rail-collapsed' : ''} ${
              viewMode === 'calendar' ? 'is-calendar-mode' : ''
            }`}
          >
            {/* PANE 1: Left Navigation Rail (Desktop) */}
            <aside className="rail-sidebar" aria-label="Workspace navigation">
              <div className="rail-top">
                <div className="rail-brand-row">
                  <div
                    className="brand"
                    style={{ cursor: 'pointer', fontSize: '1.05rem' }}
                    onClick={() => {
                      setFavoritesOnly(false);
                      setViewMode('timeline');
                    }}
                  >
                    <div className="brand-icon" style={{ width: '30px', height: '30px' }}>
                      <BookOpen size={17} />
                    </div>
                    <span style={{ fontWeight: 800 }}>
                      Zenith<span style={{ color: 'var(--accent)' }}>Journal</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm"
                    onClick={toggleTheme}
                    title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
                  >
                    {theme === 'dark' ? <Sun size={16} color="#f59e0b" /> : <Moon size={16} />}
                  </button>
                </div>

                <div className="rail-search">
                  <Search
                    size={14}
                    style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-muted)' }}
                  />
                  <input
                    type="text"
                    className="rail-search-input"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      if (viewMode !== 'timeline') setViewMode('timeline');
                    }}
                  />
                </div>
              </div>

              <div className="rail-scroll">
                {/* Main Views */}
                <div>
                  <div className="rail-section-label">
                    <span>Journal</span>
                  </div>
                  <button
                    type="button"
                    className={`rail-nav-btn ${viewMode === 'timeline' && !favoritesOnly ? 'is-active' : ''}`}
                    onClick={() => {
                      setFavoritesOnly(false);
                      setViewMode('timeline');
                    }}
                  >
                    <BookOpen size={16} />
                    <span>Journey</span>
                    <span className="rail-count">{allEntries.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`rail-nav-btn ${viewMode === 'calendar' ? 'is-active' : ''}`}
                    onClick={() => setViewMode('calendar')}
                  >
                    <CalendarIcon size={16} />
                    <span>Calendar</span>
                  </button>
                  <button
                    type="button"
                    className={`rail-nav-btn ${viewMode === 'timeline' && favoritesOnly ? 'is-active' : ''}`}
                    onClick={() => {
                      setFavoritesOnly(true);
                      setViewMode('timeline');
                    }}
                  >
                    <Star size={16} />
                    <span>Favorites</span>
                    <span className="rail-count">{allEntries.filter((e) => e.isFavorite).length}</span>
                  </button>
                  <button
                    type="button"
                    className="rail-nav-btn"
                    onClick={() => setIsStatsOpen(true)}
                  >
                    <BarChart2 size={16} />
                    <span>Insights</span>
                  </button>
                </div>

                {/* Filters */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div className="rail-section-label">
                    <span>Filters</span>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        style={{
                          border: 'none',
                          background: 'none',
                          color: 'var(--accent)',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          textTransform: 'none',
                          letterSpacing: 0,
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div style={{ padding: '0 0.25rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    <select
                      className="input-field"
                      style={{ fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}
                      aria-label="Filter by mood"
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

                    <select
                      className="input-field"
                      style={{ fontSize: '0.82rem', padding: '0.45rem 0.65rem' }}
                      aria-label="Filter by category"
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

                  {metaTags.length > 0 && (
                    <div style={{ padding: '0 0.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                      {metaTags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="tag-pill"
                          style={{
                            border: '1px solid var(--border-color)',
                            cursor: 'pointer',
                            background: selectedTag === t ? 'var(--accent)' : 'var(--bg-secondary)',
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
                  )}
                </div>
              </div>

              {/* Anchored User Footer */}
              <div className="rail-footer">
                <div className="rail-user-info">
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      flexShrink: 0,
                      borderRadius: '50%',
                      background: 'var(--accent)',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                    }}
                  >
                    {user?.name ? user.name.charAt(0).toUpperCase() : <User size={15} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="rail-user-name" title={user?.name}>
                      {user?.name || 'Journaler'}
                    </div>
                    <div className="rail-user-sub">
                      <Flame size={12} color="#f59e0b" />
                      <span>{streak} day streak</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={logout}
                  title="Log Out"
                  aria-label="Log Out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            </aside>

            {/* PANE 2 & 3: Calendar Mode OR Feed + Reader Mode */}
            {viewMode === 'calendar' ? (
              <section className="calendar-workspace-pane">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon btn-sm"
                      onClick={() => setRailCollapsed((prev) => !prev)}
                      title="Toggle Sidebar"
                    >
                      <PanelLeft size={16} />
                    </button>
                    <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Calendar View</h1>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenNewEntry}>
                    <Plus size={15} /> New Entry
                  </button>
                </div>

                <CalendarView
                  entries={allEntries}
                  onSelectEntry={(entry) => handleSelectEntry(entry, true)}
                  onEditEntry={handleEditEntry}
                  onDeleteEntry={handleDeleteEntry}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenNewEntryForDate={handleOpenNewEntryForDate}
                />
              </section>
            ) : (
              <>
                {/* PANE 2: Middle Stories & Entries Feed */}
                <section className="feed-pane">
                  <div className="feed-topbar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => setRailCollapsed((prev) => !prev)}
                        title="Toggle Sidebar"
                        aria-label="Toggle Sidebar"
                      >
                        <PanelLeft size={17} />
                      </button>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                        {favoritesOnly ? 'Favorites' : 'Entries'}
                      </span>
                      <span className="badge" style={{ fontSize: '0.7rem' }}>
                        {entries.length}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                        title={sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
                      >
                        <ArrowUpDown size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={handleOpenNewEntry}
                        title="New Entry"
                      >
                        <Plus size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="feed-scroll">
                    {/* Mobile-only Search & Collapsible Filters */}
                    <div className="mobile-only-controls">
                      <div className="sidebar-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-accent, var(--accent))' }}>
                            {getGreeting()}{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            {hasActiveFilters && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '0.2rem 0.45rem', fontSize: '0.75rem', color: 'var(--accent)' }}
                                onClick={clearFilters}
                              >
                                <RotateCcw size={12} /> Reset
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '0.25rem 0.55rem', fontSize: '0.75rem' }}
                              onClick={() => setShowMobileFilters((prev) => !prev)}
                            >
                              <Filter size={12} />
                              <span>Filters</span>
                              {showMobileFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            </button>
                          </div>
                        </div>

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
                            onChange={(e) => setSearch(e.target.value)}
                          />
                        </div>

                        {showMobileFilters && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                              <select
                                className="input-field"
                                style={{ fontSize: '0.84rem', padding: '0.45rem 0.65rem' }}
                                value={selectedMood}
                                onChange={(e) => setSelectedMood(e.target.value)}
                              >
                                <option value="all">All Moods</option>
                                {MOODS.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.emoji} {m.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                className="input-field"
                                style={{ fontSize: '0.84rem', padding: '0.45rem 0.65rem' }}
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                              >
                                <option value="all">All Categories</option>
                                {metaCategories.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {metaTags.length > 0 && (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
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
                                    onClick={() => setSelectedTag(selectedTag === t ? 'all' : t)}
                                  >
                                    #{t}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {error && (
                      <div
                        style={{
                          margin: '0.75rem 1rem',
                          padding: '0.75rem 0.9rem',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--danger-light)',
                          color: 'var(--danger)',
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          fontSize: '0.85rem',
                        }}
                      >
                        {error}
                      </div>
                    )}

                    {/* Stories Strip */}
                    {!favoritesOnly && !hasActiveFilters && (
                      <div className="stories-section">
                        <div className="stories-heading">Stories</div>
                        <div className="stories-grid">
                          <button
                            type="button"
                            className="story-card story-card-lavender"
                            onClick={handleTodayStoryClick}
                          >
                            <Bookmark size={16} />
                            <div>
                              <div className="story-card-title">Today</div>
                              <div className="story-card-sub">
                                {todayEntry ? todayEntry.title : todayLabel}
                              </div>
                            </div>
                          </button>

                          <div
                            className="story-card story-card-peach"
                            role="button"
                            tabIndex={0}
                            onClick={handleOpenNewEntryFromPrompt}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleOpenNewEntryFromPrompt();
                              }
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                              <Sparkles size={16} />
                              <button
                                type="button"
                                className="btn btn-ghost btn-icon btn-sm"
                                style={{ padding: '0.2rem', color: 'inherit' }}
                                title="New prompt"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPromptIndex((prev) => (prev + 1) % DAILY_PROMPTS.length);
                                }}
                              >
                                <RefreshCw size={13} />
                              </button>
                            </div>
                            <div>
                              <div className="story-card-title">Daily Prompt</div>
                              <div className="story-card-sub">{DAILY_PROMPTS[promptIndex]}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="entries-section-bar">
                      <span className="stories-heading" style={{ marginBottom: 0 }}>
                        {favoritesOnly ? 'Favorite Entries' : 'Entries'}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>

                    {/* Feed List */}
                    {loadingEntries ? (
                      <div style={{ padding: '0.5rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {[1, 2, 3].map((n) => (
                          <div key={n} className="skeleton-card" style={{ padding: '1rem' }}>
                            <div className="skeleton-line" style={{ width: '40%', height: '14px' }} />
                            <div className="skeleton-line" style={{ width: '75%', height: '18px' }} />
                            <div className="skeleton-line" style={{ width: '95%' }} />
                          </div>
                        ))}
                      </div>
                    ) : groupedEntries.length > 0 ? (
                      groupedEntries.map((group) => (
                        <div key={group.key}>
                          <div className="feed-date-divider">{group.label}</div>
                          {group.items.map((entry) => (
                            <EntryCard
                              key={entry.id}
                              entry={entry}
                              compact
                              isSelected={activeEntry?.id === entry.id}
                              onSelect={(item) => handleSelectEntry(item, false)}
                              onEdit={handleEditEntry}
                              onDelete={handleDeleteEntry}
                              onToggleFavorite={handleToggleFavorite}
                            />
                          ))}
                        </div>
                      ))
                    ) : (
                      <div
                        style={{
                          margin: '0.75rem 1rem',
                          padding: '2.5rem 1.25rem',
                          textAlign: 'center',
                          background: 'var(--bg-primary)',
                          borderRadius: 'var(--radius-lg)',
                          border: '1px dashed var(--border-color)',
                        }}
                      >
                        <BookOpen
                          size={34}
                          style={{ color: 'var(--text-muted)', opacity: 0.45, marginBottom: '0.75rem' }}
                        />
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                          {hasActiveFilters ? 'No matching entries found' : 'Your journal is empty'}
                        </h3>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                          {hasActiveFilters
                            ? 'Try adjusting your search keywords, mood, category, or tag filters.'
                            : 'Capture your first thought, milestone, or reflection today.'}
                        </p>
                        {hasActiveFilters ? (
                          <button className="btn btn-secondary btn-sm" onClick={clearFilters}>
                            <RotateCcw size={14} /> Clear Filters
                          </button>
                        ) : (
                          <button className="btn btn-primary btn-sm" onClick={handleOpenNewEntry}>
                            <Plus size={15} /> Write Your First Entry
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </section>

                {/* PANE 3: Desktop Live Reading Pane */}
                <EntryReaderPane
                  entry={activeEntry}
                  onEdit={handleEditEntry}
                  onDelete={handleDeleteEntry}
                  onToggleFavorite={handleToggleFavorite}
                  onNewEntry={handleOpenNewEntry}
                  hasPrev={activeIndex > 0}
                  hasNext={activeIndex >= 0 && activeIndex < entries.length - 1}
                  onPrev={() => activeIndex > 0 && setActiveEntry(entries[activeIndex - 1])}
                  onNext={() =>
                    activeIndex >= 0 &&
                    activeIndex < entries.length - 1 &&
                    setActiveEntry(entries[activeIndex + 1])
                  }
                />
              </>
            )}
          </div>
        </>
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
        entry={modalEntry}
        onClose={() => setModalEntry(null)}
        onEdit={handleEditEntry}
        onDelete={handleDeleteEntry}
        onToggleFavorite={handleToggleFavorite}
      />

      <StatsModal isOpen={isStatsOpen} onClose={() => setIsStatsOpen(false)} entries={allEntries} />

      <ConfirmModal
        isOpen={Boolean(deleteTargetId)}
        title="Delete Journal Entry"
        message={(() => {
          const target =
            allEntries.find((e) => e.id === deleteTargetId) ||
            entries.find((e) => e.id === deleteTargetId) ||
            (activeEntry?.id === deleteTargetId ? activeEntry : null) ||
            (modalEntry?.id === deleteTargetId ? modalEntry : null);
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

      {toast && (
        <div className="toast-container" role="status" aria-live="polite">
          <div className="toast">
            <CheckCircle2 size={16} color="var(--success)" />
            <span>{toast}</span>
          </div>
        </div>
      )}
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
