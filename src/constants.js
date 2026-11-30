// FILE: src/constants.js | PURPOSE: Centralizes all configuration constants, colors, timings, limits, and storage keys | USED BY: Merge engine, simulation layer, hooks, state, and UI components

// ===== COLLABORATOR IDENTITIES =====
export const USER_SITE_ID = 'user';

export const USER_PROFILE = {
  siteId: USER_SITE_ID,
  name: 'You',
  color: '#2563eb',
  avatar: 'Y',
  role: 'author',
  description: 'Primary collaborator window',
};

export const DEFAULT_BOT_PROFILES = [
  {
    siteId: 'bot-ava',
    name: 'Ava',
    color: '#7c3aed',
    avatar: 'A',
    role: 'writer',
    typingIntervalMs: 650,
    preferredZone: 'end',
    description: 'Co-author collaborator',
  },
  {
    siteId: 'bot-ben',
    name: 'Ben',
    color: '#0d9488',
    avatar: 'B',
    role: 'editor',
    typingIntervalMs: 900,
    preferredZone: 'middle',
    description: 'Editor collaborator',
  },
  {
    siteId: 'bot-chloe',
    name: 'Chloe',
    color: '#ea580c',
    avatar: 'C',
    role: 'reader',
    typingIntervalMs: 1200,
    preferredZone: 'start',
    description: 'Reviewer collaborator',
  },
];

export const EXTRA_BOT_POOL = [
  {
    siteId: 'bot-diego',
    name: 'Diego',
    color: '#db2777',
    avatar: 'D',
    role: 'writer',
    typingIntervalMs: 780,
    preferredZone: 'middle',
    description: 'Guest collaborator',
  },
  {
    siteId: 'bot-elena',
    name: 'Elena',
    color: '#16a34a',
    avatar: 'E',
    role: 'editor',
    typingIntervalMs: 950,
    preferredZone: 'end',
    description: 'Guest collaborator',
  },
];

// ===== NETWORK & SIMULATION TIMINGS =====
export const DEFAULT_MIN_LATENCY_MS = 100;
export const DEFAULT_MAX_LATENCY_MS = 800;
export const MIN_LATENCY_SLIDER_MS = 0;
export const MAX_LATENCY_SLIDER_MS = 2500;

export const DEFAULT_SPEED_MULTIPLIER = 1.0;
export const MIN_SPEED_MULTIPLIER = 0.25;
export const MAX_SPEED_MULTIPLIER = 3.0;

export const BOT_TICK_INTERVAL_MS = 350;
export const BOT_TYPING_INDICATOR_TIMEOUT_MS = 1400;
export const BOT_IDLE_MOVE_PROBABILITY = 0.28;
export const BOT_SELECT_PROBABILITY = 0.22;
export const BOT_DELETE_PROBABILITY = 0.25;

// ===== CONFLICT SCENARIO TIMINGS =====
export const SCENARIO_STEP_DELAY_MS = 280;
export const SCENARIO_RECONNECT_DELAY_MS = 1600;

// ===== VERSION HISTORY & LOG LIMITS =====
export const AUTO_SNAPSHOT_INTERVAL_MS = 12000;
export const AUTO_SNAPSHOT_MIN_OPS = 8;
export const MAX_VERSIONS_PER_NOTE = 60;
export const MAX_OP_LOG_ENTRIES = 80;
export const MAX_PENDING_OPS_RETRY_ROUNDS = 100;

// ===== VISUAL & UI CONSTANTS =====
export const COLOR_ALPHA_SELECTION = 0.22;
export const COLOR_ALPHA_BADGE_BG = 0.14;
export const COLOR_LIGHTEN_RATIO = 0.85;
export const TOAST_DURATION_MS = 2800;
export const MAX_NOTE_TITLE_LENGTH = 80;
export const DEBOUNCE_STORAGE_MS = 300;

// ===== LOCAL STORAGE KEYS =====
export const STORAGE_KEYS = {
  NOTES: 'syncnotes_notes_v1',
  ACTIVE_NOTE_ID: 'syncnotes_active_note_v1',
  VERSION_HISTORY: 'syncnotes_history_v1',
  SIM_SETTINGS: 'syncnotes_sim_v1',
  THEME: 'syncnotes_theme_v1',
};
