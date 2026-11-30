// FILE: src/merge-engine/snapshot.js | PURPOSE: Serializes, deserializes, seeds, and hashes SequenceDocuments for persistence and convergence checks | USED BY: ReplicaPeer, storage, useVersionHistory, ConvergenceIndicator

import { createCharId } from './idGenerator.js';
import { SequenceDocument } from './SequenceDocument.js';

// ===== SNAPSHOT SERIALIZATION =====

/**
 * Convert a SequenceDocument and its clock into a plain JSON-safe snapshot object.
 * @param {SequenceDocument} doc - Document to serialize.
 * @param {number} clockValue - Replica's current logical clock counter.
 * @returns {{ formatVersion: number, clock: number, nodes: Array<object> }} Plain snapshot object.
 */
export function serializeDocument(doc, clockValue = 0) {
  return {
    formatVersion: 1,
    clock: clockValue,
    nodes: doc.nodes.map((node) => ({
      id: { siteId: node.id.siteId, counter: node.id.counter },
      value: node.value,
      afterId: node.afterId ? { siteId: node.afterId.siteId, counter: node.afterId.counter } : null,
      deleted: Boolean(node.deleted),
    })),
  };
}

/**
 * Reconstruct a SequenceDocument and clock value from a serialized snapshot object.
 * @param {{ formatVersion?: number, clock?: number, nodes?: Array<object> } | null} snapshotData - Saved snapshot.
 * @returns {{ doc: SequenceDocument, clock: number }} Rebuilt document and clock counter.
 */
export function deserializeDocument(snapshotData) {
  if (!snapshotData || !Array.isArray(snapshotData.nodes)) {
    return { doc: new SequenceDocument(), clock: 0 };
  }
  const doc = new SequenceDocument(snapshotData.nodes);
  const clock = Number.isInteger(snapshotData.clock) ? snapshotData.clock : 0;
  return { doc, clock };
}

/**
 * Build a deterministic initial SequenceDocument from a plain seed string.
 * Every replica initialized from the same seed string produces identical node IDs,
 * ensuring all peers start from a shared baseline without needing initial network ops.
 *
 * @param {string} text - Initial note body text.
 * @param {string} [seedSiteId='seed'] - Site ID prefix assigned to seeded characters.
 * @returns {{ doc: SequenceDocument, clock: number }} Seeded document and final counter.
 */
export function createDocumentFromSeedText(text, seedSiteId = 'seed') {
  const doc = new SequenceDocument();
  let afterId = null;
  let counter = 0;

  for (let i = 0; i < text.length; i += 1) {
    counter += 1;
    const id = createCharId(seedSiteId, counter);
    doc.insertCharacterAfter(id, text[i], afterId);
    afterId = id;
  }

  return { doc, clock: counter };
}

// ===== DETERMINISTIC HASHING =====

/**
 * Compute an 8-character uppercase hexadecimal FNV-1a hash of the document's visible text
 * and live node ID sequence. Used by the ConvergenceIndicator to prove all replicas match.
 *
 * @param {SequenceDocument} doc - Document to hash.
 * @returns {string} 8-character hex digest (e.g. "A3F09C12").
 */
export function hashDocument(doc) {
  const visibleNodes = doc.getVisibleNodes();
  let hash = 0x811c9dc5;

  for (let i = 0; i < visibleNodes.length; i += 1) {
    const node = visibleNodes[i];
    const token = `${node.value}:${node.id.siteId}:${node.id.counter}|`;
    for (let j = 0; j < token.length; j += 1) {
      hash ^= token.charCodeAt(j);
      // 32-bit FNV-1a prime multiplication via bit shifts.
      hash = Math.imul(hash, 0x01000193);
    }
  }

  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}
