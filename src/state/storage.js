// FILE: src/state/storage.js | PURPOSE: Provides safe localStorage read/write helpers with try/catch error handling | USED BY: NotesContext, useVersionHistory, useCollaborativeDoc

// ===== SAFE LOCAL STORAGE WRAPPERS =====

/**
 * Safely read and JSON-parse a value from localStorage.
 * Returns `fallback` if storage is disabled, empty, or contains corrupted JSON.
 *
 * @template T
 * @param {string} key - Storage key name.
 * @param {T} fallback - Default value when key is missing or unreadable.
 * @returns {T} Parsed stored value or fallback.
 */
export function loadFromStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[storage] Failed to load "${key}":`, error);
    return fallback;
  }
}

/**
 * Safely JSON-stringify and persist a value to localStorage.
 * Swallows quota or security errors so the app keeps working in private browsing modes.
 *
 * @param {string} key - Storage key name.
 * @param {unknown} value - Serializable data to store.
 * @returns {boolean} True if write succeeded.
 */
export function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[storage] Failed to save "${key}":`, error);
    return false;
  }
}
