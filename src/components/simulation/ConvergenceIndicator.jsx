// FILE: src/components/simulation/ConvergenceIndicator.jsx | PURPOSE: Shows each replica's document hash and whether all online replicas have converged | USED BY: SimulationPanel

import React from 'react';

// ===== CONVERGENCE INDICATOR COMPONENT =====

/**
 * Display each peer's independent ReplicaPeer hash, pending buffer count, and overall convergence check.
 * @param {{ replicaStates: Array<object>, inFlightCount: number }} props - Replica summary states.
 * @returns {JSX.Element} Convergence status widget.
 */
export function ConvergenceIndicator({ replicaStates, inFlightCount }) {
  const onlineReplicas = replicaStates.filter((r) => r.online);
  const uniqueOnlineHashes = new Set(onlineReplicas.map((r) => r.hash));
  const allOnlineConverged = onlineReplicas.length > 0 && uniqueOnlineHashes.size === 1 && inFlightCount === 0;

  return (
    <div className="sim-section">
      <div className="sim-section__header">
        <h3 className="sim-section__title">Replica Convergence</h3>
        <span className={`convergence-badge ${allOnlineConverged ? 'convergence-badge--ok' : 'convergence-badge--busy'}`}>
          {allOnlineConverged ? '✓ All in sync' : '⟳ Diverged / Syncing'}
        </span>
      </div>

      <div className="replica-grid">
        {replicaStates.map((replica) => (
          <div
            key={replica.siteId}
            className={`replica-row ${!replica.online ? 'replica-row--offline' : ''}`}
          >
            <span className="replica-row__dot" style={{ backgroundColor: replica.color }} />
            <span className="replica-row__name">{replica.name}</span>
            <code className="replica-row__hash">#{replica.hash}</code>
            <span className="replica-row__len">{replica.visibleLength}ch</span>
            {replica.pendingOpsCount > 0 && (
              <span className="replica-row__pending" title="Out-of-order ops waiting in pendingOps">
                +{replica.pendingOpsCount} buf
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
