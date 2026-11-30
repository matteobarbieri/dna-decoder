import { decode } from '../codec/codec';
import { extractDna } from '../codec/extract';
import { hideDecodeAnimation, showDecodeAnimation } from '../ui/decode-animation';
import { getById } from '../ui/dom';
import { decodeErrorMessage } from '../ui/messages';
import { startReveal, type RevealTiming } from '../ui/reveal';

/**
 * Options for `mountDecodePage`. Tests inject a fake clock and scheduler; the real page
 * leaves them unset, so the reveal uses `performance.now` and `requestAnimationFrame`.
 */
export type DecodePageOptions = RevealTiming;

/**
 * Wires the Decode page: pressing `#action` checks `#input` and, if it is valid, types the
 * decoded message into `#output` one character at a time, or shows why it can't in `#error`.
 * Throws straight away if any of those elements is missing.
 *
 * While the reveal runs, `#action` is disabled, `#output` has `aria-busy="true"` and the
 * decode animation shows in `#middle`; all three are reverted when the last character
 * appears. Invalid or blank input starts no reveal, so it never shows the animation.
 */
export function mountDecodePage(doc: Document, options: DecodePageOptions = {}): void {
  const input = getById(doc, 'input', HTMLTextAreaElement);
  const action = getById(doc, 'action', HTMLButtonElement);
  const error = getById(doc, 'error', HTMLParagraphElement);
  const output = getById(doc, 'output', HTMLTextAreaElement);
  const middle = getById(doc, 'middle', HTMLDivElement);

  action.addEventListener('click', () => {
    const result = decode(extractDna(input.value));
    // Either way the previous result goes, so it can't be mistaken for this one. Errors
    // never modify #input.
    output.value = '';
    if (!result.ok) {
      error.textContent = decodeErrorMessage(result.error);
      error.hidden = false;
      return;
    }

    error.textContent = '';
    error.hidden = true;
    if (result.text === '') {
      return;
    }

    action.disabled = true;
    output.setAttribute('aria-busy', 'true');
    showDecodeAnimation(middle);
    startReveal({
      text: result.text,
      now: options.now,
      schedule: options.schedule,
      onUpdate: (shown) => {
        output.value = shown;
      },
      onDone: () => {
        action.disabled = false;
        output.removeAttribute('aria-busy');
        hideDecodeAnimation(middle);
      },
    });
  });
}
