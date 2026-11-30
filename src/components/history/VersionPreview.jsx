// FILE: src/components/history/VersionPreview.jsx | PURPOSE: Displays a read-only preview of a historical snapshot with changed span highlighted | USED BY: App

import React, { useMemo } from 'react';
import { computeTextDiff } from '../../merge-engine/textDiff.js';
import { formatClockTime } from '../../utils/timeUtils.js';
import { RestoreButton } from './RestoreButton.jsx';

// ===== VERSION PREVIEW COMPONENT =====

/**
 * Render a read-only preview of `version.text`, highlighting the segment that differs
 * from the current live document so users immediately see what restoring will change.
 */
export function VersionPreview({ version, currentText, onRestore, onClose }) {
  const highlightedParts = useMemo(() => {
    if (!version) {
      return null;
    }
    const diff = computeTextDiff(currentText, version.text);
    const prefix = version.text.slice(0, diff.start);
    const changed = diff.insertedText;
    const suffix = version.text.slice(diff.start + changed.length);
    return { prefix, changed, suffix, removedFromLive: diff.deletedCount };
  }, [version, currentText]);

  if (!version || !highlightedParts) {
    return null;
  }

  return (
    <div className="version-preview" role="region" aria-label="Version preview">
      <div className="version-preview__banner">
        <div className="version-preview__info">
          <span
            className="version-preview__badge"
            style={{ backgroundColor: version.authorColor }}
          >
            {version.authorName}
          </span>
          <strong>{version.label}</strong>
          <span className="version-preview__time">
            {formatClockTime(version.timestamp)} · Hash #{version.hash}
          </span>
          {highlightedParts.removedFromLive > 0 && (
            <span className="version-preview__diff-note">
              ({highlightedParts.removedFromLive} newer chars omitted)
            </span>
          )}
        </div>

        <div className="version-preview__actions">
          <RestoreButton version={version} onRestore={onRestore} />
          <button type="button" className="btn btn--sm btn--ghost" onClick={onClose}>
            Back to Live Editor
          </button>
        </div>
      </div>

      <pre className="version-preview__content">
        <span>{highlightedParts.prefix}</span>
        {highlightedParts.changed && (
          <mark className="version-preview__highlight">{highlightedParts.changed}</mark>
        )}
        <span>{highlightedParts.suffix}</span>
      </pre>
    </div>
  );
}
