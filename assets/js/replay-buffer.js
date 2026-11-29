/*                                                                              
  ******************************************************************************
 * CartPole Balance Lab                                                        *
 * File: /replay-buffer.js                                                     *
 * Purpose: Stores bounded transitions and provides replay sampling methods.   *
 * Author: Alysha Pursley                                                      *
 * Copyright: (c) 2026 Alysha Pursley.                                         *
 * License: Proprietary; see LICENSE                                           *
 * Third-party: See THIRD_PARTY_NOTICES.md                                     *
  ******************************************************************************
 */                                                                             

/**
 * Fixed-capacity replay memory backed by a circular buffer.
 *
 * This replaces Array#shift() while preserving the same logical behavior:
 * once full, the oldest experience is discarded when a new one is added.
 */
function randomIndex(random, length) {
  const value = random();

  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0 ||
    value >= 1
  ) {
    throw new RangeError('Random source must return a number in [0, 1).');
  }

  return Math.floor(value * length);
}

export class ReplayBuffer {
  // Circular-buffer state. #start always identifies the oldest stored item.
  #items;
  #start = 0;
  #size = 0;

  /** @param {number} capacity - Positive integer; invalid values throw RangeError. */
  constructor(capacity) {
    if (
      !Number.isSafeInteger(capacity) ||
      capacity <= 0 ||
      capacity > 0xffffffff
    ) {
      throw new RangeError(
        'ReplayBuffer capacity must be an integer between 1 and 4294967295.'
      );
    }

    this.capacity = capacity;
    this.#items = new Array(capacity);
  }

  get length() {
    return this.#size;
  }

  /** Add an experience, overwriting the oldest entry once capacity is reached.
   * @param {*} value - Experience stored by the agent.
   * @returns {void}
   */
  push(value) {
    const writeIndex = (this.#start + this.#size) % this.capacity;

    if (this.#size < this.capacity) {
      this.#items[writeIndex] = value;
      this.#size += 1;
      return;
    }

    this.#items[this.#start] = value;
    this.#start = (this.#start + 1) % this.capacity;
  }

  /** @param {number} index - Logical oldest-first index.
   * @returns {*|undefined} Stored experience, or undefined outside the buffer.
   */
  at(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.#size) {
      return undefined;
    }

    return this.#items[(this.#start + index) % this.capacity];
  }

  // Legacy browser training samples with replacement to preserve behavior.
  /** Sample with replacement to preserve legacy replay semantics.
   * @param {number} count - Non-negative requested sample size.
   * @param {() => number} random - Random value in [0, 1).
   * @returns {Array<*>} Experiences; throws on invalid counts or empty source.
   */
  sampleWithReplacement(count, random = Math.random) {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError('Sample count must be a non-negative integer.');
    }
    if (count > 0 && this.#size === 0) {
      throw new RangeError('Cannot sample from an empty replay buffer.');
    }

    if (typeof random !== 'function') {
      throw new TypeError('Random source must be a function.');
    }

    return Array.from({ length: count }, () =>
      this.at(randomIndex(random, this.#size))
    );
  }

  /** Sample unique experiences for the opt-in full-backprop training mode.
   * @param {number} count - Must not exceed the stored experience count.
   * @param {() => number} random - Random value in [0, 1).
   * @returns {Array<*>} Experiences; throws RangeError for invalid counts.
   */
  sampleWithoutReplacement(count, random = Math.random) {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new RangeError('Sample count must be a non-negative integer.');
    }
    if (count > this.#size) {
      throw new RangeError(
        'Cannot sample more unique items than the buffer contains.'
      );
    }

    if (typeof random !== 'function') {
      throw new TypeError('Random source must be a function.');
    }

    // A sparse partial Fisher-Yates shuffle keeps the same uniform
    // sampling semantics without allocating an index for every stored item.
    // This matters when replay memory approaches its million-entry capacity.
    const swappedIndices = new Map();
    const samples = [];

    for (let i = 0; i < count; i += 1) {
      const swapIndex = i + randomIndex(random, this.#size - i);
      const selectedIndex = swappedIndices.get(swapIndex) ?? swapIndex;
      const currentIndex = swappedIndices.get(i) ?? i;

      swappedIndices.set(swapIndex, currentIndex);
      samples.push(this.at(selectedIndex));
    }

    return samples;
  }
}
