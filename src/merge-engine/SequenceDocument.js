// FILE: src/merge-engine/SequenceDocument.js | PURPOSE: Pure data structure storing ordered character nodes with tombstones and deterministic merge insertion | USED BY: applyOperation, cursorAnchors, textDiff, snapshot, ReplicaPeer

import { compareIds } from './compareIds.js';
import { serializeId } from './idGenerator.js';

// ===== SEQUENCE DOCUMENT CLASS =====

/**
 * Stores one replica's character nodes linked by `afterId`.
 * Deleted characters remain as tombstones (`deleted: true`) so concurrent edits and anchors stay valid.
 */
export class SequenceDocument {
  /**
   * @param {Array<object>} [initialNodes=[]] - Optional starting nodes to clone.
   */
  constructor(initialNodes = []) {
    this.nodes = initialNodes.map((node) => ({
      id: { ...node.id },
      value: node.value,
      afterId: node.afterId ? { ...node.afterId } : null,
      deleted: Boolean(node.deleted),
    }));
    this.indexById = new Map();
    this.rebuildIndex();
  }

  /**
   * Rebuild the ID-to-array-index lookup table after an insertion shifts positions.
   * @returns {void}
   */
  rebuildIndex() {
    this.indexById.clear();
    for (let i = 0; i < this.nodes.length; i += 1) {
      this.indexById.set(serializeId(this.nodes[i].id), i);
    }
  }

  /**
   * Check whether a node ID exists in this document (live or tombstone).
   * @param {{ siteId: string, counter: number } | null} id - Character ID or null for root.
   * @returns {boolean} True if present.
   */
  hasNode(id) {
    return id === null ? true : this.indexById.has(serializeId(id));
  }

  /**
   * Retrieve a node by its character ID.
   * @param {{ siteId: string, counter: number }} id - Character ID to find.
   * @returns {object | null} Node object or null.
   */
  getNode(id) {
    if (!id) return null;
    const index = this.indexById.get(serializeId(id));
    return index === undefined ? null : this.nodes[index];
  }

  /**
   * Find the array index of a character ID, or -1 for the root anchor (null).
   * @param {{ siteId: string, counter: number } | null} id - Character ID or null.
   * @returns {number | undefined} Array index, -1 for null, or undefined if missing.
   */
  getNodeIndex(id) {
    return id === null ? -1 : this.indexById.get(serializeId(id));
  }

  /**
   * Insert a character after `afterId` using the deterministic tie-break rule (commutative & idempotent).
   * Scans past higher-priority siblings and their subtrees; stops at lower-priority siblings
   * or when encountering a node anchored strictly before `afterId` (end of subtree).
   * @param {{ siteId: string, counter: number }} id - Unique character ID.
   * @param {string} value - Single character string.
   * @param {{ siteId: string, counter: number } | null} afterId - Parent character ID or null.
   * @returns {boolean} True if inserted; false if duplicate or missing afterId.
   */
  insertCharacterAfter(id, value, afterId) {
    if (this.hasNode(id)) return false;
    const afterIndex = this.getNodeIndex(afterId);
    if (afterIndex === undefined) return false;

    let insertPosition = afterIndex + 1;
    while (insertPosition < this.nodes.length) {
      const currentNode = this.nodes[insertPosition];
      const currentAfterIndex = this.getNodeIndex(currentNode.afterId);
      // Anchored before our parent -> our subtree ended.
      if (currentAfterIndex < afterIndex) break;
      // Direct sibling: higher ID goes first.
      if (currentAfterIndex === afterIndex && compareIds(currentNode.id, id) <= 0) break;
      insertPosition += 1;
    }

    this.nodes.splice(insertPosition, 0, {
      id: { siteId: id.siteId, counter: id.counter },
      value,
      afterId: afterId ? { siteId: afterId.siteId, counter: afterId.counter } : null,
      deleted: false,
    });
    this.rebuildIndex();
    return true;
  }

  /**
   * Mark a character node as deleted (tombstone). Idempotent for already-deleted nodes.
   * @param {{ siteId: string, counter: number }} targetId - ID of character to delete.
   * @returns {boolean} True if transitioned from live to deleted.
   */
  markDeleted(targetId) {
    const node = this.getNode(targetId);
    if (!node || node.deleted) return false;
    node.deleted = true;
    return true;
  }

  /**
   * Return all non-deleted nodes in document order.
   * @returns {Array<object>} Visible nodes.
   */
  getVisibleNodes() {
    return this.nodes.filter((node) => !node.deleted);
  }

  /**
   * Concatenate all non-deleted characters into the visible string.
   * @returns {string} Visible document text.
   */
  getVisibleText() {
    let text = '';
    for (let i = 0; i < this.nodes.length; i += 1) {
      if (!this.nodes[i].deleted) text += this.nodes[i].value;
    }
    return text;
  }

  /**
   * Count non-deleted visible characters.
   * @returns {number} Visible text length.
   */
  getVisibleLength() {
    let count = 0;
    for (let i = 0; i < this.nodes.length; i += 1) {
      if (!this.nodes[i].deleted) count += 1;
    }
    return count;
  }

  /**
   * Find the node at a 0-based visible text index.
   * @param {number} visibleIndex - Index in visible text.
   * @returns {object | null} Node or null if out of range.
   */
  getNodeAtVisibleIndex(visibleIndex) {
    if (visibleIndex < 0) return null;
    let seen = 0;
    for (let i = 0; i < this.nodes.length; i += 1) {
      if (!this.nodes[i].deleted) {
        if (seen === visibleIndex) return this.nodes[i];
        seen += 1;
      }
    }
    return null;
  }

  /**
   * Look up the character ID immediately before a visible cursor offset (or null at index 0).
   * @param {number} visibleIndex - Cursor offset in visible text.
   * @returns {{ siteId: string, counter: number } | null} Preceding character ID or null.
   */
  getIdBeforeVisibleIndex(visibleIndex) {
    if (visibleIndex <= 0) return null;
    const prevNode = this.getNodeAtVisibleIndex(visibleIndex - 1);
    if (prevNode) return { ...prevNode.id };
    const visible = this.getVisibleNodes();
    return visible.length > 0 ? { ...visible[visible.length - 1].id } : null;
  }

  /**
   * Return an independent deep copy of this document.
   * @returns {SequenceDocument} Cloned document.
   */
  clone() {
    return new SequenceDocument(this.nodes);
  }

  /**
   * Return total, visible, and tombstone node counts.
   * @returns {{ totalNodes: number, visibleCount: number, tombstoneCount: number }} Stats.
   */
  getStats() {
    const visibleCount = this.getVisibleLength();
    return { totalNodes: this.nodes.length, visibleCount, tombstoneCount: this.nodes.length - visibleCount };
  }
}
