// FILE: src/components/history/VersionTimeline.jsx | PURPOSE: Horizontal timeline with scrubber slider and author-colored markers to browse past versions | USED BY: App

import React from 'react';
import { RestoreButton } from './RestoreButton.jsx';
import { VersionMarker } from './VersionMarker.jsx';

// ===== VERSION TIMELINE COMPONENT =====

/**
 * Bottom dock timeline allowing the user to scrub with a range slider or click checkpoint markers.
 */
export function VersionTimeline({
  versions,
  previewVersion,
  onSelectPreview,
  onExitPreview,
  onRestoreVersion,
}) {
  const selectedIndex = previewVersion
    ? versions.findIndex((v) => v.id === previewVersion.id)
    : versions.length - 1;

  const handleSliderChange = (e) => {
    const idx = Number(e.target.value);
    const chosen = versions[idx];
    if (!chosen) {
      return;
    }
    if (idx === versions.length - 1 && !previewVersion) {
      onSelectPreview(chosen.id);
    } else {
      onSelectPreview(chosen.id);
    }
  };

  return (
    <div className="timeline">
      <div className="timeline__header">
        <div className="timeline__title-group">
          <h3 className="timeline__title">Version History</h3>
          <span className="timeline__count">{versions.length} snapshots</span>
        </div>

        <div className="timeline__scrubber-wrap">
          <label htmlFor="timeline-scrubber" className="timeline__scrubber-label">
            Scrub:
          </label>
          <input
            id="timeline-scrubber"
            type="range"
            className="timeline__slider"
            min={0}
            max={Math.max(0, versions.length - 1)}
            value={Math.max(0, selectedIndex)}
            disabled={versions.length <= 1}
            onChange={handleSliderChange}
          />
        </div>

        <div className="timeline__actions">
          {previewVersion ? (
            <>
              <RestoreButton version={previewVersion} onRestore={onRestoreVersion} />
              <button type="button" className="btn btn--xs btn--ghost" onClick={onExitPreview}>
                Exit Preview
              </button>
            </>
          ) : (
            <span className="timeline__live-badge">● Live Document</span>
          )}
        </div>
      </div>

      <div className="timeline__track">
        {versions.map((version) => (
          <VersionMarker
            key={version.id}
            version={version}
            isSelected={previewVersion?.id === version.id}
            onSelect={onSelectPreview}
          />
        ))}
      </div>
    </div>
  );
}
