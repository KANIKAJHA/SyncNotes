// FILE: src/state/notesReducer.js | PURPOSE: Pure reducer managing notes list, active note selection, search filter, and updates | USED BY: NotesContext

import { MAX_NOTE_TITLE_LENGTH } from '../constants.js';
import { buildNoteRecord, createSeedNotes } from './seedNotes.js';

// ===== ACTION TYPES =====

export const NOTES_ACTIONS = {
  SELECT_NOTE: 'SELECT_NOTE',
  CREATE_NOTE: 'CREATE_NOTE',
  OPEN_OR_CREATE_ROOM: 'OPEN_OR_CREATE_ROOM',
  DELETE_NOTE: 'DELETE_NOTE',
  UPDATE_NOTE_TITLE: 'UPDATE_NOTE_TITLE',
  UPDATE_NOTE_DOC: 'UPDATE_NOTE_DOC',
  SET_SEARCH_QUERY: 'SET_SEARCH_QUERY',
};

// ===== REDUCER IMPLEMENTATION =====

/**
 * Pure state transition handler for the user's notes collection.
 * @param {object} state - Current notes state `{ notes, activeNoteId, searchQuery }`.
 * @param {{ type: string, payload?: any }} action - Dispatched action.
 * @returns {object} Next notes state.
 */
export function notesReducer(state, action) {
  switch (action.type) {
    // Switch the active note displayed in the collaborative editor.
    case NOTES_ACTIONS.SELECT_NOTE: {
      return {
        ...state,
        activeNoteId: action.payload,
      };
    }

    // Create a brand-new blank note and make it active immediately.
    case NOTES_ACTIONS.CREATE_NOTE: {
      const newNote = buildNoteRecord({
        id: action.payload?.id,
        title: action.payload?.title || 'Untitled Note',
        text: action.payload?.text ?? '',
      });
      return {
        ...state,
        notes: [newNote, ...state.notes],
        activeNoteId: newNote.id,
      };
    }

    // Activate an existing room note by ID, or create one if visiting a new `/room/[id]` link.
    case NOTES_ACTIONS.OPEN_OR_CREATE_ROOM: {
      const { roomId, title, text } = action.payload;
      const existing = state.notes.find((note) => note.id === roomId);
      if (existing) {
        return {
          ...state,
          activeNoteId: existing.id,
        };
      }
      const roomNote = buildNoteRecord({
        id: roomId,
        title: title || `Shared Note (${roomId})`,
        text: text ?? 'Welcome to this shared SyncNotes room.\nStart typing or invite collaborators with the room link!',
      });
      return {
        ...state,
        notes: [roomNote, ...state.notes],
        activeNoteId: roomNote.id,
      };
    }

    // Remove a note by ID; if it was active, fall back to the next note or re-seed if empty.
    case NOTES_ACTIONS.DELETE_NOTE: {
      const targetId = action.payload;
      let remaining = state.notes.filter((note) => note.id !== targetId);
      if (remaining.length === 0) {
        remaining = createSeedNotes();
      }
      const nextActiveId = state.activeNoteId === targetId
        ? remaining[0].id
        : state.activeNoteId;

      return {
        ...state,
        notes: remaining,
        activeNoteId: nextActiveId,
      };
    }

    // Rename a note while clamping title length to MAX_NOTE_TITLE_LENGTH.
    case NOTES_ACTIONS.UPDATE_NOTE_TITLE: {
      const { noteId, title } = action.payload;
      const safeTitle = String(title).slice(0, MAX_NOTE_TITLE_LENGTH);
      const now = Date.now();
      return {
        ...state,
        notes: state.notes.map((note) => (
          note.id === noteId
            ? { ...note, title: safeTitle, updatedAt: now }
            : note
        )),
      };
    }

    // Persist converged text and SequenceDocument snapshot after local or remote edits.
    case NOTES_ACTIONS.UPDATE_NOTE_DOC: {
      const { noteId, content, snapshot } = action.payload;
      const now = Date.now();
      return {
        ...state,
        notes: state.notes.map((note) => (
          note.id === noteId
            ? { ...note, content, snapshot, updatedAt: now }
            : note
        )),
      };
    }

    // Filter the sidebar notes list by search text.
    case NOTES_ACTIONS.SET_SEARCH_QUERY: {
      return {
        ...state,
        searchQuery: action.payload,
      };
    }

    default:
      return state;
  }
}
