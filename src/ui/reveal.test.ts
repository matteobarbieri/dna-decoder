import { describe, expect, it } from 'vitest';
import { createFakeClock, type FakeClock } from '../test/fake-clock';
import {
  CHAR_DELAY_MS,
  MAX_REVEAL_MS,
  MIN_REVEAL_MS,
  revealDuration,
  startReveal,
  visibleCount,
} from './reveal';

/** Starts a reveal of `text` on `clock` and records every callback with the time it came. */
function record(clock: FakeClock, text: string) {
  const updates: Array<{ at: number; shown: string }> = [];
  const done: number[] = [];
  const handle = startReveal({
    text,
    now: clock.now,
    schedule: clock.schedule,
    onUpdate: (shown) => updates.push({ at: clock.now(), shown }),
    onDone: () => done.push(clock.now()),
  });
  return { updates, done, handle };
}

/** `length` ASCII letters, A to Z and round again. */
function letters(length: number): string {
  return Array.from({ length }, (_, i) => String.fromCharCode(0x41 + (i % 26))).join('');
}

/**
 * Checks that every update is a growing prefix of `text`. Returns the last one shown and the
 * most characters any single update added.
 */
function revealedInOrder(text: string, updates: ReadonlyArray<{ shown: string }>) {
  let last = '';
  let biggestStep = 0;
  for (const { shown } of updates) {
    expect(text.startsWith(shown)).toBe(true);
    expect(shown.length).toBeGreaterThanOrEqual(last.length);
    biggestStep = Math.max(biggestStep, shown.length - last.length);
    last = shown;
  }
  return { last, biggestStep };
}

describe('constants', () => {
  it('match the spec defaults', () => {
    expect(CHAR_DELAY_MS).toBe(100);
    expect(MIN_REVEAL_MS).toBe(1000);
    expect(MAX_REVEAL_MS).toBe(30000);
  });
});

describe('revealDuration', () => {
  it('never goes below one second for short messages', () => {
    expect(revealDuration(1)).toBe(1000);
    expect(revealDuration(4)).toBe(1000);
    expect(revealDuration(10)).toBe(1000);
  });

  it('takes 100 ms per character in between', () => {
    expect(revealDuration(11)).toBe(1100);
    expect(revealDuration(60)).toBe(6000);
    expect(revealDuration(300)).toBe(30000);
  });

  it('never goes above thirty seconds for long messages', () => {
    expect(revealDuration(301)).toBe(30000);
    expect(revealDuration(500)).toBeLessThanOrEqual(30000);
    expect(revealDuration(5000)).toBeLessThanOrEqual(30000);
  });

  it('is 0 for an empty message', () => {
    expect(revealDuration(0)).toBe(0);
  });
});

describe('visibleCount', () => {
  it('spreads four characters evenly over one second', () => {
    expect(visibleCount(0, 4)).toBe(0);
    expect(visibleCount(249, 4)).toBe(0);
    expect(visibleCount(250, 4)).toBe(1);
    expect(visibleCount(500, 4)).toBe(2);
    expect(visibleCount(750, 4)).toBe(3);
    expect(visibleCount(999, 4)).toBe(3);
    expect(visibleCount(1000, 4)).toBe(4);
  });

  it('spreads long messages over the capped duration', () => {
    expect(visibleCount(MAX_REVEAL_MS / 2, 500)).toBe(250);
    expect(visibleCount(MAX_REVEAL_MS - 1, 500)).toBe(499);
    expect(visibleCount(MAX_REVEAL_MS, 500)).toBe(500);
  });

  it('stays within 0 and the length', () => {
    expect(visibleCount(-10, 4)).toBe(0);
    expect(visibleCount(60_000, 4)).toBe(4);
    expect(visibleCount(0, 0)).toBe(0);
    expect(visibleCount(100, 0)).toBe(0);
  });
});

