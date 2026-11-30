<!-- FILE: src/merge-engine/mergeEngine.test-notes.md | PURPOSE: Plain-English manual verification cases for the pure-JS merge engine | USED BY: Developers and reviewers -->

# Merge Engine Test Notes (Plain English)

These test cases verify that `SequenceDocument`, `applyOperation`, `compareIds`, `cursorAnchors`, and `textDiff` satisfy convergence, commutativity, idempotency, and cursor stability.

## 1. Concurrent Inserts at the Exact Same Position
- **Setup**: Two replicas (`user` and `bot-ava`) both start with `"Hello"`. Both have logical clock `5`.
- **Action**:
  - `user` inserts `'!'` after `'o'` (`counter: 6, siteId: 'user'`).
  - `bot-ava` concurrently inserts `'?'` after `'o'` (`counter: 6, siteId: 'bot-ava'`).
- **Expected Result**:
  - Both characters share `afterId = 'o'` and `counter = 6`.
  - `'user' > 'bot-ava'` alphabetically, so `'!'` always goes before `'?'`.
  - Regardless of whether `user` receives `'?'` first or `bot-ava` receives `'!'` first, both converge to `"Hello!?"`.

## 2. Out-of-Order Delivery (Pending Ops Buffer)
- **Setup**: Replica A starts empty.
- **Action**:
  - Operation 2 arrives first: insert `'i'` with `afterId = { siteId: 'bot-ava', counter: 1 }`.
  - Operation 1 arrives second: insert `'H'` with `afterId = null` and `id = { siteId: 'bot-ava', counter: 1 }`.
- **Expected Result**:
  - Operation 2 cannot be placed yet because `'H'` is missing, so it enters `pendingOps`.
  - When Operation 1 arrives, `'H'` is inserted, `flushPendingOperations` runs automatically, `'i'` is inserted after `'H'`, `pendingOps` becomes empty, and the text is `"Hi"`.

## 3. Idempotent Re-delivery (Duplicates & Double Deletes)
- **Setup**: Replica A has `"Cat"`.
- **Action**:
  - Apply the insert op for `'t'` a second time.
  - Apply a delete op for `'a'` twice in a row.
- **Expected Result**:
  - Duplicate insert returns `{ applied: false, duplicate: true }` and `"Cat"` does not become `"Catt"`.
  - Second delete returns `{ applied: false, duplicate: true }` and text remains `"Ct"`.

## 4. Cursor Anchor Survival During Remote Edits
- **Setup**: Document is `"World"`. User's cursor is at visible index `2` (between `'o'` and `'r'`), anchored as `{ nodeId: id('o'), side: 'after' }`.
- **Action**:
  - `bot-ava` inserts `"Hello "` (6 characters) at index `0`.
  - `bot-ben` deletes `'o'`.
- **Expected Result**:
  - Because `'o'` remains in `SequenceDocument` as a tombstone (`deleted: true`), `anchorToIndex` counts live nodes up through `'o'` (`"Hello W"` = 7 characters) and moves the user's cursor cleanly to index `7`, right before `'r'`.

## 5. Offline Editing & Reconnect Convergence
- **Setup**: `bot-ben` goes offline. Both `user` and `bot-ben` start from `"Notes:"`.
- **Action**:
  - While offline, `bot-ben` appends `" [Ben edit]"` locally (queued in its outbox).
  - Meanwhile `user` and `bot-ava` edit the beginning and middle of `"Notes:"`.
  - `bot-ben` reconnects: its outbox flushes to the virtual network and missed ops arrive at `bot-ben`.
- **Expected Result**:
  - Once all in-flight messages arrive, every online replica produces the exact same `hashDocument(doc)` and identical visible text.

## 6. Textarea Paste, Cut, and Undo Diffing
- **Setup**: Textarea contains `"quick fox"`.
- **Action**: User selects `"quick"` and pastes `"brown"` -> `"brown fox"`.
- **Expected Result**: `computeTextDiff` identifies `start: 0, deletedCount: 5, insertedText: "brown"`, emitting 5 delete ops followed by 5 chained insert ops.
