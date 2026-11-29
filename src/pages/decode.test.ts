// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { loadPage } from '../test/load-page';
import { getById } from '../ui/dom';
import { decodeErrorMessage } from '../ui/messages';
import { mountDecodePage } from './decode';
import { mountEncodePage } from './encode';

function elements() {
  return {
    input: getById(document, 'input', HTMLTextAreaElement),
    action: getById(document, 'action', HTMLButtonElement),
    error: getById(document, 'error', HTMLParagraphElement),
    output: getById(document, 'output', HTMLTextAreaElement),
  };
}

/** Pastes `text` into #input and presses the page's action button. */
function submit(text: string): void {
  const { input, action } = elements();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  action.click();
}

describe('Decode page', () => {
  beforeEach(() => {
    loadPage('decode/index.html');
    mountDecodePage(document);
  });

  it('starts with an empty output and a hidden, empty error', () => {
    const { output, error } = elements();
    expect(output.value).toBe('');
    expect(output.readOnly).toBe(true);
    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
  });

  it('decodes CAATCGGCCGACCGTT into Ciao and keeps the error hidden', () => {
    submit('CAATCGGCCGACCGTT');
    const { output, error } = elements();
    expect(output.value).toBe('Ciao');
    expect(error.hidden).toBe(true);
  });

  it('ignores whitespace and case', () => {
    submit('caat cggc');
    expect(elements().output.value).toBe('Ci');
  });

  it('shows the invalid-letters message, keeps the input and clears the output', () => {
    submit('CAAX');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe(decodeErrorMessage({ kind: 'invalid-letters', chars: ['X'] }));
    expect(input.value).toBe('CAAX');
    expect(output.value).toBe('');
  });

  it('shows the length message when the letters are not a multiple of four', () => {
    submit('CAATC');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe(decodeErrorMessage({ kind: 'bad-length', length: 5 }));
    expect(input.value).toBe('CAATC');
    expect(output.value).toBe('');
  });

  it('shows the unsupported-group message for a group with no character', () => {
    submit('GAAC');
    const { input, output, error } = elements();
    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe(
      decodeErrorMessage({ kind: 'unsupported-groups', groups: ['GAAC'] }),
    );
    expect(input.value).toBe('GAAC');
    expect(output.value).toBe('');
  });

  it('hides the error and shows the message once the input is fixed', () => {
    submit('CAAX');
    submit('CAATCGGCCGACCGTT');
    const { output, error } = elements();
    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
    expect(output.value).toBe('Ciao');
  });

  it('clears a previous result when the next input fails', () => {
    submit('CAATCGGCCGACCGTT');
    submit('CAATC');
    const { input, output, error } = elements();
    expect(output.value).toBe('');
    expect(error.hidden).toBe(false);
    expect(input.value).toBe('CAATC');
  });

  it('decodes empty or whitespace-only input to an empty message without an error', () => {
    submit('  \n');
    const { output, error } = elements();
    expect(output.value).toBe('');
    expect(error.hidden).toBe(true);
  });

  it('throws naming the ID when the markup is missing an element', () => {
    getById(document, 'error', HTMLParagraphElement).remove();
    expect(() => mountDecodePage(document)).toThrow('"error"');
  });
});

describe('Encode page to Decode page round trip', () => {
  // ’ is U+2019, è is U+00E8, … is U+2026 and € is U+20AC: all outside ASCII, all in the
  // supported set.
  const message = 'L’è bello… 5€';

  it('decodes the DNA the Encode page produced back to the exact message', () => {
    loadPage('index.html');
    mountEncodePage(document);
    submit(message);
    const encoded = elements();
    expect(encoded.error.hidden).toBe(true);
    const dna = encoded.output.value;
    expect(dna).toHaveLength(Array.from(message).length * 4);

    loadPage('decode/index.html');
    mountDecodePage(document);
    submit(dna);
    const decoded = elements();
    expect(decoded.error.hidden).toBe(true);
    expect(decoded.output.value).toBe(message);
  });
});
