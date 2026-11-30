// FILE: src/merge-engine/operations.js | PURPOSE: Creates and validates insert and delete operation objects exchanged between replicas | USED BY: applyOperation, textDiff, ReplicaPeer, BotController, conflictScenarios

import { isValidId } from './idGenerator.js';

// ===== OPERATION FACTORIES =====

/**
 * Create a character insertion operation.
 * @param {object} params - Insertion parameters.
 * @param {{ siteId: string, counter: number }} params.id - Unique ID for the inserted character.
 * @param {{ siteId: string, counter: number } | null} params.afterId - Preceding character ID, or null for start.
 * @param {string} params.value - Single character string being inserted.
 * @param {string} params.siteId - Site ID of the authoring replica.
 * @param {number} [params.timestamp=Date.now()] - Wall-clock timestamp for logs/UI display.
 * @returns {{ type: 'insert', id: {siteId: string, counter: number}, afterId: {siteId: string, counter: number}|null, value: string, siteId: string, timestamp: number }} Insert operation.
 */
export function createInsertOp({ id, afterId, value, siteId, timestamp = Date.now() }) {
  return {
    type: 'insert',
    id: { siteId: id.siteId, counter: id.counter },
    afterId: afterId ? { siteId: afterId.siteId, counter: afterId.counter } : null,
    value,
    siteId,
    timestamp,
  };
}

/**
 * Create a character deletion operation targeting an existing node ID.
 * @param {object} params - Deletion parameters.
 * @param {{ siteId: string, counter: number }} params.targetId - ID of the character to mark deleted.
 * @param {string} params.siteId - Site ID of the deleting replica.
 * @param {number} [params.timestamp=Date.now()] - Wall-clock timestamp for logs/UI display.
 * @returns {{ type: 'delete', targetId: {siteId: string, counter: number}, siteId: string, timestamp: number }} Delete operation.
 */
export function createDeleteOp({ targetId, siteId, timestamp = Date.now() }) {
  return {
    type: 'delete',
    targetId: { siteId: targetId.siteId, counter: targetId.counter },
    siteId,
    timestamp,
  };
}

// ===== OPERATION VALIDATION =====

/**
 * Verify that an operation object has all required fields and valid types.
 * @param {unknown} op - Operation candidate to validate.
 * @returns {{ valid: boolean, reason?: string }} Validation result.
 */
export function validateOperation(op) {
  if (!op || typeof op !== 'object') {
    return { valid: false, reason: 'Operation must be a non-null object' };
  }
  if (typeof op.siteId !== 'string' || op.siteId.length === 0) {
    return { valid: false, reason: 'Operation missing valid siteId' };
  }
  if (typeof op.timestamp !== 'number' || Number.isNaN(op.timestamp)) {
    return { valid: false, reason: 'Operation missing numeric timestamp' };
  }

  if (op.type === 'insert') {
    if (!isValidId(op.id)) {
      return { valid: false, reason: 'Insert operation missing valid id' };
    }
    if (op.afterId !== null && !isValidId(op.afterId)) {
      return { valid: false, reason: 'Insert operation has invalid afterId' };
    }
    if (typeof op.value !== 'string' || op.value.length !== 1) {
      return { valid: false, reason: 'Insert operation value must be a single character' };
    }
    return { valid: true };
  }

  if (op.type === 'delete') {
    if (!isValidId(op.targetId)) {
      return { valid: false, reason: 'Delete operation missing valid targetId' };
    }
    return { valid: true };
  }

  return { valid: false, reason: `Unknown operation type: ${String(op.type)}` };
}
