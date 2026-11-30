// FILE: src/components/history/RestoreButton.jsx | PURPOSE: Action button to restore a previewed historical version as the active live note | USED BY: VersionTimeline, VersionPreview

import React from 'react';

// ===== RESTORE BUTTON COMPONENT =====

/**
 * Restores the previewed version across all replicas and exits preview mode.
 * @param {{ version: object, onRestore: Function }} props - Selected version and restore callback.
 * @returns {JSX.Element} Restore button.
 */
export function RestoreButton({ version, onRestore }) {
  if (!version) {
    return null;
  }

  return (
    <button
      type="button"
      className="btn btn--sm btn--primary"
      onClick={() => onRestore(version)}
    >
      ↺ Restore This Version
    </button>
  );
}
