// FILE: src/state/seedNotes.js | PURPOSE: Creates starter notes with seeded SequenceDocument snapshots so the app is ready immediately | USED BY: NotesContext, notesReducer

import { createDocumentFromSeedText, serializeDocument } from '../merge-engine/snapshot.js';

// ===== STARTER NOTE TEXTS =====

const STARTER_DEFINITIONS = [
  {
    id: 'note-kickoff',
    title: 'Team Kickoff Notes',
    text: [
      'Project SyncNotes — Weekly Alignment',
      '',
      'Goals for this sprint:',
      '- Keep collaborative editing responsive even under network delay.',
      '- Verify that offline edits merge cleanly when reconnected.',
      '- Review timeline snapshots before shipping.',
      '',
      'Open notes:',
      'Type or highlight text in either collaborator pane (or switch to Ben / Chloe) to collaborate live.',
    ].join('\n'),
  },
  {
    id: 'note-checklist',
    title: 'Release Checklist',
    text: [
      'Launch Readiness Checklist',
      '',
      '1. Confirm all replicas show matching convergence hashes.',
      '2. Test simultaneous edits at the same cursor position.',
      '3. Scrub version history and restore an earlier checkpoint.',
    ].join('\n'),
  },
  {
    id: 'note-brainstorm',
    title: 'Design Brainstorm',
    text: [
      'UI & Cursor Polish Ideas',
      '',
      'Colored carets with name flags help collaborators stay oriented.',
      'Translucent selection highlights show what teammates are reading.',
    ].join('\n'),
  },
];

// ===== SEED BUILDER =====

/**
 * Create a single note object with an initialized SequenceDocument snapshot.
 * @param {{ id?: string, title: string, text: string }} config - Note definition.
 * @returns {object} Complete note record ready for state and storage.
 */
export function buildNoteRecord({ id, title, text }) {
  const { doc, clock } = createDocumentFromSeedText(text);
  const now = Date.now();
  return {
    id: id || `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    content: text,
    snapshot: serializeDocument(doc, clock),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Generate the default starter notes array when localStorage has no saved notes.
 * @returns {Array<object>} Array of 3 starter notes.
 */
export function createSeedNotes() {
  return STARTER_DEFINITIONS.map((item, idx) => {
    const note = buildNoteRecord(item);
    // Stagger timestamps slightly so list order is deterministic on first load.
    note.updatedAt = Date.now() - idx * 60000;
    return note;
  });
}
