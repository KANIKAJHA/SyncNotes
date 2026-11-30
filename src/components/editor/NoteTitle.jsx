// FILE: src/components/editor/NoteTitle.jsx | PURPOSE: Editable note title input bound to the active note | USED BY: EditorToolbar

import React from 'react';
import { MAX_NOTE_TITLE_LENGTH } from '../../constants.js';

// ===== NOTE TITLE INPUT =====

/**
 * Controlled input allowing the user to rename the active note.
 * @param {{ title: string, onChange: Function }} props - Title value and change handler.
 * @returns {JSX.Element} Title input element.
 */
export function NoteTitle({ title, onChange }) {
  return (
    <input
      type="text"
      className="note-title-input"
      value={title}
      maxLength={MAX_NOTE_TITLE_LENGTH}
      placeholder="Untitled Note"
      aria-label="Note title"
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
