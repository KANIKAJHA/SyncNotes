// FILE: src/utils/colorUtils.js | PURPOSE: Provides hex color alpha conversion, lightening, and contrast helpers | USED BY: Avatar, RemoteCursor, RemoteSelection, VersionMarker

import { COLOR_LIGHTEN_RATIO } from '../constants.js';

// ===== COLOR PARSING & TRANSFORMS =====

/**
 * Parse a 6-digit hex color string into RGB components.
 * @param {string} hex - Color string such as "#2563eb".
 * @returns {{ r: number, g: number, b: number }} RGB values 0..255.
 */
export function parseHexColor(hex) {
  const clean = (hex || '#2563eb').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((ch) => ch + ch).join('')
    : clean.padEnd(6, '0').slice(0, 6);

  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

/**
 * Convert a hex color into an rgba() CSS string with the specified opacity.
 * @param {string} hex - Base hex color.
 * @param {number} alpha - Opacity between 0 and 1.
 * @returns {string} CSS rgba(...) value.
 */
export function hexToRgba(hex, alpha) {
  const { r, g, b } = parseHexColor(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Blend a hex color toward white by `ratio` (0 = unchanged, 1 = pure white).
 * @param {string} hex - Base hex color.
 * @param {number} [ratio=COLOR_LIGHTEN_RATIO] - Blend ratio toward white.
 * @returns {string} Lightened rgb(...) CSS string.
 */
export function lightenColor(hex, ratio = COLOR_LIGHTEN_RATIO) {
  const { r, g, b } = parseHexColor(hex);
  const lr = Math.round(r + (255 - r) * ratio);
  const lg = Math.round(g + (255 - g) * ratio);
  const lb = Math.round(b + (255 - b) * ratio);
  return `rgb(${lr}, ${lg}, ${lb})`;
}
