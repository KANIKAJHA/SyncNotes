// FILE: src/components/editor/EditorToolbar.jsx | PURPOSE: Displays editable note title, word/character count, pane layout switcher, and snapshot button | USED BY: App

import React from 'react';
import { NoteTitle } from './NoteTitle.jsx';

// ===== EDITOR TOOLBAR COMPONENT =====

/**
 * Render the toolbar directly above the collaborative editor panes.
 * @param {object} props - Title, text stats, layout controls, sync status, and snapshot action.
 * @returns {JSX.Element} Editor toolbar.
 */
export function EditorToolbar({
  title,
  onTitleChange,
  text,
  allInSync,
  openPaneCount,
  onSetSinglePane,
  onSetSplitPane,
  onOpenAllPanes,
  onSaveSnapshot,
}) {
  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const charCount = text.length;

  return (
    <div className="editor-toolbar">
      <div className="editor-toolbar__left">
        <NoteTitle title={title} onChange={onTitleChange} />
      </div>

      <div className="editor-toolbar__meta">
        <div className="pane-toggle-group" role="group" aria-label="Editor view layout">
          <button
            type="button"
            className={`btn btn--xs ${openPaneCount === 1 ? 'btn--primary' : 'btn--ghost'}`}
            onClick={onSetSinglePane}
          >
            1 Pane
          </button>
          <button
            type="button"
            className={`btn btn--xs ${openPaneCount === 2 ? 'btn--primary' : 'btn--ghost'}`}
            onClick={onSetSplitPane}
          >
            2 Split
          </button>
          <button
            type="button"
            className={`btn btn--xs ${openPaneCount > 2 ? 'btn--primary' : 'btn--ghost'}`}
            onClick={onOpenAllPanes}
          >
            All Users
          </button>
        </div>

        <span className="meta-chip">{wordCount}w · {charCount}c</span>
        <span className={`meta-chip ${allInSync ? 'meta-chip--ok' : 'meta-chip--warn'}`}>
          {allInSync ? '✓ Synced' : 'Merging...'}
        </span>
        <button
          type="button"
          className="btn btn--sm btn--secondary"
          onClick={onSaveSnapshot}
          title="Save a manual checkpoint to the version timeline"
        >
          Save Snapshot
        </button>
      </div>
    </div>
  );
}
