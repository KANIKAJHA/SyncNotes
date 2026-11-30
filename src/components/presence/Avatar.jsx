// FILE: src/components/presence/Avatar.jsx | PURPOSE: Renders a colored collaborator avatar badge with online/offline and typing indicators | USED BY: PresenceBar, CollaboratorControls

import React from 'react';

// ===== AVATAR COMPONENT =====

/**
 * Circular collaborator badge displaying initial letter, color, online dot, and typing pulse.
 * @param {{ name: string, avatar: string, color: string, online: boolean, isTyping: boolean, role?: string }} props - Peer details.
 * @returns {JSX.Element} Avatar element.
 */
export function Avatar({ name, avatar, color, online, isTyping, role }) {
  const title = `${name} (${role || 'collaborator'}) — ${online ? (isTyping ? 'typing...' : 'online') : 'offline'}`;

  return (
    <div
      className={`avatar ${online ? 'avatar--online' : 'avatar--offline'} ${isTyping ? 'avatar--typing' : ''}`}
      style={{ '--avatar-color': color }}
      title={title}
    >
      <span className="avatar__letter">{avatar}</span>
      <span className="avatar__status-dot" />
    </div>
  );
}
