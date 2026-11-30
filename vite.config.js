// FILE: vite.config.js | PURPOSE: Configures Vite with the React plugin for ES module bundling | USED BY: Vite CLI (npm run dev / build)

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// ===== VITE CONFIGURATION =====
// Export standard Vite configuration using only the official React plugin.
export default defineConfig({
  plugins: [react()],
});
