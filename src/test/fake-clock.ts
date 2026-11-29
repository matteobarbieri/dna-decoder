/**
 * A hand-rolled fake clock and frame scheduler for driving `startReveal` in tests.
 *
 * `now` and `schedule` plug straight into the reveal's (or `mountDecodePage`'s) options.
 * Time only moves when a test calls `frame`, `runUntil` or `runToEnd`; each frame advances
 * the time, then runs every callback that was scheduled before it, like
 * `requestAnimationFrame`. Works in both the node and jsdom environments.
 */
export interface FakeClock {
  /** The current fake time in milliseconds. Starts at 0. */
  now: () => number;
  /** Queues `callback` for the next frame. */
  schedule: (callback: () => void) => void;
  /** Number of callbacks waiting for the next frame. */
  pending: () => number;
  /** Advances the time by `ms`, then runs the callbacks queued before this frame. */
  frame: (ms: number) => void;
  /**
   * Runs frames of `frameMs` until the time reaches `endMs`. The last frame is shortened so
   * that one lands exactly on `endMs`.
   */
  runUntil: (endMs: number, frameMs?: number) => void;
  /** Runs frames of `frameMs` until nothing is scheduled. Throws if that never happens. */
  runToEnd: (frameMs?: number) => void;
}

const DEFAULT_FRAME_MS = 16;
const MAX_FRAMES = 100_000;

export function createFakeClock(): FakeClock {
  let time = 0;
  let queue: Array<() => void> = [];

  const frame = (ms: number): void => {
    time += ms;
    const due = queue;
    queue = [];
    for (const callback of due) {
      callback();
    }
  };

  return {
    now: () => time,
    schedule: (callback) => {
      queue.push(callback);
    },
    pending: () => queue.length,
    frame,
    runUntil: (endMs, frameMs = DEFAULT_FRAME_MS) => {
      while (time < endMs) {
        frame(Math.min(frameMs, endMs - time));
      }
    },
    runToEnd: (frameMs = DEFAULT_FRAME_MS) => {
      for (let frames = 0; queue.length > 0; frames += 1) {
        if (frames >= MAX_FRAMES) {
          throw new Error(`Still scheduling after ${MAX_FRAMES} frames.`);
        }
        frame(frameMs);
      }
    },
  };
}
