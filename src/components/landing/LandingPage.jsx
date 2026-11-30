// FILE: src/components/landing/LandingPage.jsx | PURPOSE: Two-column home page with New Note menu, Join modal with name/email/color, and showcase | USED BY: App

import React, { useEffect, useRef, useState } from 'react';
import { USER_PROFILE } from '../../constants.js';
import {
  createCustomCollaboratorProfile,
  generateRoomCode,
  parseRoomInput,
  saveTabRoomIdentity,
} from '../../utils/roomUtils.js';
import { HeroShowcase } from './HeroShowcase.jsx';
import { JoinRoomModal } from './JoinRoomModal.jsx';
import { LandingHeader } from './LandingHeader.jsx';
import { ShareLinkModal } from './ShareLinkModal.jsx';

// ===== LANDING PAGE COMPONENT =====

/**
 * Google Meet-inspired landing page for SyncNotes.
 * Supports creating a link for later, starting an instant note, or joining with name, email, and color.
 */
export function LandingPage({ theme, onToggleTheme, onCreateRoom, onNavigateToRoom }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [joinInput, setJoinInput] = useState('');
  const [modalRoomId, setModalRoomId] = useState(null);
  const [pendingJoinRoomId, setPendingJoinRoomId] = useState(null);
  const dropdownRef = useRef(null);

  // Close the "New Note" dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const enterAsCreator = (roomId) => {
    saveTabRoomIdentity(roomId, { ...USER_PROFILE, isCreator: true });
    onNavigateToRoom(roomId);
  };

  const handleCreateForLater = () => {
    const roomId = generateRoomCode();
    onCreateRoom(roomId);
    setMenuOpen(false);
    setModalRoomId(roomId);
  };

  const handleStartInstant = () => {
    const roomId = generateRoomCode();
    onCreateRoom(roomId);
    setMenuOpen(false);
    enterAsCreator(roomId);
  };

  const parsedJoinCode = parseRoomInput(joinInput);
  const canJoin = parsedJoinCode.length > 0;

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    if (!canJoin) return;
    setPendingJoinRoomId(parsedJoinCode);
  };

  const handleConfirmJoin = ({ name, email, color }) => {
    const targetRoom = pendingJoinRoomId;
    const identity = createCustomCollaboratorProfile({ name, email, color });
    saveTabRoomIdentity(targetRoom, identity);
    setPendingJoinRoomId(null);
    onNavigateToRoom(targetRoom);
  };

  return (
    <div className="landing-page">
      <LandingHeader theme={theme} onToggleTheme={onToggleTheme} />

      <main className="landing-hero">
        <section className="landing-hero__left">
          <h1 className="landing-hero__headline">
            Real-time collaborative notes for everyone.
          </h1>
          <p className="landing-hero__subheadline">
            Create a shared workspace, share the link, and type together with instant live sync.
          </p>

          <div className="landing-actions">
            <div className="new-note-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="btn landing-cta-btn"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
                New Note
              </button>

              {menuOpen && (
                <div className="new-note-menu" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className="new-note-menu__item"
                    onClick={handleCreateForLater}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                    <span>Create a note for later</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="new-note-menu__item"
                    onClick={handleStartInstant}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    <span>Start an instant note</span>
                  </button>
                </div>
              )}
            </div>

            <form className="join-form" onSubmit={handleJoinSubmit}>
              <div className="join-input-wrap">
                <svg className="join-input-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M7 10h2M11 10h2M15 10h2M7 14h10" />
                </svg>
                <input
                  type="text"
                  className="join-input"
                  placeholder="Enter a code or link"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  aria-label="Enter a code or link"
                />
              </div>
              <button
                type="submit"
                className={`join-submit-btn ${canJoin ? 'join-submit-btn--active' : ''}`}
                disabled={!canJoin}
              >
                Join
              </button>
            </form>
          </div>

          <hr className="landing-divider" />
          <p className="landing-footnote">
            Local-first collaborative editing powered by the SyncNotes sequence merge engine.
          </p>
        </section>

        <section className="landing-hero__right">
          <HeroShowcase />
        </section>
      </main>

      <ShareLinkModal
        roomId={modalRoomId}
        onClose={() => setModalRoomId(null)}
        onOpenNow={(id) => {
          setModalRoomId(null);
          enterAsCreator(id);
        }}
      />

      <JoinRoomModal
        roomId={pendingJoinRoomId}
        onCancel={() => setPendingJoinRoomId(null)}
        onConfirm={handleConfirmJoin}
      />
    </div>
  );
}
