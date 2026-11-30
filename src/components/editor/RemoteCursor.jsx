// FILE: src/components/editor/RemoteCursor.jsx | PURPOSE: Renders an animated colored caret, collaborator name flag, and typing dots | USED BY: CursorLayer

import React from 'react';

// ===== REMOTE CURSOR COMPONENT =====

/**
 * Display one remote collaborator's animated caret bar with a name flag and optional typing indicator.
 * @param {{ name: string, color: string, isTyping: boolean, caret: { x: number, y: number, height: number, visible: boolean } }} props - Caret position and identity.
 * @returns {JSX.Element | null} Caret element or null if scrolled out of view.
 */
export function RemoteCursor({ name, color, isTyping, caret }) {
  if (!caret || !caret.visible) {
    return null;
  }

  return (
    <div
      className="remote-cursor"
      style={{
        transform: `translate(${caret.x}px, ${caret.y}px)`,
        height: `${caret.height}px`,
        '--cursor-color': color,
      }}
    >
      <div className="remote-cursor__caret" />
      <div className="remote-cursor__flag">
        <span>{name}</span>
        {isTyping && (
          <span className="typing-dots" aria-label="typing">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>
    </div>
  );
}
