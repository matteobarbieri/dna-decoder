import { encode } from '../codec/codec';
import { getById } from '../ui/dom';
import { encodeErrorMessage } from '../ui/messages';

/**
 * Wires the Encode page: pressing `#action` encodes `#input` into `#output`, or shows why it
 * can't in `#error`. Throws straight away if any of those elements is missing.
 */
export function mountEncodePage(doc: Document): void {
  const input = getById(doc, 'input', HTMLTextAreaElement);
  const action = getById(doc, 'action', HTMLButtonElement);
  const error = getById(doc, 'error', HTMLParagraphElement);
  const output = getById(doc, 'output', HTMLTextAreaElement);

  action.addEventListener('click', () => {
    const result = encode(input.value);
    if (result.ok) {
      output.value = result.dna;
      error.textContent = '';
      error.hidden = true;
    } else {
      // Errors never modify #input; #output is cleared so a stale result isn't mistaken
      // for this one.
      output.value = '';
      error.textContent = encodeErrorMessage(result.error);
      error.hidden = false;
    }
  });
}
