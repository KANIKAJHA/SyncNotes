// FILE: src/merge-engine/cursorAnchors.js | PURPOSE: Converts numeric visible cursor/selection offsets into stable node-ID anchors and back | USED BY: ReplicaPeer, useCollaborativeDoc, usePresence, BotController

// ===== CURSOR ANCHOR CONVERSION =====

/**
 * Convert a 0-based visible cursor index into a stable anchor tied to a character ID.
 * Anchors survive concurrent inserts and deletes made earlier in the document because
 * tombstones keep the referenced character ID inside SequenceDocument forever.
 *
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Current SequenceDocument.
 * @param {number} visibleIndex - Cursor position in visible text (0..visibleLength).
 * @param {'before' | 'after'} [side='after'] - Whether anchor sits before or after the node.
 * @returns {{ nodeId: { siteId: string, counter: number } | null, side: 'before' | 'after' }} Stable anchor.
 */
export function indexToAnchor(doc, visibleIndex, side = 'after') {
  const visibleNodes = doc.getVisibleNodes();
  const clamped = Math.max(0, Math.min(visibleIndex, visibleNodes.length));

  if (side === 'before') {
    if (clamped >= visibleNodes.length) {
      // End of document has no character after it; anchor after the last visible node instead.
      const last = visibleNodes[visibleNodes.length - 1];
      return { nodeId: last ? { ...last.id } : null, side: 'after' };
    }
    return { nodeId: { ...visibleNodes[clamped].id }, side: 'before' };
  }

  // Default ('after'): index 0 anchors at document root (null); index k anchors after visibleNodes[k - 1].
  if (clamped === 0) {
    return { nodeId: null, side: 'after' };
  }
  return { nodeId: { ...visibleNodes[clamped - 1].id }, side: 'after' };
}

/**
 * Resolve a stable anchor back into a 0-based visible cursor index on the given document.
 *
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Current SequenceDocument.
 * @param {{ nodeId: { siteId: string, counter: number } | null, side: 'before' | 'after' } | null} anchor - Saved anchor.
 * @returns {number} Visible cursor index clamped to [0, visibleLength].
 */
export function anchorToIndex(doc, anchor) {
  if (!anchor || anchor.nodeId === null) {
    return 0;
  }

  const targetIndex = doc.getNodeIndex(anchor.nodeId);
  if (targetIndex === undefined) {
    // If the referenced node has not arrived at this replica yet, safely fall back to 0.
    return 0;
  }

  // Count how many non-deleted nodes appear before (or up through) the anchored node.
  let visibleCount = 0;
  const limit = anchor.side === 'before' ? targetIndex : targetIndex + 1;

  for (let i = 0; i < limit && i < doc.nodes.length; i += 1) {
    if (!doc.nodes[i].deleted) {
      visibleCount += 1;
    }
  }

  return visibleCount;
}

// ===== SELECTION RANGE ANCHORS =====

/**
 * Convert a [startIndex, endIndex] visible text selection into a pair of stable anchors.
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Current SequenceDocument.
 * @param {number} startIndex - Selection start in visible text.
 * @param {number} endIndex - Selection end in visible text.
 * @returns {{ startAnchor: { nodeId: object|null, side: string }, endAnchor: { nodeId: object|null, side: string } }} Anchor pair.
 */
export function selectionToAnchors(doc, startIndex, endIndex) {
  const orderedStart = Math.min(startIndex, endIndex);
  const orderedEnd = Math.max(startIndex, endIndex);
  return {
    startAnchor: indexToAnchor(doc, orderedStart, 'after'),
    endAnchor: indexToAnchor(doc, orderedEnd, 'after'),
  };
}

/**
 * Resolve a pair of selection anchors back into ordered visible indices { start, end }.
 * @param {import('./SequenceDocument.js').SequenceDocument} doc - Current SequenceDocument.
 * @param {{ nodeId: object|null, side: string } | null} startAnchor - Start anchor.
 * @param {{ nodeId: object|null, side: string } | null} endAnchor - End anchor.
 * @returns {{ start: number, end: number }} Resolved visible selection bounds.
 */
export function anchorsToSelection(doc, startAnchor, endAnchor) {
  const rawStart = anchorToIndex(doc, startAnchor);
  const rawEnd = anchorToIndex(doc, endAnchor);
  return {
    start: Math.min(rawStart, rawEnd),
    end: Math.max(rawStart, rawEnd),
  };
}
