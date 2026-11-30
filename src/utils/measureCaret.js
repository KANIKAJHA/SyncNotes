// FILE: src/utils/measureCaret.js | PURPOSE: Uses a hidden mirror div to measure pixel x/y coordinates of text indices and selection ranges in a textarea | USED BY: useRemoteCaretPositions

// ===== MIRROR ELEMENT MANAGEMENT =====

let cachedMirror = null;

const MIRROR_STYLE_PROPS = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'lineHeight',
  'textTransform',
  'wordSpacing',
  'textIndent',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'tabSize',
];

/**
 * Get or create the single off-screen mirror element used for text geometry measurement.
 * @returns {HTMLDivElement} Hidden mirror element attached to document.body.
 */
function getMirrorElement() {
  if (cachedMirror && document.body.contains(cachedMirror)) {
    return cachedMirror;
  }
  const div = document.createElement('div');
  div.setAttribute('aria-hidden', 'true');
  div.style.position = 'absolute';
  div.style.top = '-9999px';
  div.style.left = '-9999px';
  div.style.visibility = 'hidden';
  div.style.pointerEvents = 'none';
  div.style.whiteSpace = 'pre-wrap';
  div.style.wordWrap = 'break-word';
  div.style.overflowWrap = 'break-word';
  div.style.boxSizing = 'border-box';
  div.style.border = '0px solid transparent';
  document.body.appendChild(div);
  cachedMirror = div;
  return div;
}

/**
 * Synchronize the mirror div's typography and exact inner wrap width with the target textarea.
 * @param {HTMLTextAreaElement} textarea - Active editor textarea.
 * @param {HTMLDivElement} mirror - Off-screen mirror div.
 * @returns {void}
 */
function syncMirrorStyles(textarea, mirror) {
  const computed = window.getComputedStyle(textarea);
  for (let i = 0; i < MIRROR_STYLE_PROPS.length; i += 1) {
    const prop = MIRROR_STYLE_PROPS[i];
    mirror.style[prop] = computed[prop];
  }
  // clientWidth matches content + padding (excluding scrollbars and borders), matching mirror's border-box.
  mirror.style.width = `${textarea.clientWidth}px`;
}

// ===== CARET & SELECTION MEASUREMENT =====

/**
 * Measure the pixel coordinates (relative to the textarea's top-left corner) of a character index.
 * @param {HTMLTextAreaElement | null} textarea - Target textarea element.
 * @param {number} index - 0-based character index in textarea.value.
 * @returns {{ x: number, y: number, height: number, visible: boolean } | null} Coordinates or null if unavailable.
 */
export function measureCaretCoordinates(textarea, index) {
  if (!textarea) {
    return null;
  }

  const mirror = getMirrorElement();
  syncMirrorStyles(textarea, mirror);

  const value = textarea.value || '';
  const clamped = Math.max(0, Math.min(index, value.length));

  mirror.textContent = value.slice(0, clamped);

  const marker = document.createElement('span');
  // A zero-width space forces the browser to give the inline span a line box at the exact caret spot.
  marker.textContent = '\u200b';
  mirror.appendChild(marker);

  const x = marker.offsetLeft - textarea.scrollLeft;
  const y = marker.offsetTop - textarea.scrollTop;
  const computedLineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight);
  const height = Number.isFinite(computedLineHeight) ? computedLineHeight : marker.offsetHeight || 20;

  const visible = y + height >= 0 && y <= textarea.clientHeight;
  return { x, y, height, visible };
}

/**
 * Measure a list of rectangular highlight boxes covering a text selection `[startIndex, endIndex]`.
 * @param {HTMLTextAreaElement | null} textarea - Target textarea element.
 * @param {number} startIndex - Selection start offset.
 * @param {number} endIndex - Selection end offset.
 * @returns {Array<{ left: number, top: number, width: number, height: number }>} Overlay rectangles.
 */
export function measureSelectionRects(textarea, startIndex, endIndex) {
  if (!textarea || startIndex >= endIndex) {
    return [];
  }

  const mirror = getMirrorElement();
  syncMirrorStyles(textarea, mirror);

  const value = textarea.value || '';
  const start = Math.max(0, Math.min(startIndex, value.length));
  const end = Math.max(start, Math.min(endIndex, value.length));
  if (start === end) {
    return [];
  }

  // Trailing space ensures a trailing newline has measurable height.
  const textNode = document.createTextNode(value + ' ');
  mirror.textContent = '';
  mirror.appendChild(textNode);

  const range = document.createRange();
  range.setStart(textNode, start);
  range.setEnd(textNode, end);

  const mirrorRect = mirror.getBoundingClientRect();
  const clientRects = range.getClientRects();
  const rects = [];

  for (let i = 0; i < clientRects.length; i += 1) {
    const r = clientRects[i];
    if (r.width <= 0 && r.height <= 0) {
      continue;
    }
    const top = r.top - mirrorRect.top - textarea.scrollTop;
    const left = r.left - mirrorRect.left - textarea.scrollLeft;
    if (top + r.height < 0 || top > textarea.clientHeight) {
      continue;
    }
    rects.push({
      left,
      top,
      width: Math.max(r.width, 4),
      height: r.height,
    });
  }

  return rects;
}
