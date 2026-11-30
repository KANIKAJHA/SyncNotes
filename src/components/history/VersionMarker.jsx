// FILE: src/components/history/VersionMarker.jsx | PURPOSE: Renders one clickable author-colored checkpoint marker along the version timeline | USED BY: VersionTimeline

import React from 'react';
import { formatClockTime } from '../../utils/timeUtils.js';

// ===== VERSION MARKER COMPONENT =====

/**
 * Individual timeline node colored by the collaborator who triggered that checkpoint.
 * @param {{ version: object, isSelected: boolean, onSelect: Function }} props - Version entry and selection state.
 * @returns {JSX.Element} Marker button.
 */
export function VersionMarker({ version, isSelected, onSelect }) {
  return (
    <button
      type="button"
      className={`version-marker ${isSelected ? 'version-marker--selected' : ''}`}
      style={{ '--marker-color': version.authorColor }}
      onClick={() => onSelect(version.id)}
      title={`${version.label} by ${version.authorName} at ${formatClockTime(version.timestamp)}`}
    >
      <span className="version-marker__dot" />
      <span className="version-marker__meta">
        <span className="version-marker__author">{version.authorName}</span>
        <span className="version-marker__time">{formatClockTime(version.timestamp)}</span>
      </span>
    </button>
  );
}
