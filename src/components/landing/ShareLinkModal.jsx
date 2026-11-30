// FILE: src/components/landing/ShareLinkModal.jsx | PURPOSE: Modal dialog presenting the generated room link with one-click copy and Open Note Now action | USED BY: LandingPage

import React, { useState } from 'react';
import { buildRoomUrl } from '../../utils/roomUtils.js';

// ===== SHAREABLE LINK MODAL =====

/**
 * Displays the joining info pop-up when "Create a note for later" is selected.
 * Includes a Copy button with a "Copied to clipboard!" toast and an Open Note Now button.
 */
export function ShareLinkModal({ roomId, onClose, onOpenNow }) {
  const [copied, setCopied] = useState(false);

  if (!roomId) {
    return null;
  }

  const shareUrl = buildRoomUrl(roomId);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback for non-HTTPS or restricted clipboard contexts.
      const temp = document.createElement('input');
      temp.value = shareUrl;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="share-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="share-modal__header">
          <h2 id="share-modal-title">Here&apos;s your joining info</h2>
          <button
            type="button"
            className="landing-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <p className="share-modal__desc">
          Send this to people you want to collaborate with. Keep it handy so you can jump back in
          anytime.
        </p>

        <div className="share-modal__link-row">
          <input
            type="text"
            readOnly
            className="share-modal__input"
            value={shareUrl}
            aria-label="Shareable room link"
            onFocus={(e) => e.target.select()}
          />
          <button type="button" className="btn btn--primary" onClick={handleCopy}>
            Copy
          </button>
        </div>

        <div className="share-modal__code-hint">
          Room code: <code>{roomId}</code>
        </div>

        <div className="share-modal__footer">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Done
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onOpenNow(roomId)}
          >
            Open Note Now
          </button>
        </div>

        {copied && (
          <div className="clipboard-toast" role="status">
            Copied to clipboard!
          </div>
        )}
      </div>
    </div>
  );
}
