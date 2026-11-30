// FILE: src/hooks/useVersionHistory.js | PURPOSE: Manages per-note snapshots, timeline scrubbing, previewing, and restoring past versions | USED BY: App, VersionTimeline, VersionPreview, RestoreButton

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AUTO_SNAPSHOT_INTERVAL_MS,
  AUTO_SNAPSHOT_MIN_OPS,
  MAX_VERSIONS_PER_NOTE,
  STORAGE_KEYS,
  USER_PROFILE,
} from '../constants.js';
import { createDocumentFromSeedText, hashDocument, serializeDocument } from '../merge-engine/snapshot.js';
import { loadFromStorage, saveToStorage } from '../state/storage.js';

// ===== VERSION HISTORY HOOK =====

/**
 * Maintain a localStorage-backed timeline of document versions per note.
 * Supports automatic periodic checkpoints, manual snapshots, scrubbing previews, and restore.
 *
 * @param {object | null} activeNote - Currently selected note from NotesContext.
 * @returns {object} Version list, preview state, and history control actions.
 */
export function useVersionHistory(activeNote) {
  const [historyByNote, setHistoryByNote] = useState(() => loadFromStorage(STORAGE_KEYS.VERSION_HISTORY, {}));
  const [previewVersionId, setPreviewVersionId] = useState(null);
  const opsSinceLastSnapshotRef = useRef(0);
  const lastSnapshotAtRef = useRef(Date.now());

  // Persist history dictionary whenever snapshots change.
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.VERSION_HISTORY, historyByNote);
  }, [historyByNote]);

  // Clear any active timeline preview and ensure an initial baseline snapshot when switching notes.
  useEffect(() => {
    setPreviewVersionId(null);
    opsSinceLastSnapshotRef.current = 0;
    lastSnapshotAtRef.current = Date.now();

    if (!activeNote) {
      return;
    }

    setHistoryByNote((prev) => {
      const existing = prev[activeNote.id];
      if (Array.isArray(existing) && existing.length > 0) {
        return prev;
      }
      const { doc } = createDocumentFromSeedText(activeNote.content || '');
      const initialEntry = {
        id: `ver-${activeNote.id}-init`,
        noteId: activeNote.id,
        timestamp: activeNote.createdAt || Date.now(),
        authorName: USER_PROFILE.name,
        authorColor: USER_PROFILE.color,
        authorSiteId: USER_PROFILE.siteId,
        label: 'Initial version',
        text: activeNote.content || '',
        hash: hashDocument(doc),
      };
      return {
        ...prev,
        [activeNote.id]: [initialEntry],
      };
    });
  }, [activeNote?.id]);

  /**
   * Append a new version entry for `noteId`, skipping exact-text duplicates unless forced.
   */
  const recordVersion = useCallback(({ noteId, text, authorProfile, label, force = false }) => {
    if (!noteId) {
      return;
    }
    const profile = authorProfile || USER_PROFILE;
    const { doc } = createDocumentFromSeedText(text);
    const hash = hashDocument(doc);

    setHistoryByNote((prev) => {
      const list = prev[noteId] || [];
      const latest = list[list.length - 1];
      if (!force && latest && latest.text === text) {
        return prev;
      }

      const entry = {
        id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        noteId,
        timestamp: Date.now(),
        authorName: profile.name,
        authorColor: profile.color,
        authorSiteId: profile.siteId,
        label: label || 'Checkpoint',
        text,
        hash,
      };

      const nextList = [...list, entry].slice(-MAX_VERSIONS_PER_NOTE);
      return {
        ...prev,
        [noteId]: nextList,
      };
    });

    opsSinceLastSnapshotRef.current = 0;
    lastSnapshotAtRef.current = Date.now();
  }, []);

  /**
   * Track incoming/local operations and auto-create a checkpoint once thresholds are met.
   */
  const notifyOperationForHistory = useCallback((noteId, currentText, authorProfile) => {
    opsSinceLastSnapshotRef.current += 1;
    const elapsed = Date.now() - lastSnapshotAtRef.current;

    if (
      opsSinceLastSnapshotRef.current >= AUTO_SNAPSHOT_MIN_OPS &&
      elapsed >= AUTO_SNAPSHOT_INTERVAL_MS
    ) {
      recordVersion({
        noteId,
        text: currentText,
        authorProfile,
        label: `Auto-saved (${authorProfile?.name || 'Sync'})`,
      });
    }
  }, [recordVersion]);

  const versions = useMemo(() => {
    if (!activeNote) {
      return [];
    }
    return historyByNote[activeNote.id] || [];
  }, [historyByNote, activeNote]);

  const previewVersion = useMemo(
    () => versions.find((v) => v.id === previewVersionId) || null,
    [versions, previewVersionId]
  );

  const selectPreviewVersion = useCallback((versionId) => {
    setPreviewVersionId(versionId);
  }, []);

  const exitPreview = useCallback(() => {
    setPreviewVersionId(null);
  }, []);

  return {
    versions,
    previewVersion,
    isPreviewing: previewVersion !== null,
    recordVersion,
    notifyOperationForHistory,
    selectPreviewVersion,
    exitPreview,
  };
}
