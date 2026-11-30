// FILE: src/merge-engine/textDiff.js | PURPOSE: Converts textarea string changes into ordered delete and insert operations | USED BY: ReplicaPeer, useCollaborativeDoc

import { createCharId } from './idGenerator.js';
import { createDeleteOp, createInsertOp } from './operations.js';

// ===== STRING DIFF HELPER =====

/**
 * Find the single contiguous changed region between `oldText` and `newText`
 * using longest common prefix and longest common suffix scanning.
 * Works cleanly for single keystrokes, paste, cut, selection replacement, and browser undo/redo.
 *
 * @param {string} oldText - Text before the user's edit.
 * @param {string} newText - Text after the user's edit.
 * @returns {{ start: number, deletedCount: number, insertedText: string }} Minimal edit span.
 */
export function computeTextDiff(oldText, newText) {
  if (oldText === newText) {
    return { start: 0, deletedCount: 0, insertedText: '' };
  }

  let prefixLen = 0;
  const minLength = Math.min(oldText.length, newText.length);

  // Scan forward while characters match.
  while (prefixLen < minLength && oldText[prefixLen] === newText[prefixLen]) {
    prefixLen += 1;
  }

  let suffixLen = 0;
  const maxSuffix = minLength - prefixLen;

  // Scan backward without crossing into the already-matched prefix.
  while (
    suffixLen < maxSuffix &&
    oldText[oldText.length - 1 - suffixLen] === newText[newText.length - 1 - suffixLen]
  ) {
    suffixLen += 1;
  }

  const deletedCount = oldText.length - prefixLen - suffixLen;
  const insertedText = newText.slice(prefixLen, newText.length - suffixLen);

  return {
    start: prefixLen,
    deletedCount,
    insertedText,
  };
}

// ===== DIFF TO OPERATIONS =====

/**
 * Diff `newText` against `doc.getVisibleText()`, generate the corresponding delete and insert
 * operations, and apply them immediately to `doc` while advancing `clock`.
 *
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Local replica's SequenceDocument (mutated in place).
 * @param {import('./logicalClock.js').LogicalClock} clock - Local replica's logical clock (mutated in place).
 * @param {string} siteId - Local replica's unique siteId.
 * @param {string} newText - Updated string from the textarea.
 * @returns {Array<object>} Ordered array of generated delete/insert operation objects.
 */
export function generateOpsFromTextChange(doc, clock, siteId, newText) {
  const oldText = doc.getVisibleText();
  const { start, deletedCount, insertedText } = computeTextDiff(oldText, newText);

  if (deletedCount === 0 && insertedText.length === 0) {
    return [];
  }

  const generatedOps = [];
  const timestamp = Date.now();

  // Step 1: Collect target IDs for deleted characters BEFORE mutating doc, then mark each deleted.
  if (deletedCount > 0) {
    const targets = [];
    for (let offset = 0; offset < deletedCount; offset += 1) {
      const node = doc.getNodeAtVisibleIndex(start + offset);
      if (node) {
        targets.push({ ...node.id });
      }
    }

    for (let i = 0; i < targets.length; i += 1) {
      clock.tick();
      const deleteOp = createDeleteOp({
        targetId: targets[i],
        siteId,
        timestamp,
      });
      doc.markDeleted(deleteOp.targetId);
      generatedOps.push(deleteOp);
    }
  }

  // Step 2: Insert each new character, chaining `afterId` from the preceding character.
  if (insertedText.length > 0) {
    let currentAfterId = doc.getIdBeforeVisibleIndex(start);

    for (let i = 0; i < insertedText.length; i += 1) {
      const counter = clock.tick();
      const charId = createCharId(siteId, counter);
      const charValue = insertedText[i];

      const insertOp = createInsertOp({
        id: charId,
        afterId: currentAfterId,
        value: charValue,
        siteId,
        timestamp,
      });

      doc.insertCharacterAfter(insertOp.id, insertOp.value, insertOp.afterId);
      generatedOps.push(insertOp);

      // Next character in a multi-character paste sits right after the character we just inserted.
      currentAfterId = charId;
    }
  }

  return generatedOps;
}
