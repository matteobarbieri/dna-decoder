import animationUrl from '../assets/decode-animation.svg';

/*
 * The decode animation shown in #middle while a reveal runs. The import above is the only
 * reference to the asset anywhere in the code: swapping in the final gif means replacing
 * the file and changing that one line (see "Decode animation slot and the gif swap" in
 * docs/architecture.md). Its size comes from --anim-size in src/styles/layout.css.
 */

const ANIMATION_CLASS = 'decode-animation';
const ANIMATION_ALT = 'Decoding…';

/** Adds the animation `<img>` to `middle`, unless it is already there. */
export function showDecodeAnimation(middle: HTMLElement): void {
  if (middle.querySelector(`.${ANIMATION_CLASS}`) !== null) {
    return;
  }
  const img = middle.ownerDocument.createElement('img');
  img.className = ANIMATION_CLASS;
  img.alt = ANIMATION_ALT;
  img.src = animationUrl;
  middle.append(img);
}

/** Removes the animation `<img>` from `middle`, if it is there. */
export function hideDecodeAnimation(middle: HTMLElement): void {
  for (const img of middle.querySelectorAll(`.${ANIMATION_CLASS}`)) {
    img.remove();
  }
}
