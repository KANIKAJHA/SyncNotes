// FILE: src/components/landing/HeroShowcase.jsx | PURPOSE: Right-column interactive visual preview showing colored cursors editing together | USED BY: LandingPage

import React from 'react';

// ===== HERO VISUAL SHOWCASE =====

/**
 * Displays a crisp illustrated document preview with animated multi-user colored cursors
 * and selection highlights, accompanied by a Google Meet-style shareable-link caption.
 */
export function HeroShowcase() {
  return (
    <div className="hero-showcase">
      <div className="showcase-card" aria-label="Live collaboration preview">
        <div className="showcase-card__topbar">
          <div className="showcase-card__dots">
            <span />
            <span />
            <span />
          </div>
          <span className="showcase-card__doc-title">Weekly Roadmap.note</span>
          <div className="showcase-card__avatars">
            <span className="showcase-mini-avatar" style={{ backgroundColor: '#2563eb' }}>Y</span>
            <span className="showcase-mini-avatar" style={{ backgroundColor: '#7c3aed' }}>A</span>
            <span className="showcase-mini-avatar" style={{ backgroundColor: '#0d9488' }}>B</span>
            <span className="showcase-mini-avatar" style={{ backgroundColor: '#ea580c' }}>C</span>
          </div>
        </div>

        <div className="showcase-card__body">
          <div className="showcase-line showcase-line--heading">
            <span>Q4 Launch Priorities</span>
            <span className="showcase-caret showcase-caret--ava">
              <span className="showcase-flag">Ava</span>
            </span>
          </div>

          <div className="showcase-line">
            <span>• Finalize </span>
            <span className="showcase-selection">real-time merge</span>
            <span className="showcase-caret showcase-caret--ben">
              <span className="showcase-flag">Ben</span>
            </span>
            <span> anchor stability</span>
          </div>

          <div className="showcase-line">
            <span>• Share room link with design &amp; QA</span>
            <span className="showcase-caret showcase-caret--you">
              <span className="showcase-flag">You</span>
            </span>
          </div>

          <div className="showcase-line showcase-line--muted">
            <span>• Review timeline checkpoints before release</span>
            <span className="showcase-caret showcase-caret--chloe">
              <span className="showcase-flag">Chloe</span>
            </span>
          </div>
        </div>

        <div className="showcase-card__footer">
          <span className="showcase-sync-badge">✓ Instant convergence across replicas</span>
        </div>
      </div>

      <div className="hero-showcase__caption">
        <h3>Get a link you can share</h3>
        <p>
          Click <strong>New Note</strong> to generate a link you can send to people you want to
          collaborate with.
        </p>
      </div>
    </div>
  );
}
