// FILE: src/components/presence/CollaboratorControls.jsx | PURPOSE: Per-peer online/offline toggles, add-user form, and inline name/email/color customization | USED BY: SimulationPanel

import React, { useState } from 'react';
import { COLLABORATOR_COLOR_PALETTE } from '../landing/JoinRoomModal.jsx';
import { Avatar } from './Avatar.jsx';

// ===== COLLABORATOR CONTROLS COMPONENT =====

/**
 * Lists every collaborator with online/offline toggle, inline profile customization (name, email, color),
 * and an inline form to invite/add a new user with custom details.
 */
export function CollaboratorControls({
  peers,
  onToggleOnline,
  onAddUser,
  onRemoveUser,
  onUpdateProfile,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newColor, setNewColor] = useState(COLLABORATOR_COLOR_PALETTE[4]);
  const [editingSiteId, setEditingSiteId] = useState(null);

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddUser({ name: newName.trim(), email: newEmail.trim(), color: newColor });
    setNewName('');
    setNewEmail('');
    setShowAddForm(false);
  };

  return (
    <div className="sim-section">
      <div className="sim-section__header">
        <h3 className="sim-section__title">Collaborators</h3>
        <button
          type="button"
          className="btn btn--xs btn--secondary"
          onClick={() => setShowAddForm((prev) => !prev)}
        >
          {showAddForm ? 'Cancel' : '+ Add User'}
        </button>
      </div>

      {showAddForm && (
        <form className="collab-inline-form" onSubmit={handleAddSubmit}>
          <input
            type="text"
            className="input"
            placeholder="Name (e.g. Riya)"
            value={newName}
            maxLength={32}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <input
            type="email"
            className="input"
            placeholder="Email (optional)"
            value={newEmail}
            maxLength={64}
            onChange={(e) => setNewEmail(e.target.value)}
          />
          <div className="color-swatch-row">
            {COLLABORATOR_COLOR_PALETTE.map((swatch) => (
              <button
                key={swatch}
                type="button"
                className={`color-swatch color-swatch--sm ${newColor === swatch ? 'color-swatch--selected' : ''}`}
                style={{ backgroundColor: swatch }}
                onClick={() => setNewColor(swatch)}
                aria-label={`Color ${swatch}`}
              />
            ))}
            <input
              type="color"
              className="color-picker-native color-picker-native--sm"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              aria-label="Custom color"
            />
          </div>
          <button type="submit" className="btn btn--xs btn--primary btn--full">
            Add Collaborator
          </button>
        </form>
      )}

      <ul className="collab-list">
        {peers.map((peer) => {
          const queueCount = peer.outgoingCount + peer.missedCount;
          const isEditing = editingSiteId === peer.siteId;

          return (
            <li key={peer.siteId} className="collab-item-wrap">
              <div className="collab-item">
                <div className="collab-item__info">
                  <Avatar
                    name={peer.name}
                    avatar={peer.avatar}
                    color={peer.color}
                    online={peer.online}
                    isTyping={peer.isTyping}
                    role={peer.role}
                  />
                  <div className="collab-item__text">
                    <span className="collab-item__name">
                      {peer.name} <small className="collab-item__role">({peer.role})</small>
                    </span>
                    {peer.email && (
                      <span className="collab-item__email" title={peer.email}>{peer.email}</span>
                    )}
                    {queueCount > 0 && (
                      <span className="collab-item__queue">
                        {peer.outgoingCount > 0 ? `${peer.outgoingCount} outbox` : ''}
                        {peer.outgoingCount > 0 && peer.missedCount > 0 ? ' · ' : ''}
                        {peer.missedCount > 0 ? `${peer.missedCount} missed` : ''}
                      </span>
                    )}
                  </div>
                </div>

                <div className="collab-item__actions">
                  <button
                    type="button"
                    className="btn btn--xs btn--ghost"
                    title="Change name, email, or color"
                    onClick={() => setEditingSiteId(isEditing ? null : peer.siteId)}
                  >
                    {isEditing ? 'Done' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    className={`btn btn--xs ${peer.online ? 'btn--online' : 'btn--offline'}`}
                    onClick={() => onToggleOnline(peer.siteId)}
                  >
                    {peer.online ? 'Online' : 'Offline'}
                  </button>
                  {!peer.isUser && (
                    <button
                      type="button"
                      className="btn btn--xs btn--icon"
                      title={`Remove ${peer.name}`}
                      aria-label={`Remove ${peer.name}`}
                      onClick={() => onRemoveUser(peer.siteId)}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="collab-edit-drawer">
                  <input
                    type="text"
                    className="input"
                    value={peer.name}
                    maxLength={32}
                    aria-label="Collaborator name"
                    onChange={(e) => onUpdateProfile(peer.siteId, { name: e.target.value })}
                  />
                  <input
                    type="email"
                    className="input"
                    placeholder="Email (optional)"
                    value={peer.email || ''}
                    maxLength={64}
                    aria-label="Collaborator email"
                    onChange={(e) => onUpdateProfile(peer.siteId, { email: e.target.value })}
                  />
                  <div className="color-swatch-row">
                    {COLLABORATOR_COLOR_PALETTE.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        className={`color-swatch color-swatch--sm ${peer.color === swatch ? 'color-swatch--selected' : ''}`}
                        style={{ backgroundColor: swatch }}
                        onClick={() => onUpdateProfile(peer.siteId, { color: swatch })}
                        aria-label={`Set color ${swatch}`}
                      />
                    ))}
                    <input
                      type="color"
                      className="color-picker-native color-picker-native--sm"
                      value={peer.color}
                      onChange={(e) => onUpdateProfile(peer.siteId, { color: e.target.value })}
                      aria-label="Pick custom color"
                    />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
