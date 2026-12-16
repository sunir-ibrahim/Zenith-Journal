import React from 'react';
import { BookOpen, Plus, Sun, Moon, Flame, BarChart2, LogOut, User, Calendar as CalendarIcon, List } from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function Navbar({
  viewMode,
  setViewMode,
  onOpenNewEntry,
  onOpenStats,
  onOpenAuth,
  streak = 0,
  theme,
  toggleTheme,
}) {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <div className="brand" style={{ cursor: 'pointer' }} onClick={() => setViewMode('timeline')}>
          <div className="brand-icon">
            <BookOpen size={20} />
          </div>
          <span style={{ fontWeight: 800 }}>Zenith<span style={{ color: 'var(--accent)' }}>Journal</span></span>
        </div>

        {/* View Switcher Tabs */}
        {isAuthenticated && (
          <div className="navbar-tabs">
            <button
              className={`btn btn-sm ${viewMode === 'timeline' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setViewMode('timeline')}
            >
              <List size={15} />
              <span>Timeline</span>
            </button>
            <button
              className={`btn btn-sm ${viewMode === 'calendar' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setViewMode('calendar')}
            >
              <CalendarIcon size={15} />
              <span>Calendar</span>
            </button>
          </div>
        )}
      </div>

      <div className="navbar-right">
        {/* Streak Indicator */}
        {isAuthenticated && streak > 0 && (
          <div
            className="badge navbar-streak"
            style={{
              background: 'rgba(245, 158, 11, 0.12)',
              color: '#d97706',
              borderColor: 'rgba(245, 158, 11, 0.3)',
              padding: '0.35rem 0.75rem',
              fontWeight: 700,
            }}
            title={`${streak} consecutive days journaling!`}
          >
            <Flame size={16} />
            <span>{streak} day streak</span>
          </div>
        )}

        {/* Stats button */}
        {isAuthenticated && (
          <button
            className="btn btn-secondary btn-icon"
            onClick={onOpenStats}
            title="View Journal Analytics & Insights"
          >
            <BarChart2 size={18} />
          </button>
        )}

        {/* Theme toggle */}
        <button
          className="btn btn-secondary btn-icon"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} color="#f59e0b" /> : <Moon size={18} />}
        </button>

        {/* Auth / User controls */}
        {isAuthenticated ? (
          <>
            <button
              className="btn btn-primary navbar-new-btn"
              onClick={onOpenNewEntry}
            >
              <Plus size={18} />
              <span>
                New<span className="navbar-new-label-extra"> Entry</span>
              </span>
            </button>

            <div className="navbar-user-chip">
              <div style={{
                width: '26px',
                height: '26px',
                flexShrink: 0,
                borderRadius: '50%',
                background: 'var(--accent)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}>
                {user?.name ? user.name.charAt(0).toUpperCase() : <User size={14} />}
              </div>
              <span className="navbar-user-name" title={user?.name}>{user?.name}</span>
              <button
                className="btn btn-ghost btn-icon btn-sm"
                onClick={logout}
                title="Log Out"
                style={{ padding: '0.25rem', color: 'var(--text-muted)' }}
              >
                <LogOut size={15} />
              </button>
            </div>
          </>
        ) : (
          <button className="btn btn-primary" onClick={onOpenAuth} style={{ whiteSpace: 'nowrap' }}>
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
