// FILE: src/components/simulation/OperationLog.jsx | PURPOSE: Displays a live scrolling log of recent insert and delete operations by collaborator | USED BY: SimulationPanel

import React from 'react';
import { formatClockTime } from '../../utils/timeUtils.js';

// ===== OPERATION LOG COMPONENT =====

/**
 * Live stream of operations emitted across replicas so users can inspect merges in real time.
 * @param {{ entries: Array<object> }} props - Recent operation log entries.
 * @returns {JSX.Element} Operation log container.
 */
export function OperationLog({ entries }) {
  return (
    <div className="sim-section sim-section--grow">
      <div className="sim-section__header">
        <h3 className="sim-section__title">Operation Log</h3>
        <span className="meta-chip">{entries.length}</span>
      </div>

      <ul className="op-log">
        {entries.length === 0 ? (
          <li className="op-log__empty">Waiting for edits...</li>
        ) : (
          entries.map((entry) => (
            <li key={entry.id} className="op-log__item">
              <span className="op-log__badge" style={{ backgroundColor: entry.authorColor }}>
                {entry.authorName}
              </span>
              <span className={`op-log__type op-log__type--${entry.type}`}>
                {entry.type}
              </span>
              <code className="op-log__detail">{entry.detail}</code>
              <span className="op-log__time">{formatClockTime(entry.timestamp)}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
