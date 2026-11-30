// FILE: src/hooks/useRemoteCaretPositions.js | PURPOSE: Maps remote cursor and selection indices into pixel overlay positions inside the editor | USED BY: CollaborativeEditor

import { useCallback, useLayoutEffect, useState } from 'react';
import { measureCaretCoordinates, measureSelectionRects } from '../utils/measureCaret.js';

// ===== POSITION EQUALITY CHECK =====

/**
 * Shallow-compare two measured position lists so unchanged coordinates never trigger re-renders.
 * @param {Array<object>} prev - Previously stored overlay positions.
 * @param {Array<object>} next - Newly measured overlay positions.
 * @returns {boolean} True if visually identical.
 */
function arePositionsEqual(prev, next) {
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i += 1) {
    const a = prev[i];
    const b = next[i];
    if (
      a.siteId !== b.siteId ||
      a.isTyping !== b.isTyping ||
      a.caret.x !== b.caret.x ||
      a.caret.y !== b.caret.y ||
      a.caret.visible !== b.caret.visible ||
      a.selectionRects.length !== b.selectionRects.length
    ) {
      return false;
    }
  }
  return true;
}

// ===== REMOTE CARET MEASUREMENT HOOK =====

/**
 * Compute pixel coordinates for every online remote collaborator's caret and selection highlight.
 * Automatically re-measures when text changes, remote cursors move, the textarea scrolls,
 * or the editor container resizes.
 *
 * @param {React.RefObject<HTMLTextAreaElement>} textareaRef - Ref to the editor textarea.
 * @param {Array<object>} remotePeers - Non-user presence peer objects.
 * @param {string} text - Current visible textarea value.
 * @returns {{ positions: Array<object>, remeasure: Function }} Measured overlays and manual trigger.
 */
export function useRemoteCaretPositions(textareaRef, remotePeers, text) {
  const [positions, setPositions] = useState([]);

  const remeasure = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setPositions((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const nextPositions = [];
    for (let i = 0; i < remotePeers.length; i += 1) {
      const peer = remotePeers[i];
      if (!peer.online) {
        continue;
      }

      const caret = measureCaretCoordinates(textarea, peer.cursorIndex);
      const selectionRects = peer.selectionRange
        ? measureSelectionRects(textarea, peer.selectionRange.start, peer.selectionRange.end)
        : [];

      if (caret) {
        nextPositions.push({
          siteId: peer.siteId,
          name: peer.name,
          color: peer.color,
          isTyping: peer.isTyping,
          caret,
          selectionRects,
        });
      }
    }

    setPositions((prev) => (arePositionsEqual(prev, nextPositions) ? prev : nextPositions));
  }, [textareaRef, remotePeers]);

  // Measure immediately after DOM updates so carets never lag behind text edits.
  useLayoutEffect(() => {
    remeasure();
  }, [remeasure, text]);

  // Re-measure whenever the textarea is resized (responsive layout or sidebar toggle).
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(() => {
      remeasure();
    });
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [textareaRef, remeasure]);

  return { positions, remeasure };
}
