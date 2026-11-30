// FILE: src/components/landing/JoinRoomModal.jsx | PURPOSE: Prompts a joining collaborator for their name, email, and cursor color before entering a room | USED BY: LandingPage, App

import React, { useState } from 'react';

// ===== COLOR SWATCH OPTIONS =====

export const COLLABORATOR_COLOR_PALETTE = [
  '#2563eb', // Royal Blue
  '#7c3aed', // Violet
  '#0d9488', // Teal
  '#ea580c', // Orange
  '#db2777', // Rose
  '#16a34a', // Emerald
  '#ca8a04', // Amber
  '#0891b2', // Cyan
];

// ===== JOIN ROOM MODAL COMPONENT =====

/**
 * Clean pop-up asking a collaborator joining via link/code for their display name,
 * optional email address, and preferred cursor/avatar color.
 */
export function JoinRoomModal({
  roomId,
  initialName = '',
  initialEmail = '',
  initialColor = COLLABORATOR_COLOR_PALETTE[4],
  allowCancel = true,
  onCancel,
  onConfirm,
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [color, setColor] = useState(initialColor);

  if (!roomId) {
    return null;
  }

  const trimmedName = name.trim();
  const canJoin = trimmedName.length > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canJoin) return;
    onConfirm({
      name: trimmedName,
      email: email.trim(),
      color,
    });
  };

  return (
    <div
      className="modal-backdrop"
      onClick={allowCancel ? onCancel : undefined}
      role="presentation"
    >
      <div
        className="share-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-modal__header">
          <h2 id="join-modal-title">Join shared note</h2>
          {allowCancel && (
            <button
              type="button"
              className="landing-icon-btn"
              onClick={onCancel}
              aria-label="Close join dialog"
            >
              ✕
            </button>
          )}
        </div>

        <p className="share-modal__desc">
          Joining room <code>{roomId}</code>. Enter your name, email, and cursor color so other
          collaborators see your live edits.
        </p>

        <form className="join-modal-form" onSubmit={handleSubmit}>
          <label className="join-modal-field">
            <span>Your Name *</span>
            <input
              type="text"
              className="input"
              placeholder="e.g. Priya Sharma"
              value={name}
              maxLength={32}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>

          <label className="join-modal-field">
            <span>Email (optional)</span>
            <input
              type="email"
              className="input"
              placeholder="e.g. priya@example.com"
              value={email}
              maxLength={64}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <div className="join-modal-field">
            <span>Cursor &amp; Badge Color</span>
            <div className="color-swatch-row">
              {COLLABORATOR_COLOR_PALETTE.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  className={`color-swatch ${color === swatch ? 'color-swatch--selected' : ''}`}
                  style={{ backgroundColor: swatch }}
                  aria-label={`Choose color ${swatch}`}
                  onClick={() => setColor(swatch)}
                />
              ))}
              <input
                type="color"
                className="color-picker-native"
                value={color}
                aria-label="Pick custom color"
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>

          <div className="share-modal__footer">
            {allowCancel && (
              <button type="button" className="btn btn--secondary" onClick={onCancel}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn--primary" disabled={!canJoin}>
              Join &amp; Collaborate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
