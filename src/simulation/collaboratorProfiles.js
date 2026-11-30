// FILE: src/simulation/collaboratorProfiles.js | PURPOSE: Supplies default and extra collaborator profiles and lookup helpers | USED BY: useCollaborativeDoc, CollaboratorControls, PresenceBar

import { DEFAULT_BOT_PROFILES, EXTRA_BOT_POOL, USER_PROFILE } from '../constants.js';

// ===== PROFILE FACTORIES & LOOKUPS =====

/**
 * Return the initial set of collaborator profiles: the local user plus 3 default bots.
 * @returns {Array<object>} Array of collaborator profile objects.
 */
export function getDefaultCollaboratorProfiles() {
  return [{ ...USER_PROFILE }, ...DEFAULT_BOT_PROFILES.map((bot) => ({ ...bot }))];
}

/**
 * Pick an unused bot profile when the user clicks "Add bot", or generate one if the pool is exhausted.
 * @param {Array<string>} activeSiteIds - Site IDs already present in the session.
 * @returns {object} A fresh bot profile ready to join as a ReplicaPeer.
 */
export function getNextAvailableBotProfile(activeSiteIds) {
  const used = new Set(activeSiteIds);
  const candidates = [...DEFAULT_BOT_PROFILES, ...EXTRA_BOT_POOL];

  for (let i = 0; i < candidates.length; i += 1) {
    if (!used.has(candidates[i].siteId)) {
      return { ...candidates[i] };
    }
  }

  const index = activeSiteIds.length;
  const palette = ['#9333ea', '#0891b2', '#d97706', '#e11d48'];
  return {
    siteId: `bot-guest-${index}`,
    name: `Guest ${index}`,
    color: palette[index % palette.length],
    avatar: `G`,
    role: 'writer',
    typingIntervalMs: 900,
    preferredZone: 'end',
    description: 'Additional simulated collaborator',
  };
}

/**
 * Find a profile by siteId from a list of profiles.
 * @param {Array<object>} profiles - Active profiles list.
 * @param {string} siteId - Target siteId.
 * @returns {object | null} Matching profile or null.
 */
export function findProfileBySiteId(profiles, siteId) {
  for (let i = 0; i < profiles.length; i += 1) {
    if (profiles[i].siteId === siteId) {
      return profiles[i];
    }
  }
  return null;
}
