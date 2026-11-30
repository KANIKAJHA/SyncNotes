// FILE: src/merge-engine/applyOperation.js | PURPOSE: Applies local or remote operations idempotently with an out-of-order pending buffer | USED BY: ReplicaPeer, snapshot, conflictScenarios

import { MAX_PENDING_OPS_RETRY_ROUNDS } from '../constants.js';
import { validateOperation } from './operations.js';

// ===== SINGLE OPERATION APPLICATION =====

/**
 * Check whether an operation's prerequisite node is already present in the document.
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Target document.
 * @param {object} op - Validated insert or delete operation.
 * @returns {boolean} True if all dependencies exist in doc.
 */
function hasDependencies(doc, op) {
  if (op.type === 'insert') {
    return doc.hasNode(op.afterId);
  }
  if (op.type === 'delete') {
    return doc.hasNode(op.targetId);
  }
  return false;
}

/**
 * Apply a single already-validated operation whose dependencies exist.
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Target document.
 * @param {object} op - Validated operation.
 * @returns {{ changed: boolean, duplicate: boolean }} Outcome details.
 */
function executeOperation(doc, op) {
  if (op.type === 'insert') {
    if (doc.hasNode(op.id)) {
      // Idempotency: seeing the same insert twice leaves the document untouched.
      return { changed: false, duplicate: true };
    }
    const inserted = doc.insertCharacterAfter(op.id, op.value, op.afterId);
    return { changed: inserted, duplicate: false };
  }

  if (op.type === 'delete') {
    const node = doc.getNode(op.targetId);
    if (node && node.deleted) {
      // Idempotency: deleting an already-deleted tombstone is a safe no-op.
      return { changed: false, duplicate: true };
    }
    const deleted = doc.markDeleted(op.targetId);
    return { changed: deleted, duplicate: false };
  }

  return { changed: false, duplicate: false };
}

// ===== PUBLIC APPLY & BUFFER FLUSH =====

/**
 * Apply an operation to a SequenceDocument, buffering it if dependencies have not arrived yet.
 * Whenever an op succeeds, any buffered pendingOps whose dependencies are now met are flushed.
 *
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Replica's SequenceDocument.
 * @param {object} op - Incoming or local operation.
 * @param {Array<object>} [pendingOps=[]] - Mutable buffer holding out-of-order operations.
 * @returns {{ applied: boolean, duplicate: boolean, buffered: boolean, flushedCount: number, error?: string }} Result summary.
 */
export function applyOperation(doc, op, pendingOps = []) {
  const check = validateOperation(op);
  if (!check.valid) {
    return { applied: false, duplicate: false, buffered: false, flushedCount: 0, error: check.reason };
  }

  // Idempotency fast-path before checking dependencies for inserts.
  if (op.type === 'insert' && doc.hasNode(op.id)) {
    return { applied: false, duplicate: true, buffered: false, flushedCount: 0 };
  }

  if (!hasDependencies(doc, op)) {
    // Store a shallow copy so network delays/mutations cannot alter the buffered op.
    pendingOps.push({ ...op });
    return { applied: false, duplicate: false, buffered: true, flushedCount: 0 };
  }

  const outcome = executeOperation(doc, op);
  const flushedCount = outcome.changed ? flushPendingOperations(doc, pendingOps) : 0;

  return {
    applied: outcome.changed,
    duplicate: outcome.duplicate,
    buffered: false,
    flushedCount,
  };
}

/**
 * Repeatedly scan `pendingOps` and apply any operation whose dependencies are now satisfied.
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Replica's SequenceDocument.
 * @param {Array<object>} pendingOps - Mutable queue of waiting operations.
 * @returns {number} Number of buffered operations applied during this flush.
 */
export function flushPendingOperations(doc, pendingOps) {
  let totalFlushed = 0;
  let round = 0;
  let madeProgress = true;

  while (madeProgress && pendingOps.length > 0 && round < MAX_PENDING_OPS_RETRY_ROUNDS) {
    madeProgress = false;
    round += 1;

    for (let i = 0; i < pendingOps.length; i += 1) {
      const candidate = pendingOps[i];
      if (!hasDependencies(doc, candidate)) {
        continue;
      }

      // Remove from pending buffer and execute immediately.
      pendingOps.splice(i, 1);
      i -= 1;

      const outcome = executeOperation(doc, candidate);
      if (outcome.changed) {
        totalFlushed += 1;
        madeProgress = true;
      }
    }
  }

  return totalFlushed;
}

/**
 * Apply an array of operations in sequence, returning a summary of applied and buffered counts.
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Target SequenceDocument.
 * @param {Array<object>} ops - List of operations to apply.
 * @param {Array<object>} [pendingOps=[]] - Mutable out-of-order buffer.
 * @returns {{ appliedCount: number, bufferedCount: number, duplicateCount: number }} Batch stats.
 */
export function applyOperationsBatch(doc, ops, pendingOps = []) {
  let appliedCount = 0;
  let bufferedCount = 0;
  let duplicateCount = 0;

  for (let i = 0; i < ops.length; i += 1) {
    const res = applyOperation(doc, ops[i], pendingOps);
    if (res.applied) {
      appliedCount += 1 + res.flushedCount;
    } else if (res.buffered) {
      bufferedCount += 1;
    } else if (res.duplicate) {
      duplicateCount += 1;
    }
  }

  return { appliedCount, bufferedCount, duplicateCount };
}
