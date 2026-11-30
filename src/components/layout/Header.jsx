// FILE: src/components/layout/Header.jsx | PURPOSE: Workspace header bar with clickable Home brand, room invite link copy, sync badge, and theme toggle | USED BY: MainLayout

import React from 'react';

// ===== HEADER COMPONENT =====

/**
 * Render the collaborative workspace header bar with Home navigation, room sharing, and theme control.
 */
export function Header({
  allInSync,
  inFlightCount,
  statusNotice,
  botsPaused,
  onToggleBots,
  theme,
  onToggleTheme,
  roomId,
  linkCopied,
  onCopyRoomLink,
  onGoHome,
}) {
  const isDark = theme === 'dark';

  return (
    <header className="app-header">
      <div className="app-header__brand">
        <button
          type="button"
          className="app-header__home-btn"
          onClick={onGoHome}
          title="Back to SyncNotes Home"
        >
          <span className="app-header__logo" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="M8 13h8M8 17h5" />
            </svg>
          </span>
          <span className="app-header__brand-text">
            <h1 className="app-header__title">SyncNotes</h1>
            <span className="app-header__subtitle">Room: {roomId}</span>
          </span>
        </button>
      </div>

      {statusNotice && (
        <div className="app-header__notice" role="status">
          {statusNotice}
        </div>
      )}

      <div className="app-header__actions">
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={onCopyRoomLink}
          title="Copy room invite link"
        >
          {linkCopied ? '✓ Copied Link' : 'Share Link'}
        </button>

        <span className={`sync-pill ${allInSync ? 'sync-pill--ok' : 'sync-pill--pending'}`}>
          <span className="sync-pill__dot" />
          {allInSync ? 'All replicas converged' : `Syncing (${inFlightCount} in flight)`}
        </span>

        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {isDark ? 'Light' : 'Dark'}
        </button>

        <button
          type="button"
          className={`btn btn--sm ${!botsPaused ? 'btn--primary' : 'btn--ghost'}`}
          onClick={onToggleBots}
        >
          {botsPaused ? 'Auto-Demo: Off' : 'Auto-Demo: On'}
        </button>
      </div>
    </header>
  );
}
