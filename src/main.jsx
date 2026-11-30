// FILE: src/main.jsx | PURPOSE: React 18 entry point mounting <App/> and loading all plain CSS stylesheets | USED BY: index.html

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

// ===== GLOBAL STYLESHEETS (ORDER MATTERS) =====
import './styles/variables.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/editor.css';
import './styles/cursors.css';
import './styles/presence.css';
import './styles/timeline.css';
import './styles/simulation.css';
import './styles/landing.css';

// ===== REACT ROOT MOUNT =====
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
