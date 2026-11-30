// FILE: src/components/landing/LandingHeader.jsx | PURPOSE: Google Meet-inspired landing navigation bar with logo, live clock, help/settings popovers, and avatar | USED BY: LandingPage

import React, { useEffect, useState } from 'react';
import { USER_PROFILE } from '../../constants.js';
import { formatLiveHeaderDateTime } from '../../utils/roomUtils.js';

// ===== LANDING HEADER COMPONENT =====

/**
 * Top navigation bar for the SyncNotes home/landing page.
 * Displays brand logo on the left and live time/date, help, settings (theme), and avatar on the right.
 */
export function LandingHeader({ theme, onToggleTheme }) {
  const [nowText, setNowText] = useState(() => formatLiveHeaderDateTime(new Date()));
  const [activePopover, setActivePopover] = useState(null);

  // Refresh the displayed time and date every 15 seconds.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowText(formatLiveHeaderDateTime(new Date()));
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  const togglePopover = (name) => {
    setActivePopover((prev) => (prev === name ? null : name));
  };

  return (
    <header className="landing-header">
      <div className="landing-header__brand">
        <span className="landing-header__logo" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <path d="M8 13h8M8 17h5" />
          </svg>
        </span>
        <span className="landing-header__name">SyncNotes</span>
      </div>

      <div className="landing-header__right">
        <span className="landing-header__datetime" aria-label="Current time and date">
          {nowText}
        </span>

        <div className="landing-header__icon-wrap">
          <button
            type="button"
            className="landing-icon-btn"
            aria-label="Help and info"
            title="Help"
            onClick={() => togglePopover('help')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </button>

          {activePopover === 'help' && (
            <div className="landing-popover" role="dialog" aria-label="About SyncNotes">
              <h4>How SyncNotes works</h4>
              <p>
                Click <strong>New Note</strong> to generate a unique room link, or paste an existing
                code to open a multi-user workspace with live colored cursors and version history.
              </p>
            </div>
          )}
        </div>

        <div className="landing-header__icon-wrap">
          <button
            type="button"
            className="landing-icon-btn"
            aria-label="Settings"
            title="Settings"
            onClick={() => togglePopover('settings')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>

          {activePopover === 'settings' && (
            <div className="landing-popover" role="dialog" aria-label="Workspace settings">
              <h4>Appearance</h4>
              <button
                type="button"
                className="btn btn--sm btn--secondary btn--full"
                onClick={onToggleTheme}
              >
                {theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              </button>
            </div>
          )}
        </div>

        <div
          className="landing-avatar"
          style={{ backgroundColor: USER_PROFILE.color }}
          title="Signed in locally as You"
          aria-label="User profile avatar"
        >
          {USER_PROFILE.avatar}
        </div>
      </div>
    </header>
  );
}
