// FILE: src/simulation/BotController.js | PURPOSE: Drives autonomous bot cursor movement, text selection, typing, and deletions on timers | USED BY: useCollaborativeDoc

import {
  BOT_DELETE_PROBABILITY,
  BOT_IDLE_MOVE_PROBABILITY,
  BOT_SELECT_PROBABILITY,
  BOT_TYPING_INDICATOR_TIMEOUT_MS,
  USER_SITE_ID,
} from '../constants.js';
import { chance, randomInt } from '../utils/randomUtils.js';
import { findWordBoundsNear, getSnippetForRole, pickZoneIndex } from './botTypingScripts.js';

// ===== BOT CONTROLLER CLASS =====

/**
 * Schedules simulated actions for every bot ReplicaPeer.
 * Bots type character-by-character, move their cursors, highlight words,
 * and occasionally delete characters—even while offline (queuing ops locally).
 */
export class BotController {
  /**
   * Create a BotController bound to a VirtualNetwork and operation callback.
   * @param {import('./virtualNetwork.js').VirtualNetwork} network - Simulated network bus.
   * @param {Function} onLocalBotOp - Callback invoked whenever a bot produces a local op.
   */
  constructor(network, onLocalBotOp) {
    this.network = network;
    this.onLocalBotOp = onLocalBotOp;
    this.botStates = new Map();
    this.paused = false;
  }

  /**
   * Pause or resume autonomous bot activity.
   * @param {boolean} isPaused - True to pause all bot actions.
   * @returns {void}
   */
  setPaused(isPaused) {
    this.paused = isPaused;
  }

  /**
   * Clear per-bot queued typing phrases (e.g. when switching notes or restoring versions).
   * @returns {void}
   */
  resetAllBotStates() {
    this.botStates.clear();
  }

  /**
   * Ensure a tracking state object exists for the given bot siteId.
   * @param {import('./ReplicaPeer.js').ReplicaPeer} peer - Bot peer.
   * @param {number} now - Current timestamp.
   * @returns {{ pendingChars: Array<string>, nextActionAt: number, typingUntil: number }} Bot state.
   */
  getOrCreateState(peer, now) {
    let state = this.botStates.get(peer.siteId);
    if (!state) {
      state = {
        pendingChars: [],
        nextActionAt: now + randomInt(400, 1400),
        typingUntil: 0,
      };
      this.botStates.set(peer.siteId, state);
    }
    return state;
  }

  /**
   * Advance all active bots by one simulation tick.
   * @param {Array<import('./ReplicaPeer.js').ReplicaPeer>} peers - All peers in the session.
   * @param {number} speedMultiplier - Simulation speed factor (0.25x .. 3.0x).
   * @returns {boolean} True if any bot changed presence, selection, or text.
   */
  tick(peers, speedMultiplier) {
    if (this.paused) {
      return false;
    }

    const now = Date.now();
    const safeSpeed = Math.max(0.25, speedMultiplier || 1);
    let anyChange = false;

    for (let i = 0; i < peers.length; i += 1) {
      const peer = peers[i];
      if (peer.siteId === USER_SITE_ID) {
        continue;
      }

      const state = this.getOrCreateState(peer, now);

      // Clear typing indicator dots once idle timeout elapses.
      if (peer.isTyping && now > state.typingUntil && state.pendingChars.length === 0) {
        peer.isTyping = false;
        anyChange = true;
      }

      if (now < state.nextActionAt) {
        continue;
      }

      // Case 1: Bot is mid-phrase — type the next single character at its anchored cursor.
      if (state.pendingChars.length > 0) {
        const nextChar = state.pendingChars.shift();
        const cursorIndex = peer.getCursorIndex();
        const op = peer.insertCharAt(cursorIndex, nextChar);

        peer.isTyping = true;
        state.typingUntil = now + BOT_TYPING_INDICATOR_TIMEOUT_MS;
        state.nextActionAt = now + Math.round(randomInt(85, 210) / safeSpeed);

        this.network.send(op, peer.siteId);
        if (this.onLocalBotOp) {
          this.onLocalBotOp(peer, op);
        }
        anyChange = true;
        continue;
      }

      // Case 2: Choose a new autonomous action based on the bot's personality.
      const didAct = this.performNextBehavior(peer, state, now, safeSpeed);
      if (didAct) {
        anyChange = true;
      }
    }

    return anyChange;
  }

  /**
   * Decide whether a bot moves its cursor, selects a word, deletes a character, or starts typing.
   * @param {import('./ReplicaPeer.js').ReplicaPeer} peer - Bot peer.
   * @param {object} state - Bot's mutable scheduler state.
   * @param {number} now - Current timestamp.
   * @param {number} safeSpeed - Current speed multiplier.
   * @returns {boolean} True if state changed.
   */
  performNextBehavior(peer, state, now, safeSpeed) {
    const visibleText = peer.doc.getVisibleText();
    const baseInterval = peer.profile.typingIntervalMs || 900;
    const role = peer.profile.role || 'writer';

    // Readers move and select often, and annotate sparingly.
    const moveChance = role === 'reader' ? 0.45 : BOT_IDLE_MOVE_PROBABILITY;
    const selectChance = role === 'reader' ? 0.4 : BOT_SELECT_PROBABILITY;
    const deleteChance = role === 'editor' ? BOT_DELETE_PROBABILITY : 0.08;

    if (visibleText.length > 10 && chance(selectChance)) {
      const zoneIdx = pickZoneIndex(visibleText, peer.profile.preferredZone);
      const word = findWordBoundsNear(visibleText, zoneIdx);
      if (word) {
        peer.setCursorByIndex(word.end);
        peer.setSelectionByRange(word.start, word.end);
        state.nextActionAt = now + Math.round(randomInt(1200, 2400) / safeSpeed);
        return true;
      }
    }

    if (visibleText.length > 0 && chance(moveChance)) {
      const targetIdx = pickZoneIndex(visibleText, peer.profile.preferredZone);
      peer.clearSelection();
      peer.setCursorByIndex(targetIdx);
      state.nextActionAt = now + Math.round(randomInt(700, 1500) / safeSpeed);
      return true;
    }

    if (visibleText.length > 24 && chance(deleteChance)) {
      const zoneIdx = Math.max(1, pickZoneIndex(visibleText, peer.profile.preferredZone));
      const deleteIdx = Math.min(visibleText.length - 1, Math.max(0, zoneIdx - 1));
      const op = peer.deleteCharAt(deleteIdx);
      if (op) {
        peer.isTyping = true;
        state.typingUntil = now + BOT_TYPING_INDICATOR_TIMEOUT_MS;
        state.nextActionAt = now + Math.round(baseInterval / safeSpeed);
        this.network.send(op, peer.siteId);
        if (this.onLocalBotOp) {
          this.onLocalBotOp(peer, op);
        }
        return true;
      }
    }

    // Default: jump to preferred zone and queue a short phrase to type out.
    const insertIdx = pickZoneIndex(visibleText, peer.profile.preferredZone);
    peer.clearSelection();
    peer.setCursorByIndex(insertIdx);
    const snippet = getSnippetForRole(role);
    state.pendingChars = snippet.split('');
    state.nextActionAt = now + Math.round(randomInt(200, 500) / safeSpeed);
    return true;
  }
}
