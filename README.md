<!-- FILE: README.md | PURPOSE: Explains how to install, run, use, and test SyncNotes demo scenarios | USED BY: Developers and evaluators -->

# SyncNotes

SyncNotes is a browser-only collaborative note-taking app built with React 18, Vite, plain CSS, and a custom zero-dependency JavaScript **merge engine**. You can edit directly as multiple collaborators (**You**, **Ava**, **Ben**, **Chloe**, or newly added users) side-by-side in split panes—complete with colored cursors, selection highlights, simulated network latency, offline editing queues, convergence verification, and a scrubbable version-history timeline (with optional Auto-Demo bots off by default).

## Features

- **Live Multi-Cursor Presence**: Animated colored carets, collaborator name flags, typing dot indicators, and translucent selection boxes rendered over a standard `<textarea>` via a hidden mirror-div geometry pass.
- **Custom Sequence Merge Strategy**: Pure-JS `SequenceDocument` storing immutable character IDs (`{ siteId, counter }`), Lamport-style logical clocks, tombstones for deletes, deterministic tie-breaking, idempotent execution, and an out-of-order `pendingOps` buffer.
- **Simulated Network & Offline Mode**: Configurable latency slider (`0–2500 ms`), bot speed multiplier (`0.25x–3.0x`), pause/resume toggle, and per-collaborator online/offline toggles with local outbox and missed-ops inbox flushing.
- **One-Click Conflict Demos**: Scripted scenarios for simultaneous same-position edits, offline-and-reconnect merges, out-of-order packet bursts, and competing delete-vs-insert operations.
- **Version History Timeline**: Auto-saved and manual checkpoints with author-colored markers, a scrubber slider, highlighted read-only previews, and one-click restore across all replicas.

## Running Locally

```bash
cd syncnotes
npm install
npm run dev
```

Open the local URL printed by Vite in your browser. To create a production bundle:

```bash
npm run build
```

## How to Test the Demo Scenarios

1. **Simultaneous Insert**: Click **Simultaneous Insert** in the right Simulation Panel. Ava and Ben insert characters at the exact same `afterId` and logical counter. Watch the Replica Convergence panel verify that every replica converges to the exact same 8-character hash.
2. **Offline & Reconnect**: Click **Offline & Reconnect** (or manually toggle **You** or **Ben** offline in the Collaborators list). Keep typing while offline—edits queue in the outbox—then toggle online to watch all missed and queued edits merge cleanly.
3. **Out-of-Order Packets**: Click **Out-of-Order Packets** to deliver child characters before their parent `afterId`. Observe `+buf` counts briefly appear in Replica Convergence as `pendingOps` buffers and flushes them in order.
4. **Delete vs. Insert**: Click **Delete vs. Insert** to see a concurrent delete create a tombstone while another peer inserts right after that character—preserving anchor integrity.
5. **Version History**: Drag the bottom **Scrub** slider or click any colored marker to preview an earlier version with highlighted differences, then click **Restore This Version** or **Back to Live Editor**.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [src/merge-engine/mergeEngine.test-notes.md](src/merge-engine/mergeEngine.test-notes.md) for algorithm details and verification cases.



See our product here 
" https://sync-notes-mu.vercel.app/ "
Successfully deployed 
