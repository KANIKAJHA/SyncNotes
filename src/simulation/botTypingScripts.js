// FILE: src/simulation/botTypingScripts.js | PURPOSE: Provides realistic phrases, annotations, and word refinements for bot collaborators | USED BY: BotController

import { pickRandom } from '../utils/randomUtils.js';

// ===== BOT CONTENT PHRASES =====

const WRITER_PHRASES = [
  '\n- Follow up on action items by Thursday.',
  ' Keep the design simple and modular.',
  ' Note: verify edge cases before Friday.',
  '\n- Sync with the product team on priorities.',
  ' Let us benchmark latency across devices.',
  ' Key insight: every replica converges automatically.',
  ' Next step: polish the onboarding walkthrough.',
];

const EDITOR_INSERT_WORDS = [
  'clear ',
  'concise ',
  'updated ',
  'verified ',
  'prioritized ',
  'draft ',
];

const READER_ANNOTATIONS = [
  ' [looks good]',
  ' [check timing]',
  ' [great point]',
  ' [revisit later]',
];

// ===== SCRIPT SELECTION HELPERS =====

/**
 * Pick a phrase or edit string tailored to the bot's personality role.
 * @param {'writer' | 'editor' | 'reader'} role - Bot collaborator role.
 * @returns {string} Text snippet to type character-by-character.
 */
export function getSnippetForRole(role) {
  if (role === 'editor') {
    return pickRandom(EDITOR_INSERT_WORDS) || 'updated ';
  }
  if (role === 'reader') {
    return pickRandom(READER_ANNOTATIONS) || ' [noted]';
  }
  return pickRandom(WRITER_PHRASES) || ' Adding quick notes.';
}

/**
 * Compute a target visible index inside a bot's preferred region of the document.
 * @param {string} text - Current visible document text.
 * @param {'start' | 'middle' | 'end'} preferredZone - Bot's favorite document region.
 * @returns {number} Safe 0-based visible index aligned near a word or line boundary.
 */
export function pickZoneIndex(text, preferredZone) {
  const length = text.length;
  if (length === 0) {
    return 0;
  }

  let anchorIndex = length;
  if (preferredZone === 'start') {
    anchorIndex = Math.min(length, Math.floor(length * 0.25));
  } else if (preferredZone === 'middle') {
    anchorIndex = Math.floor(length * 0.5);
  } else {
    anchorIndex = length;
  }

  // Snap to the nearest space or newline so bots do not split words awkwardly.
  if (anchorIndex < length) {
    const nextSpace = text.indexOf(' ', anchorIndex);
    const nextNewline = text.indexOf('\n', anchorIndex);
    if (nextNewline !== -1 && nextNewline - anchorIndex < 24) {
      return nextNewline;
    }
    if (nextSpace !== -1 && nextSpace - anchorIndex < 20) {
      return nextSpace;
    }
  }

  return anchorIndex;
}

/**
 * Find word boundaries around a given index so reader/editor bots can select whole words.
 * @param {string} text - Visible document text.
 * @param {number} nearIndex - Starting offset to search near.
 * @returns {{ start: number, end: number } | null} Word range or null if none found.
 */
export function findWordBoundsNear(text, nearIndex) {
  if (!text || text.length < 3) {
    return null;
  }
  const clamped = Math.max(0, Math.min(nearIndex, text.length - 1));
  let start = clamped;
  let end = clamped;

  while (start > 0 && /\w/.test(text[start - 1])) {
    start -= 1;
  }
  while (end < text.length && /\w/.test(text[end])) {
    end += 1;
  }

  if (end - start < 2) {
    return null;
  }
  return { start, end };
}
