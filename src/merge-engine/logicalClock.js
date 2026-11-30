// FILE: src/merge-engine/logicalClock.js | PURPOSE: Implements a Lamport-style logical clock to order concurrent operations across replicas | USED BY: ReplicaPeer, textDiff, snapshot

// ===== PURE CLOCK HELPER =====

/**
 * Compute the next local logical clock value after receiving a remote operation.
 * Always advances strictly past both the local and remote counters so causal order is preserved.
 * @param {number} localCounter - This replica's current clock value.
 * @param {number} remoteCounter - The counter carried by the incoming remote operation.
 * @returns {number} Updated logical clock value: max(local, remote) + 1.
 */
export function advanceClockOnReceive(localCounter, remoteCounter) {
  return Math.max(localCounter, remoteCounter) + 1;
}

// ===== LOGICAL CLOCK CLASS =====

/**
 * Maintains an incrementing logical counter for a single replica.
 */
export class LogicalClock {
  /**
   * Initialize a logical clock starting at the given counter.
   * @param {number} [initialCounter=0] - Starting integer counter.
   */
  constructor(initialCounter = 0) {
    this.counter = initialCounter;
  }

  /**
   * Increment the clock by 1 for a newly generated local operation.
   * @returns {number} The new counter value to assign to the operation.
   */
  tick() {
    this.counter += 1;
    return this.counter;
  }

  /**
   * Update the clock upon receiving a remote operation's counter.
   * @param {number} remoteCounter - Counter from the received remote operation.
   * @returns {number} The synchronized counter value.
   */
  receive(remoteCounter) {
    this.counter = advanceClockOnReceive(this.counter, remoteCounter);
    return this.counter;
  }

  /**
   * Read the current clock value without mutating it.
   * @returns {number} Current counter value.
   */
  getValue() {
    return this.counter;
  }

  /**
   * Reset or restore the clock to a specific integer (used when loading snapshots).
   * @param {number} value - Target counter value.
   * @returns {void}
   */
  setValue(value) {
    this.counter = Number.isInteger(value) && value >= 0 ? value : 0;
  }
}
