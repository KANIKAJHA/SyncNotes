// FILE: src/components/editor/RemoteSelection.jsx | PURPOSE: Renders translucent highlight rectangles for a remote collaborator's text selection | USED BY: CursorLayer

import React from 'react';
import { COLOR_ALPHA_SELECTION } from '../../constants.js';
import { hexToRgba } from '../../utils/colorUtils.js';

// ===== REMOTE SELECTION COMPONENT =====

/**
 * Draw translucent colored boxes behind text currently selected by a remote collaborator.
 * @param {{ rects: Array<{ left: number, top: number, width: number, height: number }>, color: string, name: string }} props - Selection geometry and collaborator styling.
 * @returns {JSX.Element | null} Selection rectangles overlay.
 */
export function RemoteSelection({ rects, color, name }) {
  if (!rects || rects.length === 0) {
    return null;
  }

  const fill = hexToRgba(color, COLOR_ALPHA_SELECTION);

  return (
    <div className="remote-selection-group" aria-label={`${name} selection`}>
      {rects.map((rect, idx) => (
        <div
          key={`${name}-sel-${idx}`}
          className="remote-selection-rect"
          style={{
            left: `${rect.left}px`,
            top: `${rect.top}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
            backgroundColor: fill,
          }}
        />
      ))}
    </div>
  );
}
