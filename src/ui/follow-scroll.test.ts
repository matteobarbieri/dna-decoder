import { describe, expect, it } from 'vitest';
import { FOLLOW_TOLERANCE_PX, isAtBottom, updateFollowing } from './follow-scroll';

/**
 * A plain-object scroll box. Like a browser, it clamps `scrollTop` to
 * 0 … scrollHeight - clientHeight when it is set.
 */
function fakeBox(scrollHeight: number, clientHeight: number, scrollTop = 0) {
  let top = scrollTop;
  const box = {
    scrollHeight,
    clientHeight,
    get scrollTop(): number {
      return top;
    },
    set scrollTop(value: number) {
      top = Math.max(0, Math.min(value, box.scrollHeight - box.clientHeight));
    },
  };
  return box;
}

describe('FOLLOW_TOLERANCE_PX', () => {
  it('is a few pixels', () => {
    expect(FOLLOW_TOLERANCE_PX).toBeGreaterThan(0);
    expect(FOLLOW_TOLERANCE_PX).toBeLessThanOrEqual(8);
  });
});

describe('isAtBottom', () => {
  // 300px of content in a 100px box: the bottom is at scrollTop 200.
  it('is true exactly at the bottom', () => {
    expect(isAtBottom(fakeBox(300, 100, 200))).toBe(true);
  });

  it('is true within the tolerance, including fractional positions', () => {
    expect(isAtBottom(fakeBox(300, 100, 200 - FOLLOW_TOLERANCE_PX))).toBe(true);
    expect(isAtBottom(fakeBox(300, 100, 199.5))).toBe(true);
  });

  it('is false just beyond the tolerance', () => {
    expect(isAtBottom(fakeBox(300, 100, 200 - FOLLOW_TOLERANCE_PX - 0.5))).toBe(false);
  });

  it('is false at the top of a box that overflows', () => {
    expect(isAtBottom(fakeBox(300, 100, 0))).toBe(false);
  });

  it('is true for a box whose content fits (scrollHeight === clientHeight)', () => {
    expect(isAtBottom(fakeBox(100, 100, 0))).toBe(true);
  });
});

describe('updateFollowing', () => {
  it('runs apply exactly once', () => {
    let calls = 0;
    updateFollowing(fakeBox(100, 100), () => {
      calls += 1;
    });
    expect(calls).toBe(1);
  });

  it('scrolls to the new bottom when the box was at the bottom', () => {
    const box = fakeBox(300, 100, 200);
    updateFollowing(box, () => {
      box.scrollHeight = 400;
    });
    expect(box.scrollTop).toBe(300);
    expect(isAtBottom(box)).toBe(true);
  });

  it('snaps to the exact bottom when the box was within the tolerance', () => {
    const box = fakeBox(300, 100, 200 - FOLLOW_TOLERANCE_PX);
    updateFollowing(box, () => {
      box.scrollHeight = 320;
    });
    expect(box.scrollTop).toBe(220);
  });

  it('follows from the start when the box was empty', () => {
    const box = fakeBox(100, 100, 0);
    updateFollowing(box, () => {
      box.scrollHeight = 140;
    });
    expect(box.scrollTop).toBe(40);
  });

  it('still follows when apply resets scrollTop to 0', () => {
    const box = fakeBox(300, 100, 200);
    updateFollowing(box, () => {
      box.scrollHeight = 400;
      box.scrollTop = 0;
    });
    expect(box.scrollTop).toBe(300);
  });

  it('keeps a scrolled-up position as the content grows', () => {
    const box = fakeBox(300, 100, 50);
    updateFollowing(box, () => {
      box.scrollHeight = 400;
    });
    expect(box.scrollTop).toBe(50);
  });

  it('keeps a scrolled-up position when apply resets scrollTop to 0', () => {
    const box = fakeBox(300, 100, 50);
    updateFollowing(box, () => {
      box.scrollHeight = 400;
      box.scrollTop = 0;
    });
    expect(box.scrollTop).toBe(50);
  });

  it('keeps the box at the top when the reader scrolled all the way up', () => {
    const box = fakeBox(300, 100, 0);
    updateFollowing(box, () => {
      box.scrollHeight = 400;
    });
    expect(box.scrollTop).toBe(0);
  });
});
