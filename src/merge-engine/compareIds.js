// FILE: src/merge-engine/compareIds.js | PURPOSE: Defines the deterministic total ordering of two character IDs for tie-breaking concurrent inserts | USED BY: SequenceDocument

// ===== DETERMINISTIC ID TIE-BREAKING =====

/**
 * Compare two character IDs to decide which concurrent insert comes FIRST.
 *
 * TIE-BREAK RULE (required for convergence across all replicas):
 * When two inserts target the exact same `afterId` concurrently:
 *   1. Compare `counter`: the operation with the HIGHER counter goes FIRST.
 *   2. If counters are equal, compare `siteId` alphabetically: the HIGHER siteId goes FIRST.
 *
 * Because every replica evaluates this exact total order on the exact same IDs,
 * all replicas place concurrent siblings in the identical order regardless of
 * what order messages arrive over the simulated network.
 *
 * @param {{ siteId: string, counter: number }} idA - First character ID.
 * @param {{ siteId: string, counter: number }} idB - Second character ID.
 * @returns {number} 1 if idA has higher priority (goes first), -1 if idB goes first, 0 if identical.
 */
export function compareIds(idA, idB) {
  if (idA.counter !== idB.counter) {
    return idA.counter > idB.counter ? 1 : -1;
  }

  if (idA.siteId !== idB.siteId) {
    return idA.siteId > idB.siteId ? 1 : -1;
  }

  return 0;
}
