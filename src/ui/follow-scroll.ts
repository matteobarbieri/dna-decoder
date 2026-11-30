// Keeps a scroll box pinned to its bottom while its content grows, so the newest text stays
// in view (WP-020: the Decode page's #output during the reveal). If the reader has scrolled
// away from the bottom, the box stays where they put it; once they scroll back to the
// bottom, it follows again.
//
// DOM-light: a box is anything with the three scroll properties, so the unit tests can use
// plain objects in the `node` environment.

/**
 * How far from the very bottom, in CSS pixels, still counts as "at the bottom". Browsers
 * can report a fractional scroll position (zoom, high-DPI screens), so an exact comparison
 * would sometimes miss.
 */
export const FOLLOW_TOLERANCE_PX = 4;

/** The parts of an element that following needs. */
export type ScrollBox = Pick<HTMLElement, 'scrollTop' | 'scrollHeight' | 'clientHeight'>;

/** True when `box` is scrolled to its bottom, within `FOLLOW_TOLERANCE_PX`. An empty box is. */
export function isAtBottom(box: ScrollBox): boolean {
  return box.scrollHeight - box.scrollTop - box.clientHeight <= FOLLOW_TOLERANCE_PX;
}

/**
 * Runs `apply` (which changes the box's content) and then scrolls `box` to its bottom if it
 * was at the bottom before. Otherwise it puts back the scroll position from before, because
 * some browsers reset a textarea's scroll position when its `value` is set.
 */
export function updateFollowing(box: ScrollBox, apply: () => void): void {
  const following = isAtBottom(box);
  const savedTop = box.scrollTop;
  apply();
  // The browser clamps a scrollTop past the end to the last position.
  box.scrollTop = following ? box.scrollHeight : savedTop;
}
