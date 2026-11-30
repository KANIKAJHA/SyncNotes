// FILE: src/hooks/usePresence.js | PURPOSE: Derives per-peer text, presence, cursor projections, and convergence hashes from ReplicaPeers | USED BY: useCollaborativeDoc

import { USER_SITE_ID } from '../constants.js';

// ===== LOG & PRESENCE SNAPSHOT HELPERS =====

/**
 * Format an operation into a compact UI log entry for OperationLog.
 * @param {import('../simulation/ReplicaPeer.js').ReplicaPeer} peer - Author peer.
 * @param {object} op - Insert or delete operation.
 * @param {string} [suffix=''] - Optional tag such as " (queued)".
 * @returns {object} Formatted log entry.
 */
export function formatOpLogEntry(peer, op, suffix = '') {
  const label = op.type === 'insert'
    ? (op.value === '\n' ? '\\n' : op.value === ' ' ? 'space' : `'${op.value}'`)
    : `#${op.targetId.siteId}:${op.targetId.counter}`;
  return {
    id: `${op.siteId}-${op.timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    siteId: peer.siteId,
    authorName: peer.profile.name,
    authorColor: peer.profile.color,
    type: op.type,
    detail: `${label}${suffix}`,
    timestamp: op.timestamp || Date.now(),
  };
}

/**
 * Project one anchor onto a target SequenceDocument, returning its visible character index.
 * @param {object | null} anchor - `{ nodeId, side }` anchor.
 * @param {import('../merge-engine/SequenceDocument.js').SequenceDocument} targetDoc - Viewer's document.
 * @param {number} fallbackIndex - Fallback if referenced node has not arrived yet.
 * @returns {number} Visible index on `targetDoc`.
 */
function projectAnchorToDoc(anchor, targetDoc, fallbackIndex = 0) {
  if (!anchor || anchor.nodeId === null) {
    return 0;
  }
  if (!targetDoc.hasNode(anchor.nodeId)) {
    return Math.min(fallbackIndex, targetDoc.getVisibleLength());
  }
  let count = 0;
  const idx = targetDoc.getNodeIndex(anchor.nodeId);
  const limit = anchor.side === 'before' ? idx : idx + 1;
  for (let i = 0; i < limit && i < targetDoc.nodes.length; i += 1) {
    if (!targetDoc.nodes[i].deleted) {
      count += 1;
    }
  }
  return count;
}

/**
 * Project a peer's selection anchors onto a target SequenceDocument.
 * @param {import('../simulation/ReplicaPeer.js').ReplicaPeer} peer - Remote peer.
 * @param {import('../merge-engine/SequenceDocument.js').SequenceDocument} targetDoc - Viewer's document.
 * @returns {{ start: number, end: number } | null} Projected selection range or null.
 */
function projectSelectionToDoc(peer, targetDoc) {
  if (!peer.selectionStartAnchor || !peer.selectionEndAnchor) {
    return null;
  }
  const { selectionStartAnchor: sAnchor, selectionEndAnchor: eAnchor } = peer;
  if (
    (sAnchor.nodeId && !targetDoc.hasNode(sAnchor.nodeId)) ||
    (eAnchor.nodeId && !targetDoc.hasNode(eAnchor.nodeId))
  ) {
    return null;
  }
  const start = projectAnchorToDoc(sAnchor, targetDoc, 0);
  const end = projectAnchorToDoc(eAnchor, targetDoc, 0);
  return start < end ? { start, end } : null;
}

/**
 * Build remote cursor/selection overlays projected specifically onto `ownerSiteId`'s document.
 * This allows multiple interactive collaborator panes to each display accurate remote carets.
 *
 * @param {Array<import('../simulation/ReplicaPeer.js').ReplicaPeer>} peers - All peers.
 * @param {string} ownerSiteId - Site ID of the editor pane requesting remote cursors.
 * @returns {Array<object>} Remote peer overlay descriptors for that pane.
 */
export function buildRemoteCursorsForPeer(peers, ownerSiteId) {
  const ownerPeer = peers.find((p) => p.siteId === ownerSiteId);
  if (!ownerPeer) return [];

  const result = [];
  for (let i = 0; i < peers.length; i += 1) {
    const peer = peers[i];
    if (peer.siteId === ownerSiteId || !peer.online) continue;

    // Only project live cursor when both the viewer and remote peer are online.
    const cursorIndex = ownerPeer.online
      ? projectAnchorToDoc(peer.cursorAnchor, ownerPeer.doc, peer.getCursorIndex())
      : peer.getCursorIndex();
    const selectionRange = ownerPeer.online
      ? projectSelectionToDoc(peer, ownerPeer.doc)
      : null;

    result.push({
      siteId: peer.siteId,
      name: peer.profile.name,
      color: peer.profile.color,
      isTyping: peer.isTyping,
      online: peer.online,
      cursorIndex,
      selectionRange,
    });
  }
  return result;
}

/**
 * Extract plain UI-ready presence, per-peer texts, and replica convergence objects.
 * @param {Array<import('../simulation/ReplicaPeer.js').ReplicaPeer>} peers - All registered peers.
 * @param {import('../simulation/virtualNetwork.js').VirtualNetwork} network - Active VirtualNetwork.
 * @returns {{ presencePeers: Array<object>, replicaStates: Array<object>, peerTexts: Record<string, string> }} Derived UI state.
 */
export function buildPresenceSnapshot(peers, network) {
  const presencePeers = [];
  const replicaStates = [];
  const peerTexts = {};

  for (let i = 0; i < peers.length; i += 1) {
    const peer = peers[i];
    const missedCount = network ? network.getMissedCount(peer.siteId) : 0;
    const hash = peer.getHash();
    peerTexts[peer.siteId] = peer.doc.getVisibleText();

    presencePeers.push({
      siteId: peer.siteId,
      name: peer.profile.name,
      email: peer.profile.email || '',
      color: peer.profile.color,
      avatar: peer.profile.avatar,
      role: peer.profile.role,
      description: peer.profile.description,
      online: peer.online,
      isTyping: peer.isTyping,
      isUser: peer.siteId === USER_SITE_ID,
      cursorIndex: peer.getCursorIndex(),
      selectionRange: peer.getSelectionRange(),
      lastActiveAt: peer.lastActiveAt,
      missedCount,
      outgoingCount: peer.outgoingQueue.length,
    });

    replicaStates.push({
      siteId: peer.siteId,
      name: peer.profile.name,
      color: peer.profile.color,
      online: peer.online,
      hash,
      visibleLength: peer.doc.getVisibleLength(),
      pendingOpsCount: peer.pendingOps.length,
      outgoingCount: peer.outgoingQueue.length,
      missedCount,
    });
  }

  return { presencePeers, replicaStates, peerTexts };
}
