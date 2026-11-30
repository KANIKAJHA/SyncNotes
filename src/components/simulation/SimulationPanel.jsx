// FILE: src/components/simulation/SimulationPanel.jsx | PURPOSE: Right-hand control panel for bot speed, network latency, collaborators, demos, and sync log | USED BY: App

import React from 'react';
import {
  MAX_LATENCY_SLIDER_MS,
  MAX_SPEED_MULTIPLIER,
  MIN_LATENCY_SLIDER_MS,
  MIN_SPEED_MULTIPLIER,
} from '../../constants.js';
import { CollaboratorControls } from '../presence/CollaboratorControls.jsx';
import { ConvergenceIndicator } from './ConvergenceIndicator.jsx';
import { OperationLog } from './OperationLog.jsx';

// ===== SIMULATION PANEL COMPONENT =====

/**
 * Houses network latency/auto-demo sliders, collaborator controls,
 * replica convergence hashes, and the scrolling operation log.
 */
export function SimulationPanel({
  botsPaused,
  onToggleBots,
  speedMultiplier,
  onSpeedChange,
  minLatencyMs,
  maxLatencyMs,
  onLatencyChange,
  presencePeers,
  replicaStates,
  inFlightCount,
  opLog,
  onTogglePeerOnline,
  onAddUser,
  onRemoveUser,
  onUpdateProfile,
}) {
  return (
    <div className="simulation-panel">
      <div className="sim-section">
        <div className="sim-section__header">
          <h3 className="sim-section__title">Network & Auto-Demo</h3>
          <button
            type="button"
            className={`btn btn--xs ${!botsPaused ? 'btn--primary' : 'btn--secondary'}`}
            onClick={onToggleBots}
          >
            {botsPaused ? 'Auto-Demo: Off' : 'Auto-Demo: On'}
          </button>
        </div>

        <label className="slider-field">
          <span className="slider-field__label">
            Auto-Demo Speed <strong>{speedMultiplier.toFixed(2)}x</strong>
          </span>
          <input
            type="range"
            min={MIN_SPEED_MULTIPLIER}
            max={MAX_SPEED_MULTIPLIER}
            step={0.25}
            value={speedMultiplier}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__label">
            Network Delay <strong>{minLatencyMs}–{maxLatencyMs} ms</strong>
          </span>
          <input
            type="range"
            min={MIN_LATENCY_SLIDER_MS}
            max={MAX_LATENCY_SLIDER_MS}
            step={50}
            value={maxLatencyMs}
            onChange={(e) => {
              const nextMax = Number(e.target.value);
              const nextMin = Math.min(minLatencyMs, Math.round(nextMax * 0.35));
              onLatencyChange(nextMin, nextMax);
            }}
          />
        </label>
      </div>

      <CollaboratorControls
        peers={presencePeers}
        onToggleOnline={onTogglePeerOnline}
        onAddUser={onAddUser}
        onRemoveUser={onRemoveUser}
        onUpdateProfile={onUpdateProfile}
      />

      <ConvergenceIndicator replicaStates={replicaStates} inFlightCount={inFlightCount} />

      <OperationLog entries={opLog} />
    </div>
  );
}
