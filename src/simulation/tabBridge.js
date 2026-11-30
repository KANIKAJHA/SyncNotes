// FILE: src/simulation/tabBridge.js | PURPOSE: Syncs collaborator joins, operations, cursors, and profile edits across browser tabs via BroadcastChannel | USED BY: useCollaborativeDoc

// ===== CROSS-TAB COLLABORATION BRIDGE =====

/**
 * Lightweight BroadcastChannel wrapper allowing multiple browser tabs opened to the same
 * `/room/[id]` URL (e.g. by different users/emails) to exchange operations and presence live
 * without any server and without altering the merge engine.
 */
export class TabSyncBridge {
  /**
   * @param {string} roomId - Active room identifier.
   * @param {Function} onMessage - Handler receiving parsed messages from other tabs.
   */
  constructor(roomId, onMessage) {
    this.roomId = roomId;
    this.tabId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.onMessage = onMessage;
    this.channel = null;

    if (typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function' && roomId) {
      this.channel = new window.BroadcastChannel(`syncnotes-room-${roomId}`);
      this.channel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.tabId === this.tabId) {
          return;
        }
        if (this.onMessage) {
          this.onMessage(msg);
        }
      };
    }
  }

  /**
   * Broadcast a message payload to every other tab open on the same room.
   * @param {string} type - Message kind (`HELLO`, `STATE_SYNC`, `OP`, `PRESENCE`, `PROFILE_UPDATE`, `BYE`).
   * @param {object} [payload={}] - Message data.
   * @returns {void}
   */
  post(type, payload = {}) {
    if (!this.channel) {
      return;
    }
    this.channel.postMessage({
      type,
      tabId: this.tabId,
      roomId: this.roomId,
      ...payload,
    });
  }

  /**
   * Close the underlying BroadcastChannel cleanly when leaving a room or switching notes.
   * @returns {void}
   */
  close() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
  }
}
