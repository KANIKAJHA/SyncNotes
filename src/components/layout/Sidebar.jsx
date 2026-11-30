// FILE: src/components/layout/Sidebar.jsx | PURPOSE: Left sidebar with note search, note list, create button, and delete actions | USED BY: MainLayout

import React from 'react';
import { useNotes } from '../../state/NotesContext.jsx';
import { formatRelativeTime } from '../../utils/timeUtils.js';

// ===== SIDEBAR COMPONENT =====

/**
 * Render the notes navigation sidebar with search filtering, creation, and deletion.
 * @returns {JSX.Element} Sidebar panel.
 */
export function Sidebar() {
  const {
    filteredNotes,
    activeNoteId,
    searchQuery,
    selectNote,
    createNote,
    deleteNote,
    setSearchQuery,
  } = useNotes();

  return (
    <aside className="sidebar" aria-label="Notes list">
      <div className="sidebar__top">
        <button
          type="button"
          className="btn btn--primary btn--full"
          onClick={() => createNote('Untitled Note')}
        >
          + New Note
        </button>
        <input
          type="search"
          className="input sidebar__search"
          placeholder="Search notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search notes"
        />
      </div>

      <ul className="sidebar__list">
        {filteredNotes.length === 0 ? (
          <li className="sidebar__empty">No matching notes</li>
        ) : (
          filteredNotes.map((note) => {
            const isActive = note.id === activeNoteId;
            const snippet = note.content.replace(/\s+/g, ' ').trim().slice(0, 56) || 'Empty note';

            return (
              <li
                key={note.id}
                className={`sidebar__item ${isActive ? 'sidebar__item--active' : ''}`}
              >
                <button
                  type="button"
                  className="sidebar__item-btn"
                  onClick={() => selectNote(note.id)}
                >
                  <span className="sidebar__item-title">{note.title || 'Untitled Note'}</span>
                  <span className="sidebar__item-preview">{snippet}</span>
                  <span className="sidebar__item-time">{formatRelativeTime(note.updatedAt)}</span>
                </button>
                <button
                  type="button"
                  className="sidebar__delete-btn"
                  title="Delete note"
                  aria-label={`Delete ${note.title || 'note'}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNote(note.id);
                  }}
                >
                  ✕
                </button>
              </li>
            );
          })
        )}
      </ul>
    </aside>
  );
}
