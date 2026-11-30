// FILE: src/components/editor/CollaborativeEditor.jsx | PURPOSE: Interactive collaborator pane with own textarea, colored pane header, anchor restoration, and remote cursor overlay | USED BY: App

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useRemoteCaretPositions } from '../../hooks/useRemoteCaretPositions.js';
import { Avatar } from '../presence/Avatar.jsx';
import { CursorLayer } from './CursorLayer.jsx';

// ===== COLLABORATIVE EDITOR COMPONENT =====

/**
 * Interactive editor pane bound to a specific collaborator's ReplicaPeer.
 * Users can type, select text, switch collaborator identity, or toggle online/offline right here.
 */
export function CollaborativeEditor({
  siteId,
  text,
  editVersion,
  remotePeers,
  allPeers,
  replicaState,
  canClosePane,
  onSwitchPaneUser,
  onToggleOnline,
  onClosePane,
  onTextChange,
  onCaretMove,
  getRestoredSelection,
}) {
  const textareaRef = useRef(null);
  const ownerPeer = useMemo(
    () => allPeers.find((p) => p.siteId === siteId) || allPeers[0],
    [allPeers, siteId]
  );
  const memoRemotePeers = useMemo(() => remotePeers || [], [remotePeers]);
  const { positions, remeasure } = useRemoteCaretPositions(textareaRef, memoRemotePeers, text);

  // Restore this pane's anchored caret/selection when remote operations arrive.
  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || !editVersion || editVersion.source !== 'remote') {
      return;
    }
    if (document.activeElement === textarea) {
      const { start, end } = getRestoredSelection(siteId);
      textarea.setSelectionRange(start, end);
    }
  }, [editVersion, getRestoredSelection, siteId]);

  const handleChange = (e) => {
    const target = e.target;
    onTextChange(siteId, target.value, target.selectionStart, target.selectionEnd);
  };

  const handleCaretUpdate = (e) => {
    const target = e.target;
    onCaretMove(siteId, target.selectionStart, target.selectionEnd);
  };

  const queueTotal = ownerPeer ? ownerPeer.outgoingCount + ownerPeer.missedCount : 0;

  return (
    <div
      className={`editor-pane ${ownerPeer && !ownerPeer.online ? 'editor-pane--offline' : ''}`}
      style={{ '--pane-color': ownerPeer?.color || '#2563eb' }}
    >
      {ownerPeer && (
        <div className="editor-pane__header">
          <div className="editor-pane__identity">
            <Avatar
              name={ownerPeer.name}
              avatar={ownerPeer.avatar}
              color={ownerPeer.color}
              online={ownerPeer.online}
              isTyping={ownerPeer.isTyping}
              role={ownerPeer.role}
            />
            <select
              className="editor-pane__select"
              value={siteId}
              aria-label="Select collaborator for this editor pane"
              onChange={(e) => onSwitchPaneUser(e.target.value)}
            >
              {allPeers.map((peer) => (
                <option key={peer.siteId} value={peer.siteId}>
                  Editing as {peer.name} ({peer.role})
                </option>
              ))}
            </select>
          </div>

          <div className="editor-pane__controls">
            {replicaState && (
              <code className="editor-pane__hash" title="This collaborator's replica convergence hash">
                #{replicaState.hash}
              </code>
            )}
            {queueTotal > 0 && (
              <span className="editor-pane__queue">{queueTotal} queued</span>
            )}
            <button
              type="button"
              className={`btn btn--xs ${ownerPeer.online ? 'btn--online' : 'btn--offline'}`}
              onClick={() => onToggleOnline(siteId)}
              title="Toggle this collaborator online or offline"
            >
              {ownerPeer.online ? 'Online' : 'Offline'}
            </button>
            {canClosePane && (
              <button
                type="button"
                className="btn btn--xs btn--icon"
                onClick={onClosePane}
                title="Close this pane"
                aria-label={`Close ${ownerPeer.name} pane`}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      <div className="editor-surface">
        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={text}
          onChange={handleChange}
          onSelect={handleCaretUpdate}
          onKeyUp={handleCaretUpdate}
          onClick={handleCaretUpdate}
          onScroll={remeasure}
          spellCheck={false}
          placeholder={`Type as ${ownerPeer?.name || 'User'}... Other panes will show your colored cursor and live edits!`}
          aria-label={`${ownerPeer?.name || 'User'} collaborative editor`}
        />
        <CursorLayer positions={positions} />
      </div>
    </div>
  );
}
