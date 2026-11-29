import { decode } from '../codec/codec';
import { getById } from '../ui/dom';
import { decodeErrorMessage } from '../ui/messages';

/**
 * Wires the Decode page: pressing `#action` checks `#input` and decodes it into `#output`, or
 * shows why it can't in `#error`. Throws straight away if any of those elements is missing.
 *
 * The decoded text appears all at once for now; WP-006 replaces this with the reveal.
 */
export function mountDecodePage(doc: Document): void {
  const input = getById(doc, 'input', HTMLTextAreaElement);
  const action = getById(doc, 'action', HTMLButtonElement);
  const error = getById(doc, 'error', HTMLParagraphElement);
  const output = getById(doc, 'output', HTMLTextAreaElement);

  action.addEventListener('click', () => {
    const result = decode(input.value);
    if (result.ok) {
      output.value = result.text;
      error.textContent = '';
      error.hidden = true;
    } else {
      // Errors never modify #input; #output is cleared so a stale result isn't mistaken
      // for this one.
      output.value = '';
      error.textContent = decodeErrorMessage(result.error);
      error.hidden = false;
    }
  });
}
