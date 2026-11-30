// FILE: src/state/NotesContext.jsx | PURPOSE: React context provider exposing notes state, persistence, and note CRUD actions | USED BY: App, Sidebar, EditorToolbar, NoteTitle, useCollaborativeDoc, useVersionHistory

import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { DEBOUNCE_STORAGE_MS, STORAGE_KEYS } from '../constants.js';
import { NOTES_ACTIONS, notesReducer } from './notesReducer.js';
import { createSeedNotes } from './seedNotes.js';
import { loadFromStorage, saveToStorage } from './storage.js';

// ===== CONTEXT CREATION =====

const NotesContext = createContext(null);

/**
 * Build initial notes state from localStorage, falling back to starter seed notes.
 * @returns {{ notes: Array<object>, activeNoteId: string, searchQuery: string }} Initial state.
 */
function initNotesState() {
  const savedNotes = loadFromStorage(STORAGE_KEYS.NOTES, null);
  const notes = Array.isArray(savedNotes) && savedNotes.length > 0
    ? savedNotes
    : createSeedNotes();

  const savedActiveId = loadFromStorage(STORAGE_KEYS.ACTIVE_NOTE_ID, null);
  const hasSavedActive = notes.some((n) => n.id === savedActiveId);

  return {
    notes,
    activeNoteId: hasSavedActive ? savedActiveId : notes[0].id,
    searchQuery: '',
  };
}

// ===== PROVIDER COMPONENT =====

/**
 * Provides notes state, search filtering, and CRUD actions to the entire component tree.
 * @param {{ children: React.ReactNode }} props - Child elements.
 * @returns {JSX.Element} Context provider.
 */
export function NotesProvider({ children }) {
  const [state, dispatch] = useReducer(notesReducer, undefined, initNotesState);

  // Debounce saving notes to localStorage so rapid keystrokes stay smooth.
  useEffect(() => {
    const timerId = window.setTimeout(() => {
      saveToStorage(STORAGE_KEYS.NOTES, state.notes);
    }, DEBOUNCE_STORAGE_MS);
    return () => window.clearTimeout(timerId);
  }, [state.notes]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.ACTIVE_NOTE_ID, state.activeNoteId);
  }, [state.activeNoteId]);

  const selectNote = useCallback((noteId) => {
    dispatch({ type: NOTES_ACTIONS.SELECT_NOTE, payload: noteId });
  }, []);

  const createNote = useCallback((title, id) => {
    dispatch({ type: NOTES_ACTIONS.CREATE_NOTE, payload: { title, id } });
  }, []);

  const openOrCreateRoom = useCallback((roomId, title, text) => {
    dispatch({ type: NOTES_ACTIONS.OPEN_OR_CREATE_ROOM, payload: { roomId, title, text } });
  }, []);

  const deleteNote = useCallback((noteId) => {
    dispatch({ type: NOTES_ACTIONS.DELETE_NOTE, payload: noteId });
  }, []);

  const updateNoteTitle = useCallback((noteId, title) => {
    dispatch({ type: NOTES_ACTIONS.UPDATE_NOTE_TITLE, payload: { noteId, title } });
  }, []);

  const updateNoteDoc = useCallback((noteId, content, snapshot) => {
    dispatch({ type: NOTES_ACTIONS.UPDATE_NOTE_DOC, payload: { noteId, content, snapshot } });
  }, []);

  const setSearchQuery = useCallback((query) => {
    dispatch({ type: NOTES_ACTIONS.SET_SEARCH_QUERY, payload: query });
  }, []);

  const activeNote = useMemo(
    () => state.notes.find((n) => n.id === state.activeNoteId) || state.notes[0],
    [state.notes, state.activeNoteId]
  );

  const filteredNotes = useMemo(() => {
    const q = state.searchQuery.trim().toLowerCase();
    if (!q) {
      return state.notes;
    }
    return state.notes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
    );
  }, [state.notes, state.searchQuery]);

  const value = useMemo(
    () => ({
      notes: state.notes,
      activeNote,
      activeNoteId: activeNote ? activeNote.id : null,
      searchQuery: state.searchQuery,
      filteredNotes,
      selectNote,
      createNote,
      openOrCreateRoom,
      deleteNote,
      updateNoteTitle,
      updateNoteDoc,
      setSearchQuery,
    }),
    [
      state.notes,
      activeNote,
      state.searchQuery,
      filteredNotes,
      selectNote,
      createNote,
      openOrCreateRoom,
      deleteNote,
      updateNoteTitle,
      updateNoteDoc,
      setSearchQuery,
    ]
  );

  return <NotesContext.Provider value={value}>{children}</NotesContext.Provider>;
}

/**
 * Consume the NotesContext inside any child component or hook.
 * @returns {object} Notes state and actions.
 */
export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) {
    throw new Error('useNotes must be used within a NotesProvider');
  }
  return ctx;
}
