// FILE: src/components/editor/CursorLayer.jsx | PURPOSE: Absolute non-interactive overlay rendering all remote cursors and selection highlights | USED BY: CollaborativeEditor

import React from 'react';
import { RemoteCursor } from './RemoteCursor.jsx';
import { RemoteSelection } from './RemoteSelection.jsx';

// ===== CURSOR LAYER OVERLAY =====

/**
 * Overlay sitting directly above the textarea to display remote selections and carets.
 * Uses `pointer-events: none` so clicks and text selection pass straight through to the textarea.
 *
 * @param {{ positions: Array<object> }} props - Measured coordinates for each online remote collaborator.
 * @returns {JSX.Element} Cursor overlay layer.
 */
export function CursorLayer({ positions }) {
  return (
    <div className="cursor-layer" aria-hidden="true">
      {positions.map((pos) => (
        <React.Fragment key={pos.siteId}>
          <RemoteSelection rects={pos.selectionRects} color={pos.color} name={pos.name} />
          <RemoteCursor
            name={pos.name}
            color={pos.color}
            isTyping={pos.isTyping}
            caret={pos.caret}
          />
        </React.Fragment>
      ))}
    </div>
  );
}
