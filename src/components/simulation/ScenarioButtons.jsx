// FILE: src/components/simulation/ScenarioButtons.jsx | PURPOSE: Renders one-click buttons to trigger scripted conflict and merge demonstrations | USED BY: SimulationPanel

import React from 'react';
import { CONFLICT_SCENARIOS } from '../../simulation/conflictScenarios.js';

// ===== SCENARIO BUTTONS COMPONENT =====

/**
 * One-click demo buttons showcasing concurrent tie-breaking, offline reconnects,
 * out-of-order pending buffer flushing, and tombstone delete-vs-insert safety.
 * @param {{ onTriggerScenario: Function }} props - Trigger callback.
 * @returns {JSX.Element} Scenario buttons group.
 */
export function ScenarioButtons({ onTriggerScenario }) {
  return (
    <div className="sim-section">
      <div className="sim-section__header">
        <h3 className="sim-section__title">Conflict Demos</h3>
      </div>
      <div className="scenario-grid">
        {CONFLICT_SCENARIOS.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            className="scenario-btn"
            onClick={() => onTriggerScenario(scenario.id)}
            title={scenario.description}
          >
            <span className="scenario-btn__label">{scenario.label}</span>
            <span className="scenario-btn__desc">{scenario.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
