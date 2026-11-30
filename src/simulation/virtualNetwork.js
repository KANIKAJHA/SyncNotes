// FILE: src/simulation/virtualNetwork.js | PURPOSE: Simulates asynchronous message delivery with configurable latency and offline buffering | USED BY: useCollaborativeDoc, BotController, conflictScenarios

import { DEFAULT_MAX_LATENCY_MS, DEFAULT_MIN_LATENCY_MS } from '../constants.js';
import { randomInt } from '../utils/randomUtils.js';

// ===== VIRTUAL NETWORK CLASS =====

/**
 * In-memory message bus connecting ReplicaPeer instances with random latency and offline queues.
 */
export class VirtualNetwork {
  /**
   * @param {{ onOpDelivered?: Function, onQueueChanged?: Function }} [callbacks={}] - Event listeners.
   */
  constructor(callbacks = {}) {
    this.peers = new Map();
    this.offlineInboxByPeer = new Map();
    this.pendingTimers = new Set();
    this.inFlightCount = 0;
    this.minLatencyMs = DEFAULT_MIN_LATENCY_MS;
    this.maxLatencyMs = DEFAULT_MAX_LATENCY_MS;
    this.onOpDelivered = callbacks.onOpDelivered || null;
    this.onQueueChanged = callbacks.onQueueChanged || null;
  }

  /** Register a ReplicaPeer on the virtual network. */
  registerPeer(peer) {
    this.peers.set(peer.siteId, peer);
    if (!this.offlineInboxByPeer.has(peer.siteId)) {
      this.offlineInboxByPeer.set(peer.siteId, []);
    }
  }

  /** Unregister a peer and discard its offline inbox. */
  unregisterPeer(siteId) {
    this.peers.delete(siteId);
    this.offlineInboxByPeer.delete(siteId);
  }

  /** Update simulated delivery latency bounds in milliseconds. */
  setLatencyRange(minMs, maxMs) {
    this.minLatencyMs = Math.max(0, minMs);
    this.maxLatencyMs = Math.max(this.minLatencyMs, maxMs);
  }

  /** Broadcast an operation from `fromSiteId` to every other peer (or queue if offline). */
  send(op, fromSiteId, forcedDelayMs = null) {
    const sender = this.peers.get(fromSiteId);
    if (sender && !sender.online) {
      sender.queueOutgoingOp(op);
      this.notifyQueueChanged();
      return;
    }

    this.peers.forEach((targetPeer, targetSiteId) => {
      if (targetSiteId === fromSiteId) return;
      const opCopy = this.cloneOp(op);

      if (!targetPeer.online) {
        const inbox = this.offlineInboxByPeer.get(targetSiteId) || [];
        inbox.push(opCopy);
        this.offlineInboxByPeer.set(targetSiteId, inbox);
        this.notifyQueueChanged();
        return;
      }

      const delay = forcedDelayMs !== null
        ? forcedDelayMs
        : randomInt(this.minLatencyMs, this.maxLatencyMs);
      this.scheduleDelivery(targetSiteId, opCopy, delay);
    });
  }

  /** Schedule delivery of an op copy to one peer after `delayMs`. */
  scheduleDelivery(targetSiteId, op, delayMs) {
    this.inFlightCount += 1;
    this.notifyQueueChanged();

    const timerId = window.setTimeout(() => {
      this.pendingTimers.delete(timerId);
      this.inFlightCount = Math.max(0, this.inFlightCount - 1);

      const targetPeer = this.peers.get(targetSiteId);
      if (!targetPeer) {
        this.notifyQueueChanged();
        return;
      }
      if (!targetPeer.online) {
        const inbox = this.offlineInboxByPeer.get(targetSiteId) || [];
        inbox.push(op);
        this.offlineInboxByPeer.set(targetSiteId, inbox);
        this.notifyQueueChanged();
        return;
      }

      const result = targetPeer.receiveRemoteOp(op);
      if (this.onOpDelivered) this.onOpDelivered(targetPeer, op, result);
      this.notifyQueueChanged();
    }, delayMs);

    this.pendingTimers.add(timerId);
  }

  /** Toggle online state; when reconnecting, flush outgoing ops and missed incoming ops. */
  setPeerOnline(siteId, isOnline) {
    const peer = this.peers.get(siteId);
    if (!peer || peer.online === isOnline) return;
    peer.online = isOnline;

    if (isOnline) {
      const outgoing = peer.drainOutgoingQueue();
      for (let i = 0; i < outgoing.length; i += 1) {
        this.send(outgoing[i], siteId);
      }
      const missed = this.offlineInboxByPeer.get(siteId) || [];
      this.offlineInboxByPeer.set(siteId, []);
      for (let i = 0; i < missed.length; i += 1) {
        const stagger = Math.min(80 + i * 25, Math.max(this.minLatencyMs, 200));
        this.scheduleDelivery(siteId, missed[i], stagger);
      }
    }
    this.notifyQueueChanged();
  }

  /** Return how many missed operations are waiting for an offline peer. */
  getMissedCount(siteId) {
    const inbox = this.offlineInboxByPeer.get(siteId);
    return inbox ? inbox.length : 0;
  }

  /** Cancel all pending delivery timers and clear offline queues. */
  clearPendingTraffic() {
    this.pendingTimers.forEach((id) => window.clearTimeout(id));
    this.pendingTimers.clear();
    this.inFlightCount = 0;
    this.offlineInboxByPeer.forEach((_, key) => this.offlineInboxByPeer.set(key, []));
    this.notifyQueueChanged();
  }

  /** Deep-clone an operation payload so peers never share mutable references. */
  cloneOp(op) {
    if (op.type === 'insert') {
      return { ...op, id: { ...op.id }, afterId: op.afterId ? { ...op.afterId } : null };
    }
    return { ...op, targetId: { ...op.targetId } };
  }

  /** Notify UI listeners when queue counts change. */
  notifyQueueChanged() {
    if (this.onQueueChanged) this.onQueueChanged(this.inFlightCount);
  }
}
