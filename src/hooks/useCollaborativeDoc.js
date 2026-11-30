// FILE: src/hooks/useCollaborativeDoc.js | PURPOSE: Connects ReplicaPeers, VirtualNetwork, cross-tab BroadcastChannel sync, and profile editing | USED BY: App

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BOT_TICK_INTERVAL_MS,
  BOT_TYPING_INDICATOR_TIMEOUT_MS,
  DEFAULT_MAX_LATENCY_MS,
  DEFAULT_MIN_LATENCY_MS,
  DEFAULT_SPEED_MULTIPLIER,
  MAX_OP_LOG_ENTRIES,
  TOAST_DURATION_MS,
  USER_PROFILE,
  USER_SITE_ID,
} from '../constants.js';
import { anchorToIndex, anchorsToSelection } from '../merge-engine/cursorAnchors.js';
import { createDocumentFromSeedText, deserializeDocument, serializeDocument } from '../merge-engine/snapshot.js';
import { BotController } from '../simulation/BotController.js';
import { findProfileBySiteId, getDefaultCollaboratorProfiles, getNextAvailableBotProfile } from '../simulation/collaboratorProfiles.js';
import { ReplicaPeer } from '../simulation/ReplicaPeer.js';
import { TabSyncBridge } from '../simulation/tabBridge.js';
import { VirtualNetwork } from '../simulation/virtualNetwork.js';
import { createCustomCollaboratorProfile } from '../utils/roomUtils.js';
import { useInterval } from './useInterval.js';
import { buildPresenceSnapshot, buildRemoteCursorsForPeer, formatOpLogEntry } from './usePresence.js';

// ===== COLLABORATIVE DOC HOOK =====

/**
 * Manages isolated ReplicaPeers, VirtualNetwork delivery, cross-tab collaboration via BroadcastChannel,
 * collaborator profile customization, and anchor-preserving caret restoration.
 */
