// FILE: src/simulation/ReplicaPeer.js | PURPOSE: Encapsulates one collaborator's isolated SequenceDocument, clock, queues, and cursor anchors | USED BY: virtualNetwork, useCollaborativeDoc, BotController, conflictScenarios

import { anchorToIndex, anchorsToSelection, indexToAnchor, selectionToAnchors } from '../merge-engine/cursorAnchors.js';
import { applyOperation } from '../merge-engine/applyOperation.js';
import { createCharId } from '../merge-engine/idGenerator.js';
import { LogicalClock } from '../merge-engine/logicalClock.js';
import { createDeleteOp, createInsertOp } from '../merge-engine/operations.js';
import { SequenceDocument } from '../merge-engine/SequenceDocument.js';
import { hashDocument } from '../merge-engine/snapshot.js';
import { generateOpsFromTextChange } from '../merge-engine/textDiff.js';

// ===== REPLICA PEER CLASS =====

/**
 * Isolated replica for one collaborator (user or bot). Never shares document memory with other peers.
 */
export class ReplicaPeer {
  /**
   * @param {object} profile - Collaborator metadata.
   * @param {SequenceDocument} [initialDoc] - Optional starting document to clone.
   * @param {number} [initialClock=0] - Initial logical clock counter.
   */
  constructor(profile, initialDoc = new SequenceDocument(), initialClock = 0) {
    this.profile = { ...profile };
    this.siteId = profile.siteId;
    this.doc = initialDoc.clone();
    this.clock = new LogicalClock(initialClock);
    this.pendingOps = [];
    this.outgoingQueue = [];
    this.online = true;
    this.cursorAnchor = { nodeId: null, side: 'after' };
    this.selectionStartAnchor = null;
    this.selectionEndAnchor = null;
    this.isTyping = false;
    this.lastActiveAt = Date.now();
  }

  /** Replace document state when switching notes or restoring a version. */
  resetDocument(nextDoc, nextClock = 0) {
    this.doc = nextDoc.clone();
    this.clock.setValue(nextClock);
    this.pendingOps = [];
    this.outgoingQueue = [];
    this.cursorAnchor = { nodeId: null, side: 'after' };
    this.selectionStartAnchor = null;
    this.selectionEndAnchor = null;
    this.isTyping = false;
  }

  /** Diff a full textarea edit locally and return generated operations. */
  applyLocalTextChange(newText, caretIndex) {
    const ops = generateOpsFromTextChange(this.doc, this.clock, this.siteId, newText);
    if (typeof caretIndex === 'number') this.setCursorByIndex(caretIndex);
    this.lastActiveAt = Date.now();
    return ops;
  }

  /** Insert one character at `visibleIndex` and return the created insert op. */
  insertCharAt(visibleIndex, charValue) {
    const afterId = this.doc.getIdBeforeVisibleIndex(visibleIndex);
    const id = createCharId(this.siteId, this.clock.tick());
    const op = createInsertOp({ id, afterId, value: charValue, siteId: this.siteId, timestamp: Date.now() });
    this.doc.insertCharacterAfter(op.id, op.value, op.afterId);
    this.cursorAnchor = { nodeId: { ...id }, side: 'after' };
    this.clearSelection();
    this.lastActiveAt = Date.now();
    return op;
  }

  /** Delete the character at `visibleIndex` and return the created delete op. */
  deleteCharAt(visibleIndex) {
    const node = this.doc.getNodeAtVisibleIndex(visibleIndex);
    if (!node) return null;
    this.clock.tick();
    const op = createDeleteOp({ targetId: node.id, siteId: this.siteId, timestamp: Date.now() });
    this.doc.markDeleted(op.targetId);
    this.setCursorByIndex(visibleIndex);
    this.clearSelection();
    this.lastActiveAt = Date.now();
    return op;
  }

  /** Apply an incoming remote operation and synchronize the Lamport-style clock. */
  receiveRemoteOp(op) {
    if (op.type === 'insert' && op.id && typeof op.id.counter === 'number') {
      this.clock.receive(op.id.counter);
    }
    return applyOperation(this.doc, op, this.pendingOps);
  }

  /** Queue an operation created while offline. */
  queueOutgoingOp(op) {
    this.outgoingQueue.push({ ...op });
  }

  /** Drain all queued offline operations in creation order. */
  drainOutgoingQueue() {
    const queued = this.outgoingQueue.slice();
    this.outgoingQueue = [];
    return queued;
  }

  /** Anchor the cursor at a visible text index. */
  setCursorByIndex(visibleIndex) {
    this.cursorAnchor = indexToAnchor(this.doc, visibleIndex, 'after');
    this.lastActiveAt = Date.now();
  }

  /** Anchor a selection range from visible start/end indices. */
  setSelectionByRange(startIndex, endIndex) {
    if (startIndex === endIndex) {
      this.clearSelection();
      return;
    }
    const { startAnchor, endAnchor } = selectionToAnchors(this.doc, startIndex, endIndex);
    this.selectionStartAnchor = startAnchor;
    this.selectionEndAnchor = endAnchor;
    this.lastActiveAt = Date.now();
  }

  /** Clear active selection anchors. */
  clearSelection() {
    this.selectionStartAnchor = null;
    this.selectionEndAnchor = null;
  }

  /** Resolve current cursor anchor to a visible index. */
  getCursorIndex() {
    return anchorToIndex(this.doc, this.cursorAnchor);
  }

  /** Resolve selection anchors to `{ start, end }` or null. */
  getSelectionRange() {
    if (!this.selectionStartAnchor || !this.selectionEndAnchor) return null;
    const range = anchorsToSelection(this.doc, this.selectionStartAnchor, this.selectionEndAnchor);
    return range.start >= range.end ? null : range;
  }

  /** Return deterministic 8-char convergence hash of this replica. */
  getHash() {
    return hashDocument(this.doc);
  }
}
