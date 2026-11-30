// FILE: src/utils/randomUtils.js | PURPOSE: Provides simple bounded random helpers for simulation delays and bot behavior | USED BY: virtualNetwork, BotController, botTypingScripts

// ===== RANDOM HELPERS =====

/**
 * Return a random integer inclusive of both `min` and `max`.
 * @param {number} min - Lower bound.
 * @param {number} max - Upper bound.
 * @returns {number} Random integer in [min, max].
 */
export function randomInt(min, max) {
  const low = Math.ceil(Math.min(min, max));
  const high = Math.floor(Math.max(min, max));
  return Math.floor(Math.random() * (high - low + 1)) + low;
}

/**
 * Pick one random element from a non-empty array.
 * @template T
 * @param {Array<T>} items - Array to choose from.
 * @returns {T | undefined} Selected item or undefined if empty.
 */
export function pickRandom(items) {
  if (!items || items.length === 0) {
    return undefined;
  }
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Return true with the given probability (0.0 to 1.0).
 * @param {number} probability - Chance of returning true.
 * @returns {boolean} Random boolean outcome.
 */
export function chance(probability) {
  return Math.random() < probability;
}
