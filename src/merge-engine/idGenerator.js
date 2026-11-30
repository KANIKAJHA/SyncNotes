// FILE: src/merge-engine/idGenerator.js | PURPOSE: Creates, validates, compares equality of, and serializes unique character IDs | USED BY: SequenceDocument, operations, applyOperation, cursorAnchors, textDiff

// ===== ID CREATION =====

/**
 * Create a globally unique character identifier combining siteId and logical counter.
 * @param {string} siteId - Unique identifier of the collaborator replica.
 * @param {number} counter - Positive integer from the replica's logical clock.
 * @returns {{ siteId: string, counter: number }} Unique character ID object.
 */
export function createCharId(siteId, counter) {
  return { siteId, counter };
}

// ===== ID SERIALIZATION & COMPARISON =====

/**
 * Convert a character ID (or null for document start) into a deterministic Map key string.
 * @param {{ siteId: string, counter: number } | null} id - Character ID or null.
 * @returns {string} String representation safe for use as a Map/Set key.
 */
export function serializeId(id) {
  if (id === null || id === undefined) {
    return 'ROOT';
  }
  return `${id.siteId}:${id.counter}`;
}

/**
 * Check whether two character IDs represent the exact same node.
 * @param {{ siteId: string, counter: number } | null} idA - First character ID.
 * @param {{ siteId: string, counter: number } | null} idB - Second character ID.
 * @returns {boolean} True if both are null or have identical siteId and counter.
 */
export function isSameId(idA, idB) {
  if (idA === null && idB === null) {
    return true;
  }
  if (!idA || !idB) {
    return false;
  }
  return idA.siteId === idB.siteId && idA.counter === idB.counter;
}

/**
 * Validate that a value is a well-formed character ID object.
 * @param {unknown} id - Candidate value to validate.
 * @returns {boolean} True if id has a non-empty string siteId and a non-negative integer counter.
 */
export function isValidId(id) {
  if (!id || typeof id !== 'object') {
    return false;
  }
  const hasValidSite = typeof id.siteId === 'string' && id.siteId.length > 0;
  const hasValidCounter = Number.isInteger(id.counter) && id.counter >= 0;
  return hasValidSite && hasValidCounter;
}
