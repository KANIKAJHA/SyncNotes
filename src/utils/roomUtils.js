// FILE: src/utils/roomUtils.js | PURPOSE: Generates shareable room codes, parses join links/codes, and formats live header date/time | USED BY: LandingPage, LandingHeader, Header, App

// ===== ROOM CODE GENERATION & PARSING =====

const CODE_ALPHABET = 'abcdefghijkmnpqrstuvwxyz';

/**
 * Pick `length` random lowercase characters for a segment of a room code.
 * @param {number} length - Number of characters to generate.
 * @returns {string} Random lowercase string.
 */
function randomSegment(length) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return out;
}

/**
 * Generate a Google Meet-style room code formatted as `abc-defg-hij`.
 * @returns {string} Unique room identifier.
 */
export function generateRoomCode() {
  return `${randomSegment(3)}-${randomSegment(4)}-${randomSegment(3)}`;
}

/**
 * Extract a clean room ID from either a full URL (e.g. `https://host/room/abc-defg-hij`)
 * or a raw code (e.g. `abc-defg-hij`). Returns empty string if invalid.
 *
 * @param {string} rawInput - User-typed code or pasted room URL.
 * @returns {string} Extracted room ID or empty string.
 */
export function parseRoomInput(rawInput) {
  const trimmed = String(rawInput || '').trim();
  if (!trimmed) return '';

  const roomMatch = trimmed.match(/\/room\/([a-zA-Z0-9_-]+)/);
  if (roomMatch && roomMatch[1]) {
    return roomMatch[1];
  }

  // Strip stray slashes or query strings if user pasted a partial path.
  const sanitized = trimmed.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9_-]/g, '');
  return sanitized;
}

/**
 * Build the full shareable URL for a room code using the current origin.
 * @param {string} roomId - Room identifier.
 * @returns {string} Full shareable URL.
 */
export function buildRoomUrl(roomId) {
  if (typeof window === 'undefined') {
    return `/room/${roomId}`;
  }
  return `${window.location.origin}/room/${roomId}`;
}

/**
 * Extract the room ID from a browser pathname like `/room/abc-defg-hij`.
 * @param {string} pathname - Current `window.location.pathname`.
 * @returns {string | null} Room ID if matched, otherwise null.
 */
export function getRoomIdFromPath(pathname) {
  const match = String(pathname || '').match(/^\/room\/([a-zA-Z0-9_-]+)\/?$/);
  return match ? match[1] : null;
}

// ===== LIVE CLOCK FORMATTING =====

/**
 * Format a Date object as `2:35 PM • Mon, Nov 30` for the landing page header.
 * @param {Date} [date=new Date()] - Date instance to format.
 * @returns {string} Formatted time and date string.
 */
export function formatLiveHeaderDateTime(date = new Date()) {
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateStr = date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return `${timeStr} • ${dateStr}`;
}

// ===== TAB COLLABORATOR IDENTITY HELPERS =====

/**
 * Create a full collaborator profile object from user-entered name, email, and color.
 * @param {{ name: string, email?: string, color: string, siteId?: string, role?: string }} params - Profile fields.
 * @returns {object} Collaborator profile compatible with ReplicaPeer.
 */
export function createCustomCollaboratorProfile({ name, email = '', color, siteId, role = 'collaborator' }) {
  const cleanName = String(name || 'Guest').trim() || 'Guest';
  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'user';
  return {
    siteId: siteId || `user-${slug}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    email: String(email || '').trim(),
    color: color || '#2563eb',
    avatar: cleanName[0].toUpperCase(),
    role,
    typingIntervalMs: 850,
    preferredZone: 'end',
    description: email ? `${cleanName} (${email})` : 'Joined collaborator',
  };
}

/**
 * Read this browser tab's chosen collaborator identity for a specific room, if any.
 * @param {string} roomId - Room code.
 * @returns {object | null} Stored identity or null if not yet set in this tab.
 */
export function getTabRoomIdentity(roomId) {
  if (!roomId || typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`syncnotes_tab_identity_${roomId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Persist this browser tab's collaborator identity for a room so refreshes retain it.
 * @param {string} roomId - Room code.
 * @param {object} identity - Collaborator identity object.
 * @returns {void}
 */
export function saveTabRoomIdentity(roomId, identity) {
  if (!roomId || !identity || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`syncnotes_tab_identity_${roomId}`, JSON.stringify(identity));
  } catch {
    // Ignore storage restriction errors.
  }
}
