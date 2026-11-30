// FILE: src/components/presence/PresenceBar.jsx | PURPOSE: Displays active collaborators and lets users open or focus any collaborator's editor pane | USED BY: App

import React from 'react';
import { Avatar } from './Avatar.jsx';

// ===== PRESENCE BAR COMPONENT =====

/**
 * Horizontal bar at the top of the workspace showing active collaborators.
 * Clicking a collaborator opens/focuses an editor pane for that user so you can edit as them.
 */
export function PresenceBar({ peers, openPaneSiteIds, onSelectCollaboratorPane }) {
  const onlineCount = peers.filter((p) => p.online).length;
  const typingNames = peers.filter((p) => p.online && p.isTyping).map((p) => p.name);

  return (
    <div className="presence-bar">
      <div className="presence-bar__avatars">
        {peers.map((peer) => {
          const isOpenInPane = openPaneSiteIds.includes(peer.siteId);
          return (
            <button
              key={peer.siteId}
              type="button"
              className={`presence-chip ${isOpenInPane ? 'presence-chip--active' : ''} ${!peer.online ? 'presence-chip--offline' : ''}`}
              onClick={() => onSelectCollaboratorPane(peer.siteId)}
              title={`Click to open or focus ${peer.name}'s interactive editor`}
            >
              <Avatar
                name={peer.name}
                avatar={peer.avatar}
                color={peer.color}
                online={peer.online}
                isTyping={peer.isTyping}
                role={peer.role}
              />
              <span className="presence-chip__name">{peer.name}</span>
              {isOpenInPane && <span className="presence-chip__active-dot" title="Open in editor" />}
              {!peer.online && <span className="presence-chip__tag">offline</span>}
            </button>
          );
        })}
      </div>

      <div className="presence-bar__summary">
        {typingNames.length > 0 ? (
          <span className="presence-typing-note">
            {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing...
          </span>
        ) : (
          <span>
            {onlineCount}/{peers.length} online · Click any user to edit as them
          </span>
        )}
      </div>
    </div>
  );
}
