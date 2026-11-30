// FILE: src/components/layout/MainLayout.jsx | PURPOSE: Arranges the 3-column workspace grid (sidebar, editor, simulation panel) and bottom version timeline | USED BY: App

import React from 'react';

// ===== MAIN LAYOUT COMPONENT =====

/**
 * Top-level page shell organizing header, sidebar, editor pane, right simulation panel, and bottom timeline.
 * @param {object} props - Layout slot elements.
 * @returns {JSX.Element} Grid layout container.
 */
export function MainLayout({ header, sidebar, editorArea, simulationPanel, timeline }) {
  return (
    <div className="app-shell">
      {header}
      <div className="workspace-grid">
        {sidebar}
        <main className="editor-column">{editorArea}</main>
        <aside className="simulation-column" aria-label="Simulation controls">
          {simulationPanel}
        </aside>
      </div>
      <section className="timeline-dock" aria-label="Version history">
        {timeline}
      </section>
    </div>
  );
}
