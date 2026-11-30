/** Time per character for messages that are neither very short nor very long. */
export const CHAR_DELAY_MS = 100;
/** Shortest reveal: very short messages slow down so the animation stays visible. */
export const MIN_REVEAL_MS = 1000;
/** Longest reveal: long messages speed up so the reveal never drags. */
export const MAX_REVEAL_MS = 30000;

/** Current time in milliseconds. The default is `performance.now()`. */
export type Clock = () => number;
/** Runs `callback` on a later frame. The default is `requestAnimationFrame`. */
export type Scheduler = (callback: () => void) => unknown;

/** The injectable clock and scheduler. Tests pass fakes; the page leaves them unset. */
export interface RevealTiming {
  now?: Clock;
  schedule?: Scheduler;
}

export interface RevealOptions extends RevealTiming {
  /** The full message to reveal. */
  text: string;
  /**
   * Gets the visible prefix each time it grows. It is never called with a broken character:
   * the text is counted by code point. Nothing is visible before the first call.
   */
  onUpdate: (shown: string) => void;
  /** Called exactly once, after the full text has been passed to `onUpdate`. */
  onDone: () => void;
}

export interface RevealHandle {
  /** Stops the reveal. No further `onUpdate` calls are made, and `onDone` is never called. */
  cancel(): void;
}

/**
 * Total reveal time in milliseconds for a message of `length` characters (`length ≥ 1`):
 * `length × CHAR_DELAY_MS`, clamped to `[MIN_REVEAL_MS, MAX_REVEAL_MS]`. An empty message
 * has nothing to reveal and takes 0 ms.
 */
export function revealDuration(length: number): number {
  if (length <= 0) {
    return 0;
  }
  return Math.min(Math.max(length * CHAR_DELAY_MS, MIN_REVEAL_MS), MAX_REVEAL_MS);
}

/**
 * How many of `length` characters are visible `elapsedMs` after the reveal started. The
 * characters are spread evenly over `revealDuration(length)`: character `k` (1-based) appears
 * at `k / length` of the duration, so the last one appears exactly when the reveal ends.
 */
export function visibleCount(elapsedMs: number, length: number): number {
  const duration = revealDuration(length);
  if (elapsedMs >= duration) {
    return Math.max(length, 0);
  }
  if (elapsedMs <= 0) {
    return 0;
  }
  return Math.min(Math.floor((elapsedMs * length) / duration), length);
}

// Wrapped rather than passed bare: browsers throw "Illegal invocation" when these are called
// without their receiver. Only looked up when called, so importing this module is safe in
// environments without them.
const defaultNow: Clock = () => performance.now();
const defaultSchedule: Scheduler = (callback) => requestAnimationFrame(() => callback());

/**
 * Reveals `text` one character at a time. Time-based, not tick-based: every frame works out
 * from the elapsed time how many characters should be visible, so the duration cap holds
 * however long the text is, and a slow frame shows several characters at once.
 *
 * The first frame is scheduled, not run synchronously, so `onUpdate` and `onDone` are never
 * called before this function returns.
 */
export function startReveal({
  text,
  onUpdate,
  onDone,
  now = defaultNow,
  schedule = defaultSchedule,
}: RevealOptions): RevealHandle {
  const chars = Array.from(text);
  const start = now();
  let shown = 0;
  let stopped = false;

  const frame = (): void => {
    if (stopped) {
      return;
    }
    const count = visibleCount(now() - start, chars.length);
    if (count > shown) {
      shown = count;
      onUpdate(chars.slice(0, count).join(''));
    }
    if (shown >= chars.length) {
      stopped = true;
      onDone();
      return;
    }
    schedule(frame);
  };

  schedule(frame);
  return {
    cancel() {
      stopped = true;
    },
  };
}
