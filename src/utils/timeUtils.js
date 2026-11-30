// FILE: src/utils/timeUtils.js | PURPOSE: Formats timestamps as relative labels and HH:MM:SS clock strings | USED BY: Sidebar, VersionTimeline, VersionPreview, OperationLog

// ===== TIME FORMATTING HELPERS =====

/**
 * Format a timestamp into a friendly relative duration string (e.g. "just now", "3m ago").
 * @param {number} timestamp - Epoch milliseconds.
 * @param {number} [now=Date.now()] - Reference timestamp in milliseconds.
 * @returns {string} Human-readable relative time.
 */
export function formatRelativeTime(timestamp, now = Date.now()) {
  const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));

  if (diffSeconds < 10) {
    return 'just now';
  }
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

/**
 * Format a timestamp as 24-hour HH:MM:SS for the operation log and version details.
 * @param {number} timestamp - Epoch milliseconds.
 * @returns {string} Formatted clock string.
 */
export function formatClockTime(timestamp) {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}