export function useCollaborativeDoc({ activeNote, tabIdentity, updateNoteDoc, onOperationForHistory }) {
  const networkRef = useRef(null);
  const peersRef = useRef([]);
  const botControllerRef = useRef(null);
  const bridgeRef = useRef(null);
  const hasSyncedTabRef = useRef(false);
  const typingTimersRef = useRef(new Map());
  const activeNoteRef = useRef(activeNote);
  activeNoteRef.current = activeNote;

  const [peerTexts, setPeerTexts] = useState(() => ({ [USER_SITE_ID]: activeNote?.content || '' }));
  const [peerEditVersions, setPeerEditVersions] = useState({});
  const [presencePeers, setPresencePeers] = useState([]);
  const [replicaStates, setReplicaStates] = useState([]);
  const [inFlightCount, setInFlightCount] = useState(0);
  const [opLog, setOpLog] = useState([]);
  const [botsPaused, setBotsPaused] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(DEFAULT_SPEED_MULTIPLIER);
  const [minLatencyMs, setMinLatencyMs] = useState(DEFAULT_MIN_LATENCY_MS);
  const [maxLatencyMs, setMaxLatencyMs] = useState(DEFAULT_MAX_LATENCY_MS);
  const [statusNotice, setStatusNotice] = useState(null);

  const pushLogEntry = useCallback((entry) => {
    setOpLog((prev) => [entry, ...prev].slice(0, MAX_OP_LOG_ENTRIES));
  }, []);

  const showNotice = useCallback((msg) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice((curr) => (curr === msg ? null : curr)), TOAST_DURATION_MS);
  }, []);

  const findPeer = (siteId) => peersRef.current.find((p) => p.siteId === siteId);

  const refreshSnapshots = useCallback((changedSiteId = null, source = null) => {
    const snap = buildPresenceSnapshot(peersRef.current, networkRef.current);
    setPresencePeers(snap.presencePeers);
    setReplicaStates(snap.replicaStates);
    setPeerTexts(snap.peerTexts);
    if (source !== null) {
      setPeerEditVersions((prev) => {
        if (changedSiteId === '*') {
          const next = { ...prev };
          peersRef.current.forEach((p) => {
            next[p.siteId] = { count: (next[p.siteId]?.count || 0) + 1, source };
          });
          return next;
        }
        return changedSiteId
          ? { ...prev, [changedSiteId]: { count: (prev[changedSiteId]?.count || 0) + 1, source } }
          : prev;
      });
    }
  }, []);

  /** Ensure a remote or newly joined profile exists as a registered ReplicaPeer. */
  const ensurePeerRegistered = useCallback((profile, seedDoc, seedClock) => {
    if (!profile || !profile.siteId) return null;
    const existing = findPeer(profile.siteId);
    if (existing) {
      existing.profile = { ...existing.profile, ...profile };
      existing.online = true;
      return existing;
    }
    const base = findPeer(USER_SITE_ID) || peersRef.current[0];
    const peer = new ReplicaPeer(profile, seedDoc || base?.doc, seedClock ?? (base?.clock.getValue() || 0));
    peersRef.current.push(peer);
    networkRef.current.registerPeer(peer);
    return peer;
  }, []);

  if (!networkRef.current) {
    const net = new VirtualNetwork();
    peersRef.current = getDefaultCollaboratorProfiles().map((profile) => {
      const peer = new ReplicaPeer(profile);
      net.registerPeer(peer);
      return peer;
    });
    networkRef.current = net;
    botControllerRef.current = new BotController(net, (botPeer, op) => {
      pushLogEntry(formatOpLogEntry(botPeer, op, botPeer.online ? '' : ' (queued)'));
    });
  }

  useEffect(() => {
    const net = networkRef.current;
    net.onQueueChanged = (count) => { setInFlightCount(count); refreshSnapshots(null, null); };
    net.onOpDelivered = (targetPeer, op, result) => {
      const changed = result.applied || result.flushedCount > 0;
      if (changed && targetPeer.siteId === USER_SITE_ID && activeNoteRef.current) {
        const nextText = targetPeer.doc.getVisibleText();
        updateNoteDoc(activeNoteRef.current.id, nextText, serializeDocument(targetPeer.doc, targetPeer.clock.getValue()));
        const author = findProfileBySiteId(peersRef.current.map((p) => p.profile), op.siteId);
        onOperationForHistory(activeNoteRef.current.id, nextText, author);
      }
      refreshSnapshots(changed ? targetPeer.siteId : null, changed ? 'remote' : null);
    };
    return () => net.clearPendingTraffic();
  }, [updateNoteDoc, onOperationForHistory, refreshSnapshots]);

  // Reset replicas when switching rooms/notes and register this tab's joined identity.
  useEffect(() => {
    if (!activeNote) return;
    hasSyncedTabRef.current = false;
    networkRef.current.clearPendingTraffic();
    botControllerRef.current.resetAllBotStates();
    const { doc, clock } = activeNote.snapshot
      ? deserializeDocument(activeNote.snapshot)
      : createDocumentFromSeedText(activeNote.content || '');
    peersRef.current.forEach((peer) => peer.resetDocument(doc, clock));
    if (tabIdentity && tabIdentity.siteId !== USER_SITE_ID) {
      ensurePeerRegistered(tabIdentity, doc, clock);
    }
    setOpLog([]);
    refreshSnapshots('*', 'reset');
  }, [activeNote?.id, tabIdentity?.siteId, ensurePeerRegistered, refreshSnapshots]);

  // Open cross-tab BroadcastChannel for the active room so other tabs/emails sync live.
  useEffect(() => {
    if (!activeNote?.id || !tabIdentity) return undefined;
    const myProfile = findPeer(tabIdentity.siteId)?.profile || tabIdentity;
    const bridge = new TabSyncBridge(activeNote.id, (msg) => {
      if (msg.type === 'HELLO' && msg.profile) {
        const added = !findPeer(msg.profile.siteId);
        ensurePeerRegistered(msg.profile);
        const primary = findPeer(myProfile.siteId) || findPeer(USER_SITE_ID);
        if (primary) {
          bridge.post('STATE_SYNC', {
            snapshot: serializeDocument(primary.doc, primary.clock.getValue()),
            profile: primary.profile,
          });
        }
        if (added) showNotice(`${msg.profile.name} joined via room link`);
        refreshSnapshots(msg.profile.siteId, 'reset');
      } else if (msg.type === 'STATE_SYNC' && msg.snapshot) {
        if (msg.profile) ensurePeerRegistered(msg.profile);
        if (!hasSyncedTabRef.current && !tabIdentity.isCreator) {
          hasSyncedTabRef.current = true;
          const { doc, clock } = deserializeDocument(msg.snapshot);
          peersRef.current.forEach((p) => p.resetDocument(doc, clock));
          refreshSnapshots('*', 'reset');
        } else {
          refreshSnapshots(null, null);
        }
      } else if (msg.type === 'OP' && msg.op) {
        const sender = findPeer(msg.fromSiteId) || ensurePeerRegistered({ siteId: msg.fromSiteId, name: msg.fromSiteId, color: '#64748b', avatar: '?', role: 'collaborator' });
        sender.receiveRemoteOp(msg.op);
        networkRef.current.send(msg.op, msg.fromSiteId);
        pushLogEntry(formatOpLogEntry(sender, msg.op));
        refreshSnapshots(sender.siteId, 'remote');
      } else if (msg.type === 'PRESENCE' && msg.siteId) {
        const peer = findPeer(msg.siteId);
        if (peer) {
          peer.cursorAnchor = msg.cursorAnchor || peer.cursorAnchor;
          peer.selectionStartAnchor = msg.selectionStartAnchor || null;
          peer.selectionEndAnchor = msg.selectionEndAnchor || null;
          peer.isTyping = Boolean(msg.isTyping);
          refreshSnapshots(null, null);
        }
      } else if (msg.type === 'PROFILE_UPDATE' && msg.siteId) {
        const peer = findPeer(msg.siteId);
        if (peer) {
          peer.profile = { ...peer.profile, ...msg.updates };
          refreshSnapshots(null, null);
        }
      }
    });

    bridgeRef.current = bridge;
    bridge.post('HELLO', { profile: myProfile });
    return () => { bridge.close(); bridgeRef.current = null; };
  }, [activeNote?.id, tabIdentity, ensurePeerRegistered, pushLogEntry, refreshSnapshots, showNotice]);

  useEffect(() => { botControllerRef.current.setPaused(botsPaused); }, [botsPaused]);
  useEffect(() => { networkRef.current.setLatencyRange(minLatencyMs, maxLatencyMs); }, [minLatencyMs, maxLatencyMs]);

  useInterval(() => {
    if (botControllerRef.current.tick(peersRef.current, speedMultiplier)) refreshSnapshots(null, null);
  }, botsPaused ? null : BOT_TICK_INTERVAL_MS);

  const handlePeerTextChange = useCallback((siteId, newText, selStart, selEnd) => {
    const peer = findPeer(siteId);
    if (!peer || !activeNoteRef.current) return;
    const ops = peer.applyLocalTextChange(newText, selStart);
    peer.setSelectionByRange(selStart, selEnd);
    peer.isTyping = true;

    const prevTimer = typingTimersRef.current.get(siteId);
    if (prevTimer) window.clearTimeout(prevTimer);
    typingTimersRef.current.set(siteId, window.setTimeout(() => {
      peer.isTyping = false;
      bridgeRef.current?.post('PRESENCE', { siteId, cursorAnchor: peer.cursorAnchor, selectionStartAnchor: peer.selectionStartAnchor, selectionEndAnchor: peer.selectionEndAnchor, isTyping: false });
      refreshSnapshots(null, null);
    }, BOT_TYPING_INDICATOR_TIMEOUT_MS));

    ops.forEach((op) => {
      networkRef.current.send(op, siteId);
      bridgeRef.current?.post('OP', { op, fromSiteId: siteId });
      pushLogEntry(formatOpLogEntry(peer, op, peer.online ? '' : ' (queued)'));
    });
    bridgeRef.current?.post('PRESENCE', { siteId, cursorAnchor: peer.cursorAnchor, selectionStartAnchor: peer.selectionStartAnchor, selectionEndAnchor: peer.selectionEndAnchor, isTyping: true });

    const nextText = peer.doc.getVisibleText();
    if (siteId === USER_SITE_ID || siteId === tabIdentity?.siteId) {
      updateNoteDoc(activeNoteRef.current.id, nextText, serializeDocument(peer.doc, peer.clock.getValue()));
    }
    if (ops.length > 0) onOperationForHistory(activeNoteRef.current.id, nextText, peer.profile);
    refreshSnapshots(siteId, 'local');
  }, [pushLogEntry, updateNoteDoc, onOperationForHistory, refreshSnapshots, tabIdentity?.siteId]);

  const handlePeerCaretMove = useCallback((siteId, selStart, selEnd) => {
    const peer = findPeer(siteId);
    if (!peer) return;
    peer.setCursorByIndex(selStart);
    peer.setSelectionByRange(selStart, selEnd);
    bridgeRef.current?.post('PRESENCE', { siteId, cursorAnchor: peer.cursorAnchor, selectionStartAnchor: peer.selectionStartAnchor, selectionEndAnchor: peer.selectionEndAnchor, isTyping: peer.isTyping });
    refreshSnapshots(null, null);
  }, [refreshSnapshots]);

  const getRestoredPeerSelection = useCallback((siteId) => {
    const peer = findPeer(siteId);
    if (!peer) return { start: 0, end: 0 };
    if (peer.selectionStartAnchor && peer.selectionEndAnchor) {
      return anchorsToSelection(peer.doc, peer.selectionStartAnchor, peer.selectionEndAnchor);
    }
    const pos = anchorToIndex(peer.doc, peer.cursorAnchor);
    return { start: pos, end: pos };
  }, []);

  const getRemotePeersFor = useCallback((ownerSiteId) => buildRemoteCursorsForPeer(peersRef.current, ownerSiteId), [presencePeers]);

  const togglePeerOnline = useCallback((siteId) => {
    const peer = findPeer(siteId);
    if (!peer) return;
    const nextOnline = !peer.online;
    networkRef.current.setPeerOnline(siteId, nextOnline);
    showNotice(`${peer.profile.name} is now ${nextOnline ? 'online (syncing)' : 'offline (queuing edits)'}`);
    refreshSnapshots(siteId, 'remote');
  }, [showNotice, refreshSnapshots]);

  const addCustomCollaborator = useCallback((details) => {
    const profile = details?.name
      ? createCustomCollaboratorProfile(details)
      : getNextAvailableBotProfile(peersRef.current.map((p) => p.siteId));
    ensurePeerRegistered(profile);
    bridgeRef.current?.post('HELLO', { profile });
    showNotice(`${profile.name} joined the workspace`);
    refreshSnapshots(profile.siteId, 'reset');
    return profile.siteId;
  }, [ensurePeerRegistered, showNotice, refreshSnapshots]);

  const updateCollaboratorProfile = useCallback((siteId, updates) => {
    const peer = findPeer(siteId);
    if (!peer) return;
    const nextName = updates.name !== undefined ? updates.name : peer.profile.name;
    const avatarLetter = nextName.trim() ? nextName.trim()[0].toUpperCase() : peer.profile.avatar;
    const merged = { ...peer.profile, ...updates, avatar: avatarLetter };
    peer.profile = merged;
    bridgeRef.current?.post('PROFILE_UPDATE', { siteId, updates: { ...updates, avatar: avatarLetter } });
    refreshSnapshots(null, null);
  }, [refreshSnapshots]);

  const removeCollaboratorPeer = useCallback((siteId) => {
    if (siteId === USER_SITE_ID) return;
    const peer = findPeer(siteId);
    peersRef.current = peersRef.current.filter((p) => p.siteId !== siteId);
    networkRef.current.unregisterPeer(siteId);
    if (peer) showNotice(`${peer.profile.name} left the workspace`);
    refreshSnapshots(null, null);
  }, [showNotice, refreshSnapshots]);

  const restoreDocumentFromText = useCallback((restoredText) => {
    if (!activeNoteRef.current) return;
    networkRef.current.clearPendingTraffic();
    botControllerRef.current.resetAllBotStates();
    const { doc, clock } = createDocumentFromSeedText(restoredText, `restore-${Date.now()}`);
    peersRef.current.forEach((peer) => { peer.resetDocument(doc, clock); peer.online = true; });
    updateNoteDoc(activeNoteRef.current.id, restoredText, serializeDocument(doc, clock));
    showNotice('Restored selected version across all replicas');
    refreshSnapshots('*', 'reset');
  }, [updateNoteDoc, showNotice, refreshSnapshots]);

  const activePrimarySiteId = tabIdentity?.siteId || USER_SITE_ID;

  return {
    docText: peerTexts[activePrimarySiteId] ?? peerTexts[USER_SITE_ID] ?? '',
    peerTexts, peerEditVersions, presencePeers, replicaStates, inFlightCount, opLog,
    botsPaused, setBotsPaused, speedMultiplier, setSpeedMultiplier, minLatencyMs, maxLatencyMs,
    setLatencyRange: (min, max) => { setMinLatencyMs(min); setMaxLatencyMs(max); },
    statusNotice, handlePeerTextChange, handlePeerCaretMove, getRestoredPeerSelection,
    getRemotePeersFor, togglePeerOnline, addCustomCollaborator, updateCollaboratorProfile,
    removeCollaboratorPeer, restoreDocumentFromText,
  };
}
