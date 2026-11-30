// FILE: src/simulation/conflictScenarios.js | PURPOSE: Provides one-click scripted conflict demos proving merge convergence under concurrency, latency, and offline edits | USED BY: ScenarioButtons, useCollaborativeDoc

import { SCENARIO_RECONNECT_DELAY_MS, SCENARIO_STEP_DELAY_MS } from '../constants.js';
import { createCharId } from '../merge-engine/idGenerator.js';
import { createInsertOp } from '../merge-engine/operations.js';

// ===== DEMO SCENARIO DEFINITIONS =====

export const CONFLICT_SCENARIOS = [
  { id: 'concurrent-same-spot', label: 'Simultaneous Insert', description: 'Ava and Ben insert at the exact same position and clock tick.' },
  { id: 'offline-reconnect', label: 'Offline & Reconnect', description: 'Ben goes offline, edits locally, then reconnects and merges.' },
  { id: 'out-of-order-burst', label: 'Out-of-Order Packets', description: 'Delivers child chars before parent so pendingOps resolves them.' },
  { id: 'competing-delete-insert', label: 'Delete vs. Insert', description: 'Ava deletes a char while Ben inserts right after its tombstone.' },
];

// ===== SCENARIO RUNNER =====

/** Build a sequential insert burst targeting `startAfterId` from a given peer. */
function buildChainedInserts(peer, text, startAfterId, startingCounter) {
  let afterId = startAfterId;
  return text.split('').map((ch, idx) => {
    const op = createInsertOp({
      id: createCharId(peer.siteId, startingCounter + idx),
      afterId,
      value: ch,
      siteId: peer.siteId,
    });
    afterId = op.id;
    return op;
  });
}

/**
 * Execute one of the four scripted conflict scenarios on active peers and VirtualNetwork.
 * @param {string} scenarioId - Scenario key from CONFLICT_SCENARIOS.
 * @param {object} context - Simulation references `{ peers, network, onPeerOp, onStatusNotice }`.
 * @returns {Function} Cleanup callback cancelling scheduled timers.
 */
export function runConflictScenario(scenarioId, context) {
  const { peers, network, onPeerOp, onStatusNotice } = context;
  const timers = [];
  const bots = peers.filter((p) => p.siteId !== 'user');
  const peerA = bots[0] || peers[0];
  const peerB = bots[1] || peers[0];
  const schedule = (fn, delay) => timers.push(window.setTimeout(fn, delay));

  if (scenarioId === 'concurrent-same-spot' && peerA && peerB) {
    network.setPeerOnline(peerA.siteId, true);
    network.setPeerOnline(peerB.siteId, true);
    const sharedAfterId = peerA.doc.getIdBeforeVisibleIndex(Math.min(peerA.doc.getVisibleLength(), 12));
    const sharedClock = Math.max(peerA.clock.getValue(), peerB.clock.getValue()) + 1;
    const opsA = buildChainedInserts(peerA, '[Ava]', sharedAfterId, sharedClock);
    const opsB = buildChainedInserts(peerB, '[Ben]', sharedAfterId, sharedClock);
    peerA.clock.setValue(sharedClock + opsA.length);
    peerB.clock.setValue(sharedClock + opsB.length);

    opsA.forEach((op, idx) => schedule(() => {
      peerA.receiveRemoteOp(op);
      network.send(op, peerA.siteId, 450);
      if (onPeerOp) onPeerOp(peerA, op);
    }, idx * 70));

    opsB.forEach((op, idx) => schedule(() => {
      peerB.receiveRemoteOp(op);
      network.send(op, peerB.siteId, 280);
      if (onPeerOp) onPeerOp(peerB, op);
    }, idx * 70));

    if (onStatusNotice) onStatusNotice('Running Simultaneous Insert demo (tie-breaker resolves order)');
  } else if (scenarioId === 'offline-reconnect' && peerA && peerB) {
    network.setPeerOnline(peerA.siteId, true);
    network.setPeerOnline(peerB.siteId, false);
    if (onStatusNotice) onStatusNotice(`${peerB.profile.name} went offline and is editing locally...`);

    ' (offline)'.split('').forEach((ch, idx) => schedule(() => {
      const op = peerB.insertCharAt(peerB.doc.getVisibleLength(), ch);
      network.send(op, peerB.siteId);
      if (onPeerOp) onPeerOp(peerB, op);
    }, idx * 60));

    schedule(() => {
      const op = peerA.insertCharAt(0, '*');
      network.send(op, peerA.siteId);
      if (onPeerOp) onPeerOp(peerA, op);
    }, SCENARIO_STEP_DELAY_MS);

    schedule(() => {
      network.setPeerOnline(peerB.siteId, true);
      if (onStatusNotice) onStatusNotice(`${peerB.profile.name} reconnected — flushing queued edits!`);
    }, SCENARIO_RECONNECT_DELAY_MS);
  } else if (scenarioId === 'out-of-order-burst' && peerA) {
    network.setPeerOnline(peerA.siteId, true);
    const startAfter = peerA.doc.getIdBeforeVisibleIndex(peerA.doc.getVisibleLength());
    const ops = buildChainedInserts(peerA, ' [synced!]', startAfter, peerA.clock.getValue() + 1);
    peerA.clock.setValue(peerA.clock.getValue() + ops.length);
    ops.forEach((op) => peerA.doc.insertCharacterAfter(op.id, op.value, op.afterId));

    // Deliver reversed so dependent child ops hit pendingOps first.
    ops.forEach((op, idx) => {
      network.send(op, peerA.siteId, (ops.length - idx) * 140);
      if (onPeerOp) onPeerOp(peerA, op);
    });
    if (onStatusNotice) onStatusNotice('Out-of-order burst sent — watch pendingOps buffer and flush!');
  } else if (scenarioId === 'competing-delete-insert' && peerA && peerB) {
    network.setPeerOnline(peerA.siteId, true);
    network.setPeerOnline(peerB.siteId, true);
    const len = peerA.doc.getVisibleLength();
    const targetIdx = len > 4 ? Math.floor(len / 2) : 0;
    const targetNode = peerA.doc.getNodeAtVisibleIndex(targetIdx);
    if (targetNode) {
      const insertOp = createInsertOp({
        id: createCharId(peerB.siteId, peerB.clock.tick()),
        afterId: targetNode.id,
        value: '+',
        siteId: peerB.siteId,
      });
      peerB.receiveRemoteOp(insertOp);
      network.send(insertOp, peerB.siteId, 420);
      if (onPeerOp) onPeerOp(peerB, insertOp);

      schedule(() => {
        const delOp = peerA.deleteCharAt(targetIdx);
        if (delOp) {
          network.send(delOp, peerA.siteId, 160);
          if (onPeerOp) onPeerOp(peerA, delOp);
        }
      }, 60);
      if (onStatusNotice) onStatusNotice('Delete vs. Insert fired — tombstone keeps insert anchored!');
    }
  }

  return () => timers.forEach((id) => window.clearTimeout(id));
}
