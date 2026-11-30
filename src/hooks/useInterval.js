// FILE: src/hooks/useInterval.js | PURPOSE: Safe React hook wrapping setInterval that respects dynamic delays and pausing | USED BY: useCollaborativeDoc

import { useEffect, useRef } from 'react';

// ===== SAFE INTERVAL HOOK =====

/**
 * Run `callback` repeatedly every `delayMs` milliseconds, or pause when `delayMs` is null.
 * Uses a ref for the latest callback so the interval never resets unnecessarily.
 *
 * @param {Function} callback - Function to execute on each tick.
 * @param {number | null} delayMs - Interval in milliseconds, or null to pause.
 * @returns {void}
 */
export function useInterval(callback, delayMs) {
  const savedCallback = useRef(callback);

  // Keep the ref pointing to the freshest closure on every render.
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delayMs === null || delayMs === undefined) {
      return undefined;
    }

    const id = window.setInterval(() => {
      savedCallback.current();
    }, delayMs);

    return () => window.clearInterval(id);
  }, [delayMs]);
}