describe('startReveal', () => {
  it('reveals a 4-character message one character at a time over one second', () => {
    const clock = createFakeClock();
    const { updates, done } = record(clock, 'Ciao');

    // Nothing happens until the first frame.
    expect(updates).toEqual([]);
    expect(clock.pending()).toBe(1);

    clock.runUntil(MIN_REVEAL_MS - 1, 1);
    expect(done).toEqual([]);
    expect(updates.length).toBeLessThan(4);
    expect(updates[0]?.at).toBeLessThan(500);

    clock.runUntil(MIN_REVEAL_MS, 1);
    expect(updates).toEqual([
      { at: 250, shown: 'C' },
      { at: 500, shown: 'Ci' },
      { at: 750, shown: 'Cia' },
      { at: 1000, shown: 'Ciao' },
    ]);
    expect(done).toEqual([MIN_REVEAL_MS]);

    // Finished: nothing is scheduled and later frames call nothing.
    expect(clock.pending()).toBe(0);
    clock.runUntil(3000, 1);
    expect(updates).toHaveLength(4);
    expect(done).toHaveLength(1);
  });

  it('never skips a character of a short message at a realistic frame rate', () => {
    const clock = createFakeClock();
    const { updates, done } = record(clock, 'Ciao');
    clock.runToEnd(16);
    expect(updates.map((u) => u.shown)).toEqual(['C', 'Ci', 'Cia', 'Ciao']);
    expect(done).toHaveLength(1);
    // The first frame at or after 1000 ms.
    expect(done[0]).toBe(1008);
  });

  it('reveals a 500-character message within the cap, in order', () => {
    const text = letters(500);
    const clock = createFakeClock();
    const { updates, done } = record(clock, text);

    clock.runUntil(MAX_REVEAL_MS, 16);

    expect(revealedInOrder(text, updates).last).toBe(text);
    expect(done).toEqual([MAX_REVEAL_MS]);

    const updateCount = updates.length;
    expect(clock.pending()).toBe(0);
    clock.runUntil(MAX_REVEAL_MS * 2, 16);
    expect(updates).toHaveLength(updateCount);
    expect(done).toHaveLength(1);
  });

  it('shows several characters per frame when a message is long enough', () => {
    // Capped at MAX_REVEAL_MS, each character gets a 10 ms slot: shorter than a 16 ms frame.
    const text = letters(MAX_REVEAL_MS / 10);
    const clock = createFakeClock();
    const { updates, done } = record(clock, text);

    clock.runUntil(MAX_REVEAL_MS, 16);

    const { last, biggestStep } = revealedInOrder(text, updates);
    expect(last).toBe(text);
    expect(done).toEqual([MAX_REVEAL_MS]);
    // Time-based: a 16 ms frame covers more than one 10 ms character slot.
    expect(biggestStep).toBeGreaterThan(1);
  });

  it('counts by code point, so an emoji is one character and is never split', () => {
    const clock = createFakeClock();
    const { updates } = record(clock, 'a😀b');
    clock.runToEnd(1);
    expect(updates.map((u) => u.shown)).toEqual(['a', 'a😀', 'a😀b']);

    // 21 emoji are 21 characters (2100 ms), not 42 UTF-16 units (4200 ms).
    const emojiClock = createFakeClock();
    const emoji = record(emojiClock, '😀'.repeat(21));
    emojiClock.runToEnd(1);
    expect(emoji.done).toEqual([21 * CHAR_DELAY_MS]);
  });

  it('stops on cancel: no more updates and onDone is never called', () => {
    const clock = createFakeClock();
    const { updates, done, handle } = record(clock, 'Ciao');
    clock.runUntil(600, 1);
    expect(updates.map((u) => u.shown)).toEqual(['C', 'Ci']);

    handle.cancel();
    clock.runUntil(MAX_REVEAL_MS, 1);
    expect(updates).toHaveLength(2);
    expect(done).toEqual([]);
    expect(clock.pending()).toBe(0);
  });

  it('calls nothing when cancelled before the first frame', () => {
    const clock = createFakeClock();
    const { updates, done, handle } = record(clock, 'Ciao');
    handle.cancel();
    clock.runUntil(MAX_REVEAL_MS);
    expect(updates).toEqual([]);
    expect(done).toEqual([]);
  });

  it('finishes an empty text on the first frame without any update', () => {
    const clock = createFakeClock();
    const { updates, done } = record(clock, '');
    expect(done).toEqual([]);
    clock.frame(16);
    expect(updates).toEqual([]);
    expect(done).toEqual([16]);
    expect(clock.pending()).toBe(0);
  });
});
