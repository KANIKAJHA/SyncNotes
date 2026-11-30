<!-- FILE: docs/ARCHITECTURE.md | PURPOSE: Documents SyncNotes system architecture, data flow, and sequence merge strategy | USED BY: Developers and reviewers -->

# SyncNotes Architecture

## High-Level Data Flow

```text
+-------------------------------------------------------------------------+
|                              React UI Layer                             |
|  CollaborativeEditor (<textarea> + CursorLayer) | Sidebar | Timeline    |
+-----------------------------------+-------------------------------------+
                                    |
                          useCollaborativeDoc.js
                         /                      \
                        v                        v
        +------------------------+      +------------------------+
        |   User ReplicaPeer     |      |   Bot ReplicaPeers     |
        | - SequenceDocument     |      | - SequenceDocument     |
        | - LogicalClock         |      | - LogicalClock         |
        | - cursorAnchor         |      | - BotController timers |
        | - outgoingQueue        |      | - outgoingQueue        |
        +-----------+------------+      +-----------+------------+
                    \                              /
                     \      ops (insert/delete)   /
                      v                          v
                 +------------------------------------+
                 |           VirtualNetwork           |
                 | - Random delay (min..max ms)       |
                 | - Out-of-order delivery            |
                 | - Per-peer offline missed inbox    |
                 +------------------------------------+
```

## The Merge Engine (`src/merge-engine/`)

The merge engine is implemented purely in plain JavaScript with zero DOM or React dependencies:

1. **Character Nodes (`SequenceDocument.js`)**:
   Every character is stored as `{ id: { siteId, counter }, value, afterId, deleted }`. Deleting a character sets `deleted = true` (a tombstone) rather than splicing it out of memory. Keeping tombstones ensures later operations and cursor anchors referencing a deleted character still find their exact position.

2. **Logical Clock (`logicalClock.js`)**:
   Each replica maintains an incrementing counter. Creating a local operation calls `tick()`. Receiving a remote insert sets `counter = max(local, remote) + 1`.

3. **Deterministic Ordering (`compareIds.js`)**:
   When two collaborators concurrently insert after the exact same `afterId`:
   - Higher `counter` goes **first**.
   - If counters tie, higher alphabetical `siteId` goes **first**.
   When scanning right from `afterId`, the insertion scan skips winning siblings and their descendants, and stops immediately if it encounters a node anchored strictly before `afterId` (which marks the end of `afterId`'s subtree).

4. **Safety Guarantees (`applyOperation.js`)**:
   - **Idempotent**: Duplicate inserts (`hasNode(id)`) and repeated deletes (`node.deleted`) are safe no-ops.
   - **Out-of-order safe**: Operations whose `afterId` or `targetId` has not arrived yet are placed into `pendingOps` and automatically flushed whenever new operations land.
   - **Commutative**: Any arrival permutation yields the identical `SequenceDocument` node order and `hashDocument()` digest.

5. **Anchor-Based Cursors (`cursorAnchors.js`, `textDiff.js`)**:
   Both the user's textarea selection and every bot's caret/selection are stored as `{ nodeId, side }` anchors rather than numeric indices. When remote operations arrive, `anchorToIndex` recalculates the shifted visible position so the user's cursor stays on the same character and remote carets move accurately via `measureCaret.js`.
